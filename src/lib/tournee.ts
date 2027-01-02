import type { Langue } from '../langues/moteur'
import { cle } from './courses'
import { photoDe, platDe, recetteNommee, type Recette } from './recettes'
import { CARTES, IDEES, TITRES } from './tourneeIdees'
import { reponsesDe, type PollVote } from './types'

// Le titre reste lisible dans les notifications et sur les anciennes versions. Les propositions de Nidoo changent de langue ; le texte
// libre reste tel quel.
const LANGUES: Langue[] = ['fr', 'en', 'es', 'pt', 'it', 'de']
/** `nom` : sans l'émoji ; `image` : une adresse à montrer ; `dit` : ce qui part dans la demande (« ☕ Cappuccino »). */
export type Idee = { emoji: string; nom: string; image: string | null; dit: string }
type Ligne = { emoji: string; art: string; noms: string[]; proposee: boolean }

const LISTES: { titre: string[]; l: Ligne[] }[][] = IDEES.map((t) => {
  const g: { titre: string[]; l: Ligne[] }[] = []
  for (const x of t.trim().split('\n')) {
    if (x.startsWith('# ')) { g.push({ titre: x.slice(2).split('|'), l: [] }); continue }
    const proposee = !x.startsWith('-'), [emoji, art, ...noms] = (proposee ? x : x.slice(1)).split('|')
    g[g.length - 1].l.push({ emoji, art, noms, proposee })
  }
  return g
})
/** « ☕ Cappuccino » → « Cappuccino » */
export const sansEmoji = (t: string) => t.replace(/^[^\p{L}\p{N}]+/u, '').trim()
const dire = (emoji: string, nom: string) => `${emoji ? `${emoji} ` : ''}${nom}`.slice(0, 80).trim()
const enIdee = (x: Ligne, i: number): Idee => ({ emoji: x.emoji, nom: x.noms[i], image: `./art/${x.art}.webp`, dit: dire(x.emoji, x.noms[i]) })

// chaque nom, dans chaque langue, retrouve sa ligne ; la même chose dans deux listes n'a qu'une entrée
const PAR_NOM = new Map<string, Ligne>()
for (const proposee of [true, false]) for (const g of LISTES.flat()) for (const x of g.l) if (x.proposee === proposee) for (const n of x.noms) { const k = cle(n); if (!PAR_NOM.has(k)) PAR_NOM.set(k, x) }

export function tournee(lang: Langue) {
  const i = Math.max(0, LANGUES.indexOf(lang)), titre = TITRES[i]
  const types = CARTES.map(({ icone, art, noms, courts }, k) => {
    const groupes = LISTES[k].map((g) => ({ titre: g.titre[i], l: g.l.filter((x) => x.proposee).map((x) => enIdee(x, i)) }))
    return { icone, art: `./art/mochi/${art}.webp`, nom: noms[i], court: courts?.[i] ?? noms[i], question: `${icone} ${noms[i]} · ${titre}`, groupes }
  })
  return { titre, types, i }
}

/** Une recette comme proposition ; `traduire` : son nom dans la langue de l'appli. */
export const ideeDeRecette = (r: Recette, traduire: (t: string) => string | null = () => null): Idee => {
  const nom = traduire(r.nom) ?? r.nom
  return { emoji: r.emoji, nom, image: photoDe(r) ?? platDe(r), dit: dire(r.emoji, nom) }
}

/** Ce qu'une réponse veut dire : son nom dans la langue de celui qui lit, et son image si Nidoo la connaît. */
export function lireIdee(dit: string, lang: Langue): Idee {
  const i = Math.max(0, LANGUES.indexOf(lang)), nu = sansEmoji(dit), x = PAR_NOM.get(cle(nu)), r = nu ? recetteNommee(nu) : null
  // (« Crêpes » est la recette, « Crêpe » le goûter)
  if (nu && x && (r?.nom !== nu || x.noms.includes(nu))) return { ...enIdee(x, i), dit }
  return { emoji: nu && nu !== dit.trim() ? dit.slice(0, dit.indexOf(nu)).trim() : '', nom: r?.nom ?? (nu || dit), image: r ? photoDe(r) ?? platDe(r) : null, dit }
}

const QUESTIONS = new Map<string, number>(TITRES.flatMap((t) => CARTES.flatMap((c, k) => [...c.noms, ...(c.anciens ?? [])].map((n) => [`${c.icone} ${n} · ${t}`, k] as const))))
export function lireTournee(body: string | null, lang: Langue) {
  const k = QUESTIONS.get(body ?? '')
  return k === undefined ? null : { ...tournee(lang).types[k], k, lire: (s: string) => lireIdee(s, lang) }
}

/** Ce que les proches ont choisi et qui le veut, le plus demandé d'abord : de quoi préparer d'un coup d'œil. */
export function comptes(options: readonly string[], votes: readonly (Pick<PollVote, 'option_index' | 'choix'> & { member_id?: string })[], lang: Langue): { idee: Idee; n: number; qui: string[] }[] {
  return options.map((o, j) => { const l = votes.filter((v) => reponsesDe(v).includes(j)); return { idee: lireIdee(o, lang), n: l.length, qui: l.flatMap((v) => v.member_id ?? []) } }).filter((x) => x.n).sort((a, b) => b.n - a.n)
}

/** Une demande par page, sélection ancrée sur son identifiant même si un proche en publie une autre. */
export function pageTournee<T extends { id: string }>(demandes: readonly T[], id: string | null) {
  const index = Math.max(0, demandes.findIndex(m => m.id === id))
  return { index, actuelle: demandes[index] ?? null, recente: demandes[index - 1] ?? null, ancienne: demandes[index + 1] ?? null }
}
