// Les jeux de soirée en direct (Elisa, 10 déc. : ses maquettes « T’avoues ou pas ? », « Classe-moi ça ! »,
// « Donne les rôles », « C’est grave ou pas ? », et « Temps réel »). Chacun joue sur son téléphone, dans le salon de la
// famille pour ce jeu ; la base garde les réponses cachées jusqu'à la révélation
// (supabase/migrations/20261210020000_soirees_direct.sql). Version famille : pas d'ambiance « Spicy » ni de
// « Red flags » amoureux, et les pourcentages sont ceux de la famille, pas des chiffres inventés.

import { DILEMME, TRIO } from './jeuxSoiree'
import { AVOUES, GRAVE, ECRIT, VERITES, CONNAIT, PROBABLE, type Theme } from './questionsSoiree'
import { CLASSE, ROLES } from './defisSoiree'
import { tirerCartes } from './tirageJeux'

// probable, trio, dilemme : les anciens jeux « sur un seul téléphone », passés en direct (Elisa, 12 déc.)
export type JeuDirect = 'avoues' | 'classe' | 'roles' | 'grave' | 'ecrit' | 'verites' | 'connait' | 'probable' | 'trio' | 'dilemme'

/** Garde la ponctuation avec le mot voisin à l’écran, sans changer les cartes envoyées. */
export function texteCarte(texte = '') {
  return texte.replace(/« /g, '«\u00a0').replace(/ ([?!»%€])/g, '\u00a0$1')
}

/** Des pourcentages entiers qui totalisent 100 (plus grand reste) : 1 voix sur 3, 1 sur 3, 1 sur 3
 *  donne 34/33/33, jamais 33/33/33. Sans voix du tout, tout reste à 0. */
export function pourcentages(nombres: number[]): number[] {
  const total = nombres.reduce((t, n) => t + n, 0)
  if (!total) return nombres.map(() => 0)
  const parts = nombres.map((n) => (n / total) * 100)
  const entiers = parts.map(Math.floor)
  let reste = 100 - entiers.reduce((t, n) => t + n, 0)
  const ordre = nombres.map((n, i) => i).sort((a, b) => (parts[b] - entiers[b]) - (parts[a] - entiers[a]) || nombres[b] - nombres[a] || a - b)
  for (const i of ordre) {
    if (!reste) break
    entiers[i]++
    reste--
  }
  return entiers
}

/** Les jeux en deux temps : on écrit en secret, puis on vote (ou la vedette valide). */
export const DEUX_TEMPS: JeuDirect[] = ['ecrit', 'verites', 'connait']
export type ActionDirect = 'entrer' | 'repondre' | 'reveler' | 'suivante' | 'quitter' | 'lire'
/** Ce qu'on joue à cette manche : le texte voyage avec le salon, pour que tous voient la même chose. */
export type ContenuDirect = {
  q?: string; titre?: string; items?: string[]; roles?: string[]; amb?: string; n?: number; vedette?: string
  /** une partie (Elisa, 12 déc. : « ils choisissent 10, 15, 20 ou 30 manches, tirées au hasard ») : combien, l'ordre
   *  tiré, et où on en est. Sans total : on est encore aux réglages. */
  total?: number; tirage?: number[]; k?: number
}
export type ReponseDirect = boolean | number | string | number[] | string[] | (string | null)[] | { phrases: string[]; mensonge: number } | Record<string, number>
/** Ce que la base publie à l'étape 2, sans rien trahir. */
export type VueDirect = { cartes?: string[]; profils?: Record<string, string[]>; reponses?: Record<string, string> }
export interface SalonDirect {
  id: string
  family_id: string
  jeu: JeuDirect
  joueurs: string[]
  manche: number
  contenu: ContenuDirect
  ont_repondu: string[]
  /** null tant que ce n'est pas révélé. Jeux en deux temps : le secret (auteurs, mensonges) + votes */
  reponses: Record<string, ReponseDirect> | null
  etape?: number
  vue?: VueDirect | null
  revision: number
  maj: string
  ma_reponse: ReponseDirect | null
}

export type AmbianceDirect = { cle: string; label: string; emoji: string; fond: string }
type Manche = ContenuDirect

