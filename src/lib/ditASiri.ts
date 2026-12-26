// Ce que Siri a gardé dans l'iPhone (src/lib/siri.ts) → ce qu'il reste à écrire ; et ce que Siri sait de la maison. À part :
// rien ici ne touche à l'iPhone.
import { assignes } from './ajoutTache'
import { cle, comprendre, decouperListe, ecrireArticle, lireArticle, memeArticle } from './courses'
import { presqueMeme } from './orthographe'
import { memeEvenement } from './phrase'
import type { ContexteSiri, LigneSiri } from './siriCerveau'
import type { FamEvent, FamilyState, ListItem } from './types'

export type DitASiri = { id: string; ligne: string; famille: string }
type Vu = { items: readonly (Pick<ListItem, 'kind' | 'title' | 'done'> & Partial<Pick<ListItem, 'heure'>>)[]; events: readonly Pick<FamEvent, 'title' | 'starts_at' | 'kind'>[] }

const lire = (d: DitASiri): LigneSiri | null => {
  try {
    const l = JSON.parse(d.ligne) as LigneSiri
    return l && typeof l.titre === 'string' && l.titre.trim() ? l : null
  } catch {
    return null
  }
}
const jour = (iso: string) => new Date(iso).toDateString()
/** La même chose, dite deux fois ou déjà notée. */
const pareilles = (a: LigneSiri, b: LigneSiri) => {
  if (a.genre !== b.genre) return false
  if (a.genre === 'course') return memeArticle(lireArticle(a.titre).nom, lireArticle(b.titre).nom)
  if (a.genre === 'evenement' && b.genre === 'evenement') return jour(a.starts_at) === jour(b.starts_at) && memeEvenement(a.titre, b.titre)
  return JSON.stringify(a) === JSON.stringify(b)
}

/** Ce qu'il reste à écrire, et ce qui est réglé d'avance (déjà noté, illisible). Les mots d'une autre maison attendent la leur. */
export function aAjouter(dits: readonly DitASiri[], famille: string, vu: Vu): { ecrire: { ids: string[]; ligne: LigneSiri }[]; regles: string[] } {
  const ecrire: { ids: string[]; ligne: LigneSiri }[] = []
  const regles: string[] = []
  for (const d of dits) {
    if (d.famille && d.famille !== famille) continue
    const l = lire(d)
    const deja = !l
      || (l.genre === 'course' && vu.items.some((i) => i.kind === 'course' && !i.done && memeArticle(lireArticle(i.title).nom, lireArticle(l.titre).nom)))
      || (l.genre === 'tache' && vu.items.some((i) => i.kind === 'tache' && !i.done && (i.heure ?? null) === (l.heure ?? null) && presqueMeme(i.title, l.titre)))
      || (l.genre === 'evenement' && vu.events.some((e) => jour(e.starts_at) === jour(l.starts_at) && (e.kind === 'anniversaire') === (l.kind === 'anniversaire') && memeEvenement(e.title, l.titre)))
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
  return {
    moi: s.me.id,
    membres: s.members.map((m) => ({ id: m.id, nom: m.display_name, compte: !!m.user_id })),
    endroits: s.endroits,
    evenements: s.events
      .filter((e) => Math.abs(new Date(e.starts_at).getTime() - now) < an)
      .sort((a, b) => b.starts_at.localeCompare(a.starts_at))
      .slice(0, 250)
      .map(({ id, title, kind, starts_at, all_day, lieu, members, repete, weekly, yearly, fuseau, ends_on, created_by }) => ({ id, title, kind, starts_at, all_day, lieu, members, repete: repete ?? (yearly ? 'annee' : weekly ? 'semaine' : null), ...(ends_on ? { ends_on } : {}), ...(created_by ? { par: created_by } : {}), ...(fuseau ? { fuseau } : {}) })),
    enfants: s.members.filter((m) => !m.user_id).map((m) => m.display_name),
    // ce qui reste à faire et à acheter : de quoi répondre sans réseau (sinon Siri relit la maison, public.widget_siri_etat)
    ...(s.items ? {
      taches: s.items.filter((i) => i.kind === 'tache' && !i.done).slice(-150).map((i) => ({ id: i.id, titre: i.title, echeance: i.echeance ?? null, heure: i.heure ?? null, repete: i.repete ?? null, qui: assignes(i), par: i.created_by })),
      courses: s.items.filter((i) => i.kind === 'course' && !i.done).slice(-150).map((i) => ({ id: i.id, titre: i.title })),
    } : {}),
  }
}

/** Ce que la famille voit arriver : « Mangue », « Dentiste de Léa ». */
export const nomDeLigne = (l: LigneSiri) => (l.genre === 'course' ? lireArticle(l.titre).nom : l.titre)
export const cleDeLigne = (l: LigneSiri) => `${l.genre}:${cle(nomDeLigne(l))}`
