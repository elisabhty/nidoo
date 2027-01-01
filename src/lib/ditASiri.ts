// Ce que Siri a gardé dans l'iPhone (src/lib/siri.ts) → ce qu'il reste à écrire ; et ce que Siri sait de la maison. À part :
// rien ici ne touche à l'iPhone.
import { assignes } from './ajoutTache'
import { additionner, cle, comprendre, decouperListe, ecrireArticle, lireArticle, memeAchat } from './courses'
import { presqueMeme } from './orthographe'
import { avecLesMemes, memeEvenement } from './phrase'
import type { ContexteSiri, LigneSiri } from './siriCerveau'
import type { FamEvent, FamilyState, ListItem } from './types'

export type DitASiri = { id: string; ligne: string; famille: string }
type Vu = { items: readonly (Pick<ListItem, 'kind' | 'title' | 'done'> & Partial<Pick<ListItem, 'id' | 'heure' | 'echeance' | 'assigned_to' | 'aussi_a'>>)[]; events: readonly (Pick<FamEvent, 'title' | 'starts_at' | 'kind'> & Partial<Pick<FamEvent, 'all_day' | 'members'>>)[] }

const lire = (d: DitASiri): LigneSiri | null => {
  try {
    const l = JSON.parse(d.ligne) as LigneSiri
    return l && typeof l.titre === 'string' && l.titre.trim() ? l : null
  } catch {
    return null
  }
}
const jour = (iso: string) => new Date(iso).toDateString()
/** Le même moment : la même heure, ou l'un des deux tient toute la journée. (28 déc. : « dentiste à 16 h » se perdait quand il y en
 *  avait déjà un à 9 h, pour quelqu'un d'autre.) */
export const memeMoment = (a: { starts_at: string; all_day?: boolean }, b: { starts_at: string; all_day?: boolean }) =>
  jour(a.starts_at) === jour(b.starts_at) && (!!a.all_day || !!b.all_day || Math.abs(new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()) < 10 * 6e4)
/** Le même jour de l'année : l'anniversaire de Mamie est noté à sa naissance. */
export const memeFete = (a: string, b: string) => { const [x, y] = [new Date(a), new Date(b)]; return x.getMonth() === y.getMonth() && x.getDate() === y.getDate() }
/** « Léa range sa chambre », puis « Tom range sa chambre » : deux tâches, la seconde se perdait (1er janv.). Personne de nommé : la même.
 *  La même règle que public.widget_noter. */
const pourLesMemes = (dit: readonly string[], i: Partial<Pick<ListItem, 'assigned_to' | 'aussi_a'>>) => {
  const la = assignes({ assigned_to: i.assigned_to ?? null, aussi_a: i.aussi_a })
  return !dit.length || (la.length === dit.length && la.every((x) => dit.includes(x)))
}
/** Pareilles à leur identifiant près (l'iPhone en donne un neuf à chaque tâche dite). */
const nue = (l: LigneSiri) => JSON.stringify({ ...l, id: undefined })
/** La même chose, dite deux fois ou déjà notée. */
const pareilles = (a: LigneSiri, b: LigneSiri) => {
  // (deux cafés à 3 € le même jour : deux dépenses)
  if (a.genre !== b.genre || a.genre === 'depense') return false
  if (a.genre === 'course') return memeAchat(lireArticle(a.titre).nom, lireArticle(b.titre).nom)
  if (a.genre === 'evenement' && b.genre === 'evenement') return memeMoment(a, b) && memeEvenement(a.titre, b.titre) && avecLesMemes(a.members, b.members)
  return nue(a) === nue(b)
}

/** « Deux laits », quand « Lait » est déjà là : la quantité à écrire. null : rien à changer (la même, ou aucune n'est dite). Deux
 *  quantités différentes s'additionnent, comme dans l'appli ; la même est la même demande, arrivée deux fois. */
export function quantiteApres(avant: string, dite: string, plus = false): string | null {
  if (!dite || (dite === avant && !plus)) return null
  return avant ? additionner(avant, dite) ?? dite : dite
}