const THEMES = {
  avoues: AVOUES, grave: GRAVE, ecrit: ECRIT, verites: VERITES, connait: CONNAIT,
  probable: PROBABLE, classe: CLASSE, roles: ROLES, trio: TRIO, dilemme: DILEMME,
} satisfies Record<JeuDirect, Theme<unknown>[]>

const FONDS = ['#FFFFFF', '#DDD6FE', '#FDA4AF', '#FCE7F3']
export const AMBIANCES_DIRECT = Object.fromEntries(
  Object.entries(THEMES).map(([jeu, themes]) => [
    jeu, themes.map(({ cle, label, emoji }, i) => ({ cle, label, emoji, fond: FONDS[i % FONDS.length] })),
  ]),
) as Record<JeuDirect, AmbianceDirect[]>

function cartes<T>(themes: Theme<T>[], amb: string): T[] {
  // Les anciennes parties de dilemmes et de trios utilisaient une pioche unique.
  if (amb === 'tout') return themes.filter((t) => t.cle !== 'couple').flatMap((t) => t.cartes)
  return themes.find((t) => t.cle === amb)?.cartes ?? []
}

/** Tous les appareils reçoivent les mêmes indices dans le même ordre. */
export function manches(jeu: JeuDirect, amb: string): Manche[] {
  if (jeu === 'trio') return cartes(TRIO, amb).map((t, n) => ({ items: t.map((c) => c.nom), amb, n }))
  if (jeu === 'dilemme') return cartes(DILEMME, amb).map((items, n) => ({ items: [...items], amb, n }))
  if (jeu === 'classe') return cartes(CLASSE, amb).map((items, n) => ({ titre: titreClasse(amb), items: [...items], amb, n }))
  if (jeu === 'roles') return cartes(ROLES, amb).map(({ q, roles }, n) => ({ q, roles: [...roles], amb, n }))
  return cartes(THEMES[jeu], amb).map((q, n) => ({ q, amb, n }))
}

export const unite: Record<JeuDirect, string> = { avoues: 'questions', classe: 'manches', roles: 'scénarios', grave: 'situations', ecrit: 'questions', verites: 'sujets', connait: 'questions', probable: 'questions', trio: 'trios', dilemme: 'dilemmes' }

/** La manche suivante de la même ambiance (au hasard pour commencer, ou après une manche écrite par la famille). */
export function prochaine(jeu: JeuDirect, c: ContenuDirect | null, amb?: string): ContenuDirect {
  const choix = amb ?? c?.amb
  const a = AMBIANCES_DIRECT[jeu].find((t) => t.cle === choix)?.cle ?? AMBIANCES_DIRECT[jeu][0].cle
  const liste = manches(jeu, a)
  const n = !amb && c && typeof c.n === 'number' && c.amb === a ? (c.n + 1) % liste.length : Math.floor(Math.random() * liste.length)
  return liste[n]
}

/** Les longueurs de partie qu'on propose. */
export const LONGUEURS = [10, 15, 20, 30] as const

/** Une partie neuve : « total » manches de l'ambiance, tirées au hasard, sans doublon. */
export function demarrer(jeu: JeuDirect, amb: string, total: number): ContenuDirect {
  const liste = manches(jeu, amb)
  const tirage = tirerCartes(`${jeu}.${amb}`, liste.length, Math.max(1, total))
  return { ...liste[tirage[0]], total: tirage.length, tirage, k: 0 }
}

/** La manche d'après dans la partie, ou null : c'était la dernière. */
export function suivanteDansPartie(jeu: JeuDirect, c: ContenuDirect): ContenuDirect | null {
  const { tirage, total, k = 0, amb } = c
  if (!tirage || !total || !amb || k + 1 >= total) return null
  const liste = manches(jeu, amb)
  const m = liste[tirage[k + 1]]
  return m ? { ...m, total, tirage, k: k + 1 } : null
}

/** Garde le fil de la partie sur une manche écrite par la famille (elle ne compte pas dans le total). */
export const dansLaPartie = (c: ContenuDirect, de: ContenuDirect): ContenuDirect =>
  de.total ? { ...c, amb: c.amb ?? de.amb, total: de.total, tirage: de.tirage, k: de.k } : c

