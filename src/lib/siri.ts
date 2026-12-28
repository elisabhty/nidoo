// « Dis Siri, ajoute une mangue dans Nidoo », un rendez-vous, une envie, un repas (Elisa, 23 déc.). Siri ajoute sans ouvrir
// l'appli (ios/App/Partage/SiriListe.swift), avec la même intelligence que la page (siriCerveau.ts). Ce qu'il n'a pas pu envoyer
// (pas de réseau, ou une base sans widget_noter) l'attend dans l'iPhone : l'appli l'écrit dès qu'elle s'ouvre, une seule fois.
import { lireArticle, retenir } from './courses'
import { aAjouter, contexteSiri, nomDeLigne, type AEcrire } from './ditASiri'
import { fuseauMaison } from './fuseau'
import { rappelsTachesActifs } from './rappelsTaches'
import { pont, pontSait } from './pont'
import type { ContexteSiri, LigneSiri } from './siriCerveau'
import type { Backend, FamilyState } from './types'

/** L'appli installée sait-elle parler à Siri ? (Pas le web, ni une appli construite avant le 23 déc.) */
export const siriPossible = () => pontSait('siri')

/** L'autorisation de la phrase libre ; `demander` ouvre la question d'Apple (la première fois seulement). */
export const autorisationSiri = async (demander = false): Promise<'oui' | 'non' | 'demander'> => (siriPossible() ? (await pont!.siri({ demander })).etat : 'non')

const pareil = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
/** Une ligne dite à Siri, écrite par l'appli : par les mêmes chemins que si on l'avait tapée. Le serveur a pu l'écrire sans que
 *  l'iPhone reçoive sa réponse (Siri n'attend que six secondes) : ce qui y est déjà ne s'écrit pas deux fois. */
async function ecrire(api: Backend, vu: Vu, { ids, ligne: l, item }: AEcrire): Promise<void> {
  const fid = vu.family.id, moi = vu.me.id
  switch (l.genre) {
    case 'course':
      if (item) await api.renameItem(item, l.titre)
      else await api.addItem(fid, moi, 'course', l.titre, null)
      return retenir(fid, lireArticle(l.titre).nom)
    case 'tache': return void (await api.addItem(fid, moi, 'tache', l.titre, l.qui.length ? l.qui : null, null, undefined, l.echeance, l.categorie, l.repete, l.heure, (l as { id?: string }).id))
    case 'evenement':
      return void (await api.addEvent(fid, moi, { title: l.titre, kind: l.kind, starts_at: l.starts_at, all_day: l.all_day, ends_on: l.ends_on, repete: l.repete, weekly: l.repete === 'semaine', yearly: l.repete === 'annee', lieu: l.lieu, description: l.description, members: l.members, fuseau: l.fuseau }))
    case 'envie':
      if ((await api.envies(fid)).wishes.some((w) => w.owner_id === (l.pour || moi) && !w.received && pareil(w.title, l.titre))) return
      return void (await api.ajouterEnvie(fid, { owner_id: l.pour || moi, occasion: l.occasion, title: l.titre, price: l.prix, link: '', photo: null, favorite: false }))
    case 'lieu':
      if ((await api.enviesLieux(fid)).some((x) => !x.fait_at && pareil(x.titre, l.titre))) return
      return void (await api.ajouterEnvieLieu(fid, { genre: l.sorte, titre: l.titre, adresse: l.adresse, note: '', lien: '', photo: null, added_by: moi, moment_id: null }))
    case 'repas': {
      const deja = (await api.menus(fid, l.jour, l.jour)).filter((m) => m.repas === l.repas)
      if (deja.some((m) => (l.recette ? m.recette === l.recette : m.titre?.toLowerCase() === l.titre.toLowerCase()))) return
      return api.poserMenus(fid, [{ id: crypto.randomUUID(), family_id: fid, jour: l.jour, repas: l.repas, recette: l.recette, titre: l.recette ? null : l.titre, ordre: Math.max(-1, ...deja.map((m) => m.ordre)) + 1, portions: l.portions ?? null, batch: false, added_by: moi, created_at: new Date().toISOString() }])
    }
    case 'mot':
      if ((vu.moments ?? []).some((m) => m.member_id === moi && pareil(m.body ?? '', l.titre) && Date.now() - new Date(m.created_at).getTime() < 864e5)) return
      return void (await api.postMoment(fid, moi, { body: l.titre }))
    case 'petitmot': return api.sendThought(fid, moi, l.pour, 'mot', l.titre)
    // un câlin à plusieurs, que l'un d'eux n'a pas reçu (SiriListe.swift)
    case 'geste': return api.sendThought(fid, moi, l.pour, l.k)
    // (l'identifiant de la demande : notée deux fois, c'est la même dépense)
    case 'depense': return api.noterDepense(fid, { id: ids[0], ou: l.titre, total: l.total, jour: l.jour, poste: l.poste, articles: [], prive: false, mensuel: false })
    // (dite par une version plus récente de l'appli : ne pas la croire écrite)
    default: throw new Error('GENRE_INCONNU')
  }
}

