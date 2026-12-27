// « Dis Siri, ajoute une mangue dans Nidoo », un rendez-vous, une envie, un repas (Elisa, 23 déc.). Siri ajoute sans ouvrir
// l'appli (ios/App/Partage/SiriListe.swift), avec la même intelligence que la page (siriCerveau.ts). Ce qu'il n'a pas pu envoyer
// (pas de réseau, ou une base sans widget_noter) l'attend dans l'iPhone : l'appli l'écrit dès qu'elle s'ouvre, une seule fois.
import { lireArticle, retenir } from './courses'
import { aAjouter, contexteSiri, nomDeLigne } from './ditASiri'
import { fuseauMaison } from './fuseau'
import { rappelsTachesActifs } from './rappelsTaches'
import { pont, pontSait } from './pont'
import type { ContexteSiri, LigneSiri } from './siriCerveau'
import type { Backend, FamilyState } from './types'

/** L'appli installée sait-elle parler à Siri ? (Pas le web, ni une appli construite avant le 23 déc.) */
export const siriPossible = () => pontSait('siri')

/** L'autorisation de la phrase libre ; `demander` ouvre la question d'Apple (la première fois seulement). */
export const autorisationSiri = async (demander = false): Promise<'oui' | 'non' | 'demander'> => (siriPossible() ? (await pont!.siri({ demander })).etat : 'non')

/** Une ligne dite à Siri, écrite par l'appli : par les mêmes chemins que si on l'avait tapée. */
async function ecrire(api: Backend, fid: string, moi: string, l: LigneSiri): Promise<void> {
  switch (l.genre) {
    case 'course':
      await api.addItem(fid, moi, 'course', l.titre, null)
      return retenir(fid, lireArticle(l.titre).nom)
    case 'tache': return void (await api.addItem(fid, moi, 'tache', l.titre, l.qui.length ? l.qui : null, null, undefined, l.echeance, l.categorie, l.repete, l.heure, (l as { id?: string }).id))
    case 'evenement':
      return void (await api.addEvent(fid, moi, { title: l.titre, kind: l.kind, starts_at: l.starts_at, all_day: l.all_day, ends_on: l.ends_on, repete: l.repete, weekly: l.repete === 'semaine', yearly: l.repete === 'annee', lieu: l.lieu, description: l.description, members: l.members, fuseau: l.fuseau }))
    case 'envie': return void (await api.ajouterEnvie(fid, { owner_id: l.pour || moi, occasion: l.occasion, title: l.titre, price: l.prix, link: '', photo: null, favorite: false }))
    case 'lieu': return void (await api.ajouterEnvieLieu(fid, { genre: l.sorte, titre: l.titre, adresse: l.adresse, note: '', lien: '', photo: null, added_by: moi, moment_id: null }))
    case 'repas': {
      const deja = (await api.menus(fid, l.jour, l.jour)).filter((m) => m.repas === l.repas)
      if (deja.some((m) => (l.recette ? m.recette === l.recette : m.titre?.toLowerCase() === l.titre.toLowerCase()))) return
      return api.poserMenus(fid, [{ id: crypto.randomUUID(), family_id: fid, jour: l.jour, repas: l.repas, recette: l.recette, titre: l.recette ? null : l.titre, ordre: Math.max(-1, ...deja.map((m) => m.ordre)) + 1, portions: l.portions ?? null, batch: false, added_by: moi, created_at: new Date().toISOString() }])
    }
    case 'mot': return void (await api.postMoment(fid, moi, { body: l.titre }))
    case 'petitmot': return api.sendThought(fid, moi, l.pour, 'mot', l.titre)
  }
}

let enCours: Promise<string[]> | null = null
/** Écrit ce qui attend ; rend ce qui vient d'arriver. Chaque ligne n'est oubliée qu'une fois écrite. */
export function ramasserSiri(api: Backend, state: Pick<FamilyState, 'family' | 'me' | 'items' | 'events'>): Promise<string[]> {
  if (!siriPossible()) return Promise.resolve([])
  enCours ??= (async () => {
    const { liste: dits } = await pont!.siriAttente()
    if (!dits.length) return []
    const { ecrire: reste, regles } = aAjouter(dits, state.family.id, state)
    if (regles.length) await pont!.siriFait({ ids: regles })
    const faits: string[] = []
    for (const e of reste) {
      await ecrire(api, state.family.id, state.me.id, e.ligne)
      await pont!.siriFait({ ids: e.ids })
      faits.push(nomDeLigne(e.ligne))
    }
    return faits
  })().finally(() => { enCours = null })
  return enCours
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