/** Le titre de l'échelle d'une manche « Classe-moi » écrite par la famille. */
export const titreClasse = (amb: string | undefined) => CLASSE.find((t) => t.cle === (amb ?? 'genant'))?.titre ?? 'Ton classement'

/** Les badges des rangs, du moins pire au pire. */
export const RANGS = [
  { label: 'Ça passe', fond: '#6EE7B7', rot: '-4deg' },
  { label: 'Malaise', fond: '#FDE047', rot: '3deg' },
  { label: 'Le pire', fond: '#FB7185', rot: '-3deg' },
]

export function thermo(n: number) {
  if (n <= 2) return { fond: '#6EE7B7', label: 'Chill absolu 🧊' }
  if (n <= 4) return { fond: '#A7F3D0', label: 'Pas très grave 😎' }
  if (n <= 6) return { fond: '#FDE047', label: 'Moyen 😬' }
  if (n <= 8) return { fond: '#FB923C', label: 'Vraiment limite 🔥' }
  return { fond: '#FB7185', label: 'Impardonnable 🚨' }
}

/** Le joueur le plus « chaos » : celui dont le classement s'éloigne le plus des autres (la maquette). */
export function chaos(classements: [string, number[]][]): string | null {
  if (classements.length < 2) return null
  let max = -1
  let qui: string | null = null
  for (const [a, ra] of classements) {
    let d = 0
    for (const [b, rb] of classements) if (a !== b) d += ra.reduce((s, r, i) => s + Math.abs(r - (rb[i] ?? r)), 0)
    if (d > max) {
      max = d
      qui = a
    }
  }
  return max > 0 ? qui : null
}

const DEMO_ECRIT = ['Valise perdue à la gare', 'Je plaide coupable !', 'Demandez à ma mère', 'Une chaussette orpheline', 'Toujours en retard mais stylé', 'Trop de goûters, zéro plan']
const DEMO_VERITES = [
  { phrases: ['J’ai déjà dormi dans un aéroport', 'Je n’ai jamais cassé un os', 'J’ai gagné un concours de chant'], mensonge: 2 },
  { phrases: ['Je sais jongler avec 3 mandarines', 'J’ai peur des pigeons', 'J’ai déjà sauté en parachute'], mensonge: 2 },
  { phrases: ['Je trie mes livres par couleur', 'J’ai vécu un an au Canada', 'Je déteste les olives'], mensonge: 1 },
]
const DEMO_CONNAIT = ['Des pâtes', 'La raclette', 'Aucune idée !', 'Un bon gâteau', 'Le chocolat chaud']
/** Ce que dit un proche fictif du mode démo, à l'étape 1 des jeux en deux temps. */
export function ecritAuHasard(jeu: JeuDirect, rang = 0, graine = 0): ReponseDirect {
  // rang : la place du proche dans le salon, pour que deux proches n'écrivent jamais la même chose
  const pris = <T,>(l: T[]) => l[(graine + rang) % l.length]
  if (jeu === 'ecrit') return pris(DEMO_ECRIT)
  if (jeu === 'verites') return pris(DEMO_VERITES)
  return pris(DEMO_CONNAIT)
}

/** Une réponse au hasard, pour les proches fictifs du mode démo. */
export function reponseAuHasard(jeu: JeuDirect, joueurs: string[]): ReponseDirect {
  if (jeu === 'avoues') return Math.random() < 0.6
  if (jeu === 'grave') return Math.floor(Math.random() * 11)
  if (jeu === 'classe' || jeu === 'trio') return [1, 2, 3].sort(() => Math.random() - 0.5)
  if (jeu === 'dilemme') return Math.random() < 0.5 ? 0 : 1
  if (jeu === 'probable') return joueurs[Math.floor(Math.random() * joueurs.length)]
  const m = [...joueurs].sort(() => Math.random() - 0.5)
  return joueurs.length >= 3 ? m.slice(0, 3) : [0, 1, 2].map(() => joueurs[Math.floor(Math.random() * joueurs.length)])
}