/** `item` : l'article est déjà dans la liste, c'est sa quantité qui change. */
export type AEcrire = { ids: string[]; ligne: LigneSiri; item?: string }
/** Ce qu'il reste à écrire, et ce qui est réglé d'avance (déjà noté, illisible). Les mots d'une autre maison attendent la leur. */
export function aAjouter(dits: readonly DitASiri[], famille: string, vu: Vu): { ecrire: AEcrire[]; regles: string[] } {
  const ecrire: AEcrire[] = []
  const regles: string[] = []
  for (const d of dits) {
    if (d.famille && d.famille !== famille) continue
    const l = lire(d)
    // le même article : déjà dans la liste, ou dit juste avant
    if (l?.genre === 'course') {
      const a = lireArticle(l.titre)
      const avant = ecrire.find((e) => pareilles(e.ligne, l))
      const la = vu.items.find((i) => i.kind === 'course' && !i.done && memeAchat(lireArticle(i.title).nom, a.nom))
      const b = avant ? lireArticle(avant.ligne.titre) : la ? lireArticle(la.title) : null
      if (b) {
        const qte = quantiteApres(b.qte, a.qte, l.plus)
        const titre = qte === null ? null : ecrireArticle({ nom: b.nom, qte })
        if (avant) {
          avant.ids.push(d.id)
          if (titre) avant.ligne = { ...avant.ligne, titre } as LigneSiri
        } else if (titre && la?.id) ecrire.push({ ids: [d.id], ligne: { ...l, titre }, item: la.id })
        else regles.push(d.id)
        continue
      }
    }
    const deja = !l
      || (l.genre === 'tache' && vu.items.some((i) => i.kind === 'tache' && !i.done && (i.heure ?? null) === (l.heure ?? null) && (i.echeance?.slice(0, 10) ?? null) === (l.echeance ?? null) && pourLesMemes(l.qui, i) && presqueMeme(i.title, l.titre)))
      || (l.genre === 'evenement' && vu.events.some((e) => (e.kind === 'anniversaire') === (l.kind === 'anniversaire') && (l.kind === 'anniversaire' ? memeFete(e.starts_at, l.starts_at) : memeMoment(e, l)) && avecLesMemes(e.members, l.members) && memeEvenement(e.title, l.titre)))
    if (deja) {
      regles.push(d.id)
      continue
    }
    const meme = ecrire.find((e) => pareilles(e.ligne, l))
    if (meme) meme.ids.push(d.id)
    else ecrire.push({ ids: [d.id], ligne: l })
  }
  return { ecrire, regles }
}

/** Un rappel de la liste « Courses » d'Apple → ses articles (« lait et œufs » en fait deux). */
export const deRappel = (r: { id: string; titre: string }, famille: string): DitASiri[] =>
  decouperListe(r.titre).map((x) => ({ id: r.id, ligne: JSON.stringify({ genre: 'course', titre: ecrireArticle(comprendre(x)) }), famille }))

/** Ce que Siri sait de la maison pour comprendre une phrase : les prénoms, les lieux, et les événements d'un an autour
 *  d'aujourd'hui (« comme la dernière fois », « déjà dans l'agenda »). Le reste ne sort pas de l'appli. */
export function contexteSiri(s: Pick<FamilyState, 'me' | 'members' | 'endroits' | 'events'> & Partial<Pick<FamilyState, 'items'>>, now = Date.now()): ContexteSiri {
  const an = 370 * 864e5
  // une date qui revient compte toujours, même notée il y a des années (l'anniversaire de Mamie : 1955)
  const loin = (e: FamEvent) => (e.repete || e.yearly || e.weekly ? 0 : Math.abs(new Date(e.starts_at).getTime() - now))
  return {
    moi: s.me.id,
    membres: s.members.map((m) => ({ id: m.id, nom: m.display_name, compte: !!m.user_id })),
    endroits: s.endroits,
    evenements: s.events
      .filter((e) => loin(e) < an)
      // les plus proches d'aujourd'hui d'abord (28 déc. : au-delà de 250, c'étaient les plus lointains qui restaient)
      .sort((a, b) => loin(a) - loin(b))
      .slice(0, 300)
      .sort((a, b) => b.starts_at.localeCompare(a.starts_at))
      .map(({ id, title, kind, starts_at, all_day, lieu, members, repete, weekly, yearly, fuseau, ends_on, created_by }) => ({ id, title, kind, starts_at, all_day, lieu, members, repete: repete ?? (yearly ? 'annee' : weekly ? 'semaine' : null), ...(ends_on ? { ends_on } : {}), ...(created_by ? { par: created_by } : {}), ...(fuseau ? { fuseau } : {}) })),
    enfants: s.members.filter((m) => !m.user_id).map((m) => m.display_name),
    // ce qui reste à faire et à acheter : de quoi répondre sans réseau (sinon Siri relit la maison, public.widget_siri_etat)
    ...(s.items ? {
      taches: s.items.filter((i) => i.kind === 'tache' && !i.done).sort((a, b) => (a.echeance ?? '9').localeCompare(b.echeance ?? '9')).slice(0, 200).map((i) => ({ id: i.id, titre: i.title, echeance: i.echeance ?? null, heure: i.heure ?? null, repete: i.repete ?? null, qui: assignes(i), par: i.created_by })),
      courses: s.items.filter((i) => i.kind === 'course' && !i.done).slice(-200).map((i) => ({ id: i.id, titre: i.title })),
    } : {}),
  }
}

/** Ce que la famille voit arriver : « Mangue », « Dentiste de Léa ». */
export const nomDeLigne = (l: LigneSiri) => (l.genre === 'course' ? lireArticle(l.titre).nom : l.titre)
export const cleDeLigne = (l: LigneSiri) => `${l.genre}:${cle(nomDeLigne(l))}`