type Vu = Pick<FamilyState, 'family' | 'me' | 'items' | 'events'> & Partial<Pick<FamilyState, 'moments'>>
/** Les essais ratés de chaque ligne, d'une ouverture à l'autre. */
const RATES = 'nidoo.siri.rates'
const lireRates = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(RATES) ?? '{}') as Record<string, number>
  } catch {
    return {}
  }
}
const garderRates = (r: Record<string, number>) => {
  try {
    if (Object.keys(r).length) localStorage.setItem(RATES, JSON.stringify(r))
    else localStorage.removeItem(RATES)
  } catch {
    /* on recomptera */
  }
}
/** Pas de réseau : rien à reprocher à la ligne, on s'arrête là et tout reste dans l'iPhone. */
const sansReseau = (e: unknown) => (typeof navigator !== 'undefined' && navigator.onLine === false) || /fetch|network|load failed|connexion|timeout|JWT/i.test(e instanceof Error ? e.message : String(e))
const ESSAIS = 3

let enCours: { fid: string; fini: Promise<string[]> } | null = null
/** Écrit ce qui attend ; rend ce qui vient d'arriver. Chaque ligne n'est oubliée qu'une fois écrite. Une ligne que le serveur refuse
 *  n'arrête plus les suivantes (28 déc.) : elle est retentée aux deux ouvertures d'après, puis `perdu` le dit, pour qu'on l'ajoute
 *  soi-même. `relire` : la maison relue, quand quelque chose attend (ce que le serveur a déjà écrit ne s'écrit pas deux fois). */
export async function ramasserSiri(api: Backend, state: Vu, o: { relire?: () => Promise<Vu>; perdu?: (nom: string) => void } = {}): Promise<string[]> {
  if (!siriPossible()) return []
  const fid = state.family.id
  // on vient de changer de maison : celle d'avant finit d'abord, puis c'est notre tour
  while (enCours && enCours.fid !== fid) await enCours.fini.catch(() => undefined)
  if (enCours) return enCours.fini
  const fini = (async () => {
    const { liste } = await pont!.siriAttente()
    if (!liste.length) return []
    const vu = o.relire ? await o.relire() : state
    if (vu.family.id !== fid) return []
    // (ce qu'un autre compte a dit sur ce téléphone n'est pas de moi)
    const { ecrire: reste, regles } = aAjouter(liste.filter((d) => !d.moi || d.moi === vu.me.id), fid, vu)
    if (regles.length) await pont!.siriFait({ ids: regles })
    const faits: string[] = [], rates = lireRates()
    for (const e of reste) {
      const quoi = e.ids[0]
      try {
        await ecrire(api, vu, e)
      } catch (err) {
        if (sansReseau(err)) throw err
        // (sans personne pour l'entendre, on ne compte pas : elle attend la prochaine ouverture)
        if (!o.perdu) continue
        rates[quoi] = (rates[quoi] ?? 0) + 1
        if (rates[quoi] < ESSAIS) { garderRates(rates); continue }
        delete rates[quoi]
        garderRates(rates)
        await pont!.siriFait({ ids: e.ids })
        o.perdu(nomDeLigne(e.ligne))
        continue
      }
      await pont!.siriFait({ ids: e.ids })
      if (quoi in rates) { delete rates[quoi]; garderRates(rates) }
      faits.push(nomDeLigne(e.ligne))
    }
    return faits
  })().finally(() => { enCours = null })
  enCours = { fid, fini }
  return fini
}

let donne = ''
/** Siri apprend les prénoms, les lieux et l'agenda de la maison : à chaque changement, et seulement s'il y en a un. */
export function instruireSiri(state: FamilyState, cuisine: Pick<ContexteSiri, 'personnes' | 'ages' | 'tablee' | 'planPrive' | 'allergies' | 'reprises'> = {}) {
  if (!pontSait('siriContexte')) return
  const json = JSON.stringify({ ...contexteSiri(pontSait('siriRepond') ? state : { ...state, items: undefined }), ...cuisine, maison: fuseauMaison(), rappels: rappelsTachesActifs() })
  if (json === donne) return
  donne = json
  void pont!.siriContexte({ json }).catch(() => { donne = '' })
}

/** Siri comprend comme la page d'aujourd'hui, même si l'appli installée est plus ancienne : quand le cerveau a changé (une
 *  mise à jour à distance), l'iPhone reçoit le nouveau. Il l'essaie avant de le garder (Cerveau.swift). */
export async function apprendreSiri() {
  if (!pontSait('siriCerveau')) return
  const empreinte = __NIDOO_CERVEAU__
  if ((await pont!.siriCerveau({ empreinte })).empreinte === empreinte) return
  const r = await fetch('./siri/cerveau.js')
  if (r.ok) await pont!.siriCerveau({ empreinte, code: await r.text() })
}

/** « Dis Siri » en plein écran (App.tsx l'écoute), depuis n'importe quel onglet. */
export const OUVRIR_SIRI = 'nidoo:siri'
export const montrerSiri = () => window.dispatchEvent(new Event(OUVRIR_SIRI))

const VU = 'nidoo.siri.vu'
/** L'idée « Dis Siri » de la page Courses : montrée jusqu'à ce qu'on l'ouvre ou la ferme. */
export const ideeSiriVue = () => {
  try {
    return localStorage.getItem(VU) === '1'
  } catch {
    return true
  }
}
export const vuIdeeSiri = () => {
  try {
    localStorage.setItem(VU, '1')
  } catch {
    /* sans conséquence */
  }
}
