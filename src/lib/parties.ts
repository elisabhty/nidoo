// Jouer en famille, la suite : bataille navale, Qui de nous ?, dessine et devine, devine l'année,
// le téléphone dessiné (table parties), et le mot mystère du jour.
// Les règles sont vérifiées par la base (supabase/migrations/0019_jeux_famille.sql) ; ce fichier les reprend
// pour le mode démo, où les proches fictifs jouent aussi.

import type { Langue } from '../langues/moteur'
import { fuseauFamille } from './fuseau'
import { tirerCartes } from './tirageJeux'

export type PartieKind = 'bataille' | 'quidenous' | 'dessin' | 'annee' | 'telephone' | 'tour' | 'moitie'

/** Un trait de dessin sur une feuille de 1000 × 750 : couleur, épaisseur, points [x, y, x, y…]. */
export type Trait = { c: number; w: number; p: number[] }
export type Dessin = Trait[]
export const FEUILLE_W = 1000
export const FEUILLE_H = 750
// Les couleurs de l'ardoise (le numéro de chaque trait) : les six premières, puis jaune, rose, marron, gris,
// des paillettes dorées et l'arc-en-ciel (Elisa, 29 nov. : « mettre plus de couleurs, paillettes, jaune, gris… »).
// Les deux dernières ne sont pas des couleurs : l'ardoise les dessine avec un motif (src/components/ardoise.tsx).
export const ENCRES = ['#2B2540', '#E5484D', '#2F7FE0', '#2F9E5B', '#F5A524', '#8A5CF0', '#FFD23F', '#F27BB5', '#8A5A3B', '#9A96AE', 'paillettes', 'arcenciel']

type Fin = { abandon?: boolean; par?: string }
export type BatailleState = Fin & {
  phase: 'placement' | 'tirs'
  pret: [boolean, boolean]
  /** les tirs reçus sur le plateau de chacun : 0 rien, 1 dans l'eau, 2 touché */
  b1: number[]
  b2: number[]
  /** les bateaux coulés de chacun (leurs cases) */
  s1: number[][]
  s2: number[][]
  dernier?: { c: number; par: 1 | 2 }
}
/** Une question : le numéro d’une des nôtres, ou le texte d'une question écrite par la famille. */
export type QdnQuestion = number | string
export type QdnRonde = { q: QdnQuestion; v: Record<string, string>; accord: boolean }
export type QdnState = Fin & { q: QdnQuestion[]; i: number; votes: string[]; rondes: QdnRonde[]; accords: number }
export type DessinRonde = { mot: string; dessin: Dessin; essais: string[]; trouve: boolean; par: string }
export type DessinState = Fin & { n: number; i: number; phase: 'dessin' | 'devine'; dessin: Dessin | null; essais: string[]; rondes: DessinRonde[]; trouves: number }
export type AnneeState = Fin & { photos: string[]; fait: string[]; annees?: number[]; reponses?: Record<string, number[]>; totaux?: Record<string, number> }
export type Etape = { par: string; v: string | Dessin }
export type TelState = Fin & { avance: number[]; album?: Etape[][] }
/** Le panda roux, qui peut jouer à la tour (ce n'est pas un membre : la base l'accepte seulement à ce jeu). */
export const PANDA = '00000000-0000-4000-8000-00000000da7a'

/** La tour : les pièces posées (forme, centre, angle, qui l'a posée) et la forme du prochain (tirée par la base). */
export type PieceTour = { k: number; x: number; y: number; a: number; par: string }
export type TourState = Fin & { pieces: PieceTour[]; prochaine: number; dernier?: string; tombe?: boolean; perdant?: string }
/** Moitié-moitié (Elisa, 19 déc., d'après halfandhalf.art) : trois sujets ; pour chacun, l'un dessine la moitié gauche,
 *  l'autre la droite, sans voir celle de l'autre. faits : combien de moitiés chacun a dessinées ; reveles : les dessins
 *  dont les deux moitiés sont faites, recollées (g : la gauche, d : la droite). */
export type MoitieRevele = { g: Dessin; d: Dessin }
export type MoitieState = Fin & { sujets: string[]; faits: [number, number]; reveles: MoitieRevele[] }
export type PartieState = BatailleState | QdnState | DessinState | AnneeState | TelState | TourState | MoitieState

/** Ce que chacun est seul à voir (public.secret_partie). */
export type Secret = {
  flotte?: number[][]
  vote?: string | null
  mot?: string
  annees?: number[]
  mes?: number[] | null
  etapes?: { k: number; j: number; avant: string | Dessin | null }[]
  /** moitié-moitié : mes moitiés déjà dessinées, en attendant celle de l'autre */
  moities?: { k: number; d: Dessin }[]
}

export const PARTIES: Record<PartieKind, { name: string; hint: string; art: string; min: number; max: number }> = {
  bataille: { name: 'Bataille navale', hint: 'Couler la flotte', art: 'jeu-bataille', min: 2, max: 2 },
  dessin: { name: 'Dessine et devine', hint: 'Fais deviner ton dessin', art: 'jeu-dessin', min: 2, max: 2 },
  quidenous: { name: 'Qui de nous ?', hint: 'Votez en secret', art: 'jeu-quidenous', min: 2, max: 8 },
  annee: { name: 'Devine l’année', hint: 'Dater une photo', art: 'jeu-annee', min: 2, max: 8 },
  telephone: { name: 'Téléphone', hint: 'Phrase, dessin…', art: 'jeu-telephone', min: 3, max: 8 },
  // à deux, toujours (Elisa, 29 nov. : « la tour max 2 joueurs ») : avec un proche, ou avec le panda
  tour: { name: 'La tour', hint: 'Ne tremble pas', art: 'jeu-tour', min: 2, max: 2 },
  moitie: { name: 'Moitié-moitié', hint: 'Chacun sa moitié', art: 'jeu-moitie', min: 2, max: 2 },
}

/** Les jeux retirés de « Jouer ensemble » : « Devine l'année », puis le téléphone dessiné (Elisa, 19 déc. : « ça sert à
 *  rien comme jeu »). Leurs anciennes parties ne s'affichent plus nulle part (ni dans les listes, ni dans « à toi »). */
export const PARTIES_RETIREES: readonly PartieKind[] = ['annee', 'telephone', 'quidenous']
export const partieVisible = (p: { kind: PartieKind }) => !PARTIES_RETIREES.includes(p.kind)

/** Moitié-moitié : la moitié de la feuille que dessine le joueur (side : 0 pour celui qui a lancé, 1 pour l'autre) au
 *  dessin k. On alterne : au premier, celui qui a lancé prend la gauche. */
export const coteMoitie = (k: number, side: number): 0 | 1 => ((k + side) % 2 === 0 ? 0 : 1)
export const MOITIE_SECONDES = 25
/** La ligne du milieu : chaque moitié reste de son côté (la base accepte 20 de plus, pour l'épaisseur du trait). */
export const MILIEU = FEUILLE_W / 2
/** Les sujets (la base a la même liste : private.sujets_moitie) : des choses drôles à couper en deux. */
export const SUJETS_MOITIE = [
  'une sirène', 'un dinosaure', 'un robot', 'une licorne', 'un chat astronaute', 'un bonhomme de neige', 'une fusée',
  'un chevalier', 'un monstre', 'un super-héros', 'un dragon', 'un pirate', 'une reine', 'un extraterrestre',
  'un éléphant', 'une girafe', 'un hibou', 'un camion de pompiers', 'un château', 'un clown', 'une voiture de course',
  'un sapin de Noël', 'un gâteau d’anniversaire', 'une sorcière', 'un lapin', 'un cowboy', 'une pieuvre', 'un papillon',
  'un panda roux', 'un cactus', 'une baleine', 'un magicien', 'une fée', 'un ours en pyjama', 'une vache', 'un pingouin',
  'une citrouille', 'un roi', 'un hamburger', 'un vampire', 'un escargot', 'une maison hantée', 'un footballeur',
  'une danseuse', 'un crocodile', 'un mouton', 'un hérisson', 'un bateau pirate', 'une tortue', 'un lion',
]

export const ANNEE_MIN = 1850
export const ANNEE_PHOTOS = 5

// Les parties déjà jouées stockent les indices 0 à 59. Ne jamais les réattribuer.
const ARCHIVE_QDN = [
  'mange le plus',
  'ronfle le plus fort',
  'est toujours en retard',
  'pleure devant les films',
  'chante sous la douche',
  'est le plus gourmand',
  'range le moins sa chambre',
  'a le plus de fous rires',
  'est le plus grognon le matin',
  'passe le plus de temps sur son téléphone',
  'ferait le meilleur chef cuisinier',
  'oublie toujours ses clés',
  'raconte les pires blagues',
  'danse le mieux',
  'est le plus mauvais perdant',
  'se lève le plus tôt',
  's’endort devant la télé',
  'a le plus de patience',
  'fait les meilleurs câlins',
  'survivrait le plus longtemps sur une île déserte',
  'est le plus têtu',
  'parle le plus',
  'a la meilleure mémoire',
  'est le plus frileux',
  'mange le plus de chocolat',
  'ferait le meilleur maître d’école',
  'a le plus peur des araignées',
  'chante le plus faux',
  'est le plus organisé',
  'deviendra célèbre',
  'garde le mieux un secret',
  'fait les meilleurs gâteaux',
  'est le plus aventurier',
  'se perd le plus souvent',
  'a le plus d’imagination',
  'rit le plus fort',
  'est le plus curieux',
  'fait le plus de bêtises',
  'est le roi ou la reine du canapé',
  'prend le plus de photos',
  'est le plus sportif',
  'pique les frites dans l’assiette des autres',
  'met le plus de temps à se préparer',
  'ferait le meilleur président',
  'est le plus généreux',
  'a le plus de chance',
  'ronchonne quand il a faim',
  'aime le plus les animaux',
  'oublie les anniversaires',
  'raconte les meilleures histoires',
  'est le plus drôle',
  'a la main verte',
  'gagne toujours aux jeux de société',
  'trouve toujours une excuse',
  'dort le plus',
  'mange le plus lentement',
  'envoie le plus de messages',
  'ferait le meilleur détective',
  'a les meilleures idées de sorties',
  'serait le premier à sauter en parachute',
]
export const QDN_MANCHES = 8

// Ces numéros sont persistés en base. Ajouter les futures cartes à la fin, sans renuméroter.
export const THEMES_QDN = [
  {
    cle: 'manies', label: 'Manies', emoji: '🧦',
    debut: 60,
    cartes: [
      'met plusieurs réveils à quelques minutes d’écart',
      'garde le meilleur morceau pour la fin',
      'relit le menu après avoir commandé',
      'chante les instruments entre deux couplets',
      'a toujours un verre d’eau à moitié plein quelque part',
      'se prépare le plus vite pour sortir',
      's’assoit toujours à la même place',
      'plie soigneusement les emballages vides',
      'raconte la fin de son histoire avant le début',
      'change de voix au téléphone',
      'ouvre les placards en cherchant une idée de goûter',
      'dit « attends » avant même de savoir pourquoi',
      'se promène en chaussettes même en plein hiver',
      'se regarde dans les vitrines en passant',
      'lit à haute voix les panneaux sur la route',
      'fait des listes pour tout',
      'remue les pieds au rythme de la musique',
      'change les meubles de place sur un coup de tête',
      'prend dix photos pour n’en choisir qu’une',
      's’endort le plus vite pendant un trajet',
      'parle à voix haute en faisant la cuisine',
      'se lève pour vérifier que la porte est fermée',
      'boit son chocolat quand il est déjà froid',
      'cherche des formes dans les nuages',
      'compte les marches en montant un escalier',
      'imite les gens en racontant une conversation',
      'se balade avec une petite réserve de goûters',
      'a toujours une chanson dans la tête',
      'sourit en lisant ses propres messages',
      'termine ses phrases par « tu vois »',
    ],
  },
  {
    cle: 'talents', label: 'Talents', emoji: '🎯',
    debut: 90,
    cartes: [
      'devine qui arrive rien qu’au bruit des clés',
      'repère un arc-en-ciel avant tout le monde',
      'réussit à ouvrir les bocaux les plus récalcitrants',
      'reconnaît une ville sur une photo de rue',
      'retient les paroles après une seule écoute',
      'dessine le mieux de mémoire',
      'trouve les mots les plus longs dans les jeux de lettres',
      'fait rentrer toutes les valises dans le coffre',
      'repère les constellations dans le ciel',
      'sait faire rire quelqu’un sans dire un mot',
      'reconnaît les épices en fermant les yeux',
      'est le plus rapide pour démêler des écouteurs',
      'calcule la monnaie de tête',
      'trouve les meilleures rimes sur le moment',
      'sait où est rangé le plus petit objet de la maison',
      'remporte les duels de regard',
      'imite le mieux le bruit des animaux',
      'emballe les cadeaux aux formes les plus bizarres',
      'réussit à faire tenir une tour de cartes',
      'comprend les règles d’un jeu dès la première explication',
      'reconnaît une fleur à son parfum',
      'devine le coupable au début d’une enquête',
      'fait les meilleures photos quand personne ne pose',
      'se souvient du chemin après un seul passage',
      'a la main verte même avec les plantes oubliées',
      'sait choisir le melon le plus sucré',
      'invente des histoires qui tiennent tout le monde en haleine',
      'retrouve un titre de film avec deux indices',
      'fait les avions en papier qui volent le plus loin',
      'reconnaît un proche sur une photo de bébé',
    ],
  },
  {
    cle: 'liens', label: 'Complicité', emoji: '💛',
    debut: 120,
    cartes: [
      'remarque tout de suite quand quelqu’un a besoin de souffler',
      'donne des nouvelles même quand il ne se passe rien',
      'se souvient des petits détails qu’on lui raconte',
      'pense à laisser une part pour les absents',
      'trouve les surnoms qui restent',
      'propose de raccompagner les autres',
      'nous fait découvrir le plus de nouvelles chansons',
      'lance les applaudissements pour encourager quelqu’un',
      'choisit des cadeaux qui tombent juste',
      'aide les nouveaux à se sentir à leur place',
      'nous rappelle les anniversaires à temps',
      'envoie le message qui fait rire toute la famille',
      'prend le temps de réexpliquer une règle',
      'organise les retrouvailles les plus spontanées',
      'sait faire la paix après un désaccord',
      'nous raconte le mieux les histoires des anciens',
      'propose de faire équipe avec la personne qui débute',
      'nous motive quand on n’a plus envie de continuer',
      'garde les cartes et les petits mots reçus',
      'vient voir en cuisine si on a besoin d’aide',
      'partage ses découvertes sans attendre qu’on lui demande',
      'a le rire le plus contagieux autour de la table',
      'pense à inclure les personnes qui habitent loin',
      'prépare les boissons exactement comme chacun les aime',
      'nous fait essayer des choses qu’on n’oserait pas faire seuls',
      'sait quand un câlin vaut mieux qu’un conseil',
      'donne une seconde vie aux jouets des autres',
      'propose la première photo de groupe',
      'trouve toujours un point commun entre deux personnes',
      'fait durer les au revoir sur le pas de la porte',
    ],
  },
  {
    cle: 'couple', label: 'Couple', emoji: '💞',
    debut: 150,
    cartes: [
      'trouve le plus de prétextes pour prolonger un câlin',
      'se souvient de la tenue de l’autre le jour de la rencontre',
      'lance des « tu te rappelles quand… » juste avant de dormir',
      'fait le premier pas pour se réconcilier',
      'prépare le plus souvent une petite surprise sans occasion spéciale',
      'cherche la main de l’autre en marchant',
      'a inventé le plus de surnoms pour l’autre',
      'se met à sourire avant même de décrocher un appel de l’autre',
      'remarque tout de suite une nouvelle coupe de cheveux',
      'dit « encore cinq minutes » au moment de se quitter',
      'se laisse le plus facilement convaincre de danser dans la cuisine',
      'envoie le plus de chansons pour dire « je pense à toi »',
      'propose les rendez-vous les plus originaux',
      'prend le plus de photos de nous deux',
      'repère dans la rue les endroits où on aimerait habiter',
      'sait quand l’autre a envie de parler sans chercher de solution',
      'écrit les plus longs messages de bonne nuit',
      'fait le plus souvent goûter la première bouchée de son plat à l’autre',
      'préfère régler un petit désaccord avant de se coucher',
      'fait rire l’autre avec un seul regard',
      'sait transformer une soirée ordinaire en rendez-vous',
      'raconte le mieux notre rencontre',
      'pense à prendre une veste en plus pour l’autre',
      'célèbre le plus de petites dates de notre histoire',
      'met la tête sur l’épaule de l’autre dès le début du film',
      'reconnaît la voix de l’autre même dans une foule',
      'laisse le plus de petits mots à des endroits inattendus',
      'a du mal à garder une surprise jusqu’au jour prévu',
      'parle le plus souvent de ce qu’on fera dans dix ans',
      'trouve les mots pour redonner confiance à l’autre',
    ],
  },
]

export function themeDeQuestion(q: QdnQuestion | undefined) {
  return typeof q === 'number' ? THEMES_QDN.find((t) => q >= t.debut && q < t.debut + t.cartes.length) : undefined
}

export function texteQdn(q: QdnQuestion | undefined) {
  if (typeof q === 'string') return q
  if (q === undefined) return '…'
  const t = themeDeQuestion(q)
  return (t ? t.cartes[q - t.debut] : ARCHIVE_QDN[q]) ?? '…'
}

/** Les questions qu'on écrit soi-même en lançant la partie (Elisa, 29 nov. : « max 3 par personne »). */
export const QDN_PERSO_MAX = 3
/** « Qui de nous quatre chante faux ? » → « chante faux » : sans le début ni le point d'interrogation. */
export function nettoyerQuestion(t: string) {
  return t
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^qui\s+(de|d['’])\s*(nous|vous)(\s+(deux|trois|quatre|cinq|six|sept|huit|tous|toutes))?\s*/i, '')
    .replace(/\s*\?+\s*$/, '')
    .slice(0, 80)
    .trim()
}

export function quiDeNous(n: number) {
  return n === 2 ? 'Qui de nous deux' : `Qui de nous ${['', '', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit'][n] ?? n}`
}

export function questionsAuHasard(k = QDN_MANCHES, theme = THEMES_QDN[0]) {
  return tirerCartes(`quidenous.${theme.cle}`, theme.cartes.length, k).map((i) => theme.debut + i)
}

/** Les cases d'un bateau, sur 8 × 8 : case = rangée*8 + colonne. */
export const BN = 8
export const TAILLES = [4, 3, 3, 2]

export function flotte(): number[][] {
  for (;;) {
    const occ = new Set<number>()
    const f: number[][] = []
    let ok = true
    for (const t of TAILLES) {
      let placed = false
      for (let essai = 0; essai < 300 && !placed; essai++) {
        const h = Math.random() < 0.5
        const r0 = Math.floor(Math.random() * (h ? BN : BN + 1 - t))
        const c0 = Math.floor(Math.random() * (h ? BN + 1 - t : BN))
        const cells = Array.from({ length: t }, (_, k) => (r0 + (h ? 0 : k)) * BN + c0 + (h ? k : 0))
        const touche = cells.some((x) => {
          for (let dr = -1; dr <= 1; dr++)
            for (let dc = -1; dc <= 1; dc++) {
              const r = Math.floor(x / BN) + dr
              const c = (x % BN) + dc
              if (r >= 0 && r < BN && c >= 0 && c < BN && occ.has(r * BN + c)) return true
            }
          return false
        })
        if (touche) continue
        cells.forEach((x) => occ.add(x))
        f.push(cells)
        placed = true
      }
      if (!placed) {
        ok = false
        break
      }
    }
    if (ok) return f
  }
}

/** À moi de jouer dans cette partie ? */
export function aMoi(p: { kind: PartieKind; players: string[]; turn: string | null; status: string; state: PartieState }, me: string) {
  if (p.status !== 'en_cours' || !p.players.includes(me)) return false
  const side = p.players.indexOf(me)
  const n = p.players.length
  switch (p.kind) {
    case 'bataille': {
      const s = p.state as BatailleState
      return s.phase === 'placement' ? !s.pret[side] : p.turn === me
    }
    case 'quidenous':
      return !(p.state as QdnState).votes.includes(me)
    case 'dessin':
      return p.turn === me
    case 'annee':
      return side > 0 && !(p.state as AnneeState).fait.includes(me)
    case 'telephone':
      return (p.state as TelState).avance.some((j, k) => j < n && p.players[(k + j) % n] === me)
    case 'tour':
      return p.turn === me
    case 'moitie': {
      const s = p.state as MoitieState
      return s.faits[side] < s.sujets.length
    }
  }
}

/** Qui doit encore jouer (pour « en attente de… »). */
export function attendus(p: { kind: PartieKind; players: string[]; turn: string | null; state: PartieState }): string[] {
  const n = p.players.length
  switch (p.kind) {
    case 'bataille': {
      const s = p.state as BatailleState
      return s.phase === 'placement' ? p.players.filter((_, i) => !s.pret[i]) : p.turn ? [p.turn] : []
    }
    case 'quidenous':
      return p.players.filter((x) => !(p.state as QdnState).votes.includes(x))
    case 'dessin':
      return p.turn ? [p.turn] : []
    case 'annee':
      return p.players.slice(1).filter((x) => !(p.state as AnneeState).fait.includes(x))
    case 'telephone': {
      const s = p.state as TelState
      return [...new Set(s.avance.flatMap((j, k) => (j < n ? [p.players[(k + j) % n]] : [])))]
    }
    case 'tour':
      return p.turn ? [p.turn] : []
    case 'moitie': {
      const s = p.state as MoitieState
      return p.players.filter((_, i) => s.faits[i] < s.sujets.length)
    }
  }
}

/** Un mot sans accents ni espaces, comme la base (private.norm). */
export const norm = (t: string) =>
  t
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z]/g, '')

export function bonneReponse(essai: string, mot: string) {
  const e = norm(essai)
  const m = norm(mot)
  return !!e && (e === m || e === m + 's' || e === m + 'x' || m === e + 's')
}

// ───────── Mot mystère ─────────

export const MOT_ESSAIS = 6
/** Le jour de la maison, AAAA-MM-JJ : le mot change à minuit chez elle, le même pour toute la famille. */
export function jourMaison(d = new Date(), zone: string = fuseauFamille()): string {
  const dans = (timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
  // (un nom trop neuf pour ce téléphone)
  try { return dans(zone) } catch { return dans('Europe/Paris') }
}
/** Les couleurs d'un essai : 2 bien placée, 1 ailleurs dans le mot, 0 absente. */
export function motif(essai: string, mot: string) {
  const res = ['0', '0', '0', '0', '0']
  const reste: string[] = []
  for (let k = 0; k < 5; k++) {
    if (essai[k] === mot[k]) res[k] = '2'
    else reste.push(mot[k])
  }
  for (let k = 0; k < 5; k++) {
    if (res[k] !== '0') continue
    const p = reste.indexOf(essai[k])
    if (p >= 0) {
      res[k] = '1'
      reste.splice(p, 1)
    }
  }
  return res.join('')
}

/** La grille du jour, une seule pour toute la maison (Elisa, 22 déc. : « tous ensemble ») : chacun propose un mot à son
 *  tour. `auteurs` : qui a proposé chaque mot ; `solution` : seulement une fois finie ; `reprise` : quand celui qui
 *  vient de jouer peut rejouer, si personne d'autre n'a pris la suite. */
export type MotMaison = { day: string; mots: string[]; motifs: string[]; auteurs: string[]; trouve: boolean; etoiles: number; solution: string | null; reprise: string | null; /** la langue de la grille (Elisa, 27 déc.) */ langue?: Langue }
/** Ce que rapporte le mot trouvé à cette ligne (la première : 0) : de 6 étoiles au premier essai à 1 au dernier. */
export const etoilesDuMot = (ligne: number) => MOT_ESSAIS - ligne
/** La grille d'aujourd'hui (celle d'hier, gardée à l'écran après minuit, ne compte plus). */
export const grilleDuJour = (g: MotMaison | null | undefined, jour = jourMaison()) => (g && g.day === jour ? g : null)
export const motFini = (g: MotMaison | null) => !!g && (g.trouve || g.mots.length >= MOT_ESSAIS)
/** La langue du mot : celle de la grille commencée ; sinon, celle de la maison. */
export const langueDuMot = (g: MotMaison | null, maison?: { langue: Langue } | null): Langue => (g?.mots.length ? g.langue : maison?.langue) ?? 'fr'
/** Le clavier de chaque langue, en trois rangées. */
export const CLAVIERS: Record<Langue, readonly [string, string, string]> = {
  fr: ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'],
  en: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
  es: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
  pt: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
  it: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
  de: ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM'],
}
/** À qui de proposer : à moi, ou aux autres si je viens de jouer. Seul dans la maison, ou si personne n'a pris la suite à
 *  temps, c'est toujours à moi (la base a le dernier mot : public.mot_proposer). */
export function tourDuMot(g: MotMaison | null, moi: string, joueurs: number, maintenant = Date.now()): 'fini' | 'moi' | 'autres' {
  if (motFini(g)) return 'fini'
  if (!g?.mots.length || joueurs <= 1 || g.auteurs[g.auteurs.length - 1] !== moi) return 'moi'
  return g.reprise && Date.parse(g.reprise) > maintenant ? 'autres' : 'moi'
}

/** Sur la carte de l'accueil (Elisa, 23 déc. : « le nombre d'essais et celui qui a joué en premier ») : qui a commencé, et
 *  à qui le tour. `premier` : son prénom, « moi » si c'est moi ; `tourDe` : « de Paul » quand on n'attend que lui (`sonTour` :
 *  c'est aussi lui qui a commencé). Une seule personne lit la carte (Elisa, 25 déc.) : « à ton tour » quand c'est à elle ;
 *  quand elle vient de jouer, on le lui dit d'abord, sinon « Mamie a commencé, au tour des autres » avait l'air de l'appeler. */
export function motCarteTexte(x: { n: number; seul: boolean; premier: string; tour: 'fini' | 'moi' | 'autres'; jeViensDeJouer?: boolean; tourDe?: string; sonTour?: boolean }): string {
  if (x.seul) return x.n ? 'À toi de continuer' : 'À toi de deviner'
  if (!x.n) return 'Qui va commencer ?'
  const debut = x.premier === 'moi' ? 'Tu as commencé' : `${x.premier} a commencé`
  if (x.tour === 'autres') return x.sonTour ? `${debut}, c’est son tour` : `${x.premier === 'moi' ? debut : 'Tu as joué'}, au tour ${x.tourDe ?? 'des autres'}`
  return `${debut}, ${x.jeViensDeJouer ? 'à toi de rejouer' : 'à\u00A0ton\u00A0tour'}\u00A0!`
}
/** Le nombre d'essais, à côté des têtes ; quand il n'en reste qu'un, on le dit. */
export const motEssaisTexte = (n: number, fini = false) => (n === MOT_ESSAIS - 1 && !fini ? 'Dernier essai' : n ? `${n} essai${n > 1 ? 's' : ''} sur ${MOT_ESSAIS}` : `${MOT_ESSAIS} essais`)
/** Les têtes de la carte : celui qui a commencé, puis la dernière autre personne à avoir joué. */
export function motJoueursVus(auteurs: string[]): string[] {
  const premier = auteurs[0]
  if (!premier) return []
  const autre = [...auteurs].reverse().find((a) => a !== premier)
  return autre ? [premier, autre] : [premier]
}
/** L'équipe, quand elle ne tient pas sur la rangée (Elisa, 23 déc. : « ça fait quoi s'il y a 10 personnes ? ») : moi, qui a
 *  trouvé, puis qui vient de jouer ; les autres se regroupent dans la dernière place. `places` : combien tiennent. */
export function motEquipe(ids: string[], auteurs: string[], trouveur: string | undefined, places: number): { devant: string[]; autres: string[] } {
  const joues = [...new Set([...auteurs].reverse())].filter((a) => ids.includes(a))
  const ordre = [...new Set([ids[0], ...(trouveur && ids.includes(trouveur) ? [trouveur] : []), ...joues, ...ids])]
  if (ids.length <= places) return { devant: ids, autres: [] }
  return { devant: ordre.slice(0, places - 1), autres: ordre.slice(places - 1) }
}
/** Ce qu'on dit du mot trouvé, selon le nombre d'essais. */
export const motBravo = (essais: number, seul = false) =>
  essais <= 1 ? 'Du premier coup, incroyable !'
    : essais === 2 ? 'En 2 essais, quel flair !'
      : essais === 3 ? 'En 3 essais, bien joué !'
        : essais === 4 ? 'En 4 essais, bien vu !'
          : essais < MOT_ESSAIS ? `En ${essais} essais, bien cherché !`
            : `${seul ? 'Tu as' : 'Vous avez'} trouvé le mot au dernier essai !`
/** Et du mot pas trouvé : s'il ne manquait qu'une lettre, on le dit. */
export const motPresque = (motifs: string[]) => (motifs.some((m) => [...m].filter((c) => c === '2').length >= 4) ? 'Si près : il ne manquait qu’une lettre !' : 'On se rattrape avec le prochain !')
/** Le temps avant le prochain mot : il change à minuit à la maison, où qu'on soit. */
export function msAvantMot(maintenant = new Date()): number {
  const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: fuseauFamille(), hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(maintenant).split(':').map(Number)
  return 86400000 - ((h * 60 + m) * 60 + s) * 1000 - maintenant.getMilliseconds()
}
export function texteAvantMot(ms: number): string {
  const min = Math.ceil(ms / 60000)
  if (min <= 1) return 'dans une minute'
  return min < 60 ? `dans ${min} min` : `dans ${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`
}

// ───────── Pour la démo : des dessins tout faits, des phrases, des mots ─────────

const cercle = (cx: number, cy: number, r: number, n = 28) => Array.from({ length: n + 1 }, (_, i) => [Math.round(cx + r * Math.cos((i / n) * Math.PI * 2)), Math.round(cy + r * Math.sin((i / n) * Math.PI * 2))]).flat()
const t = (c: number, w: number, ...p: number[]): Trait => ({ c, w, p })

export const DESSINS_DEMO: Record<string, Dessin> = {
  soleil: [t(4, 14, ...cercle(500, 375, 120)), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return t(4, 12, Math.round(500 + 160 * Math.cos(a)), Math.round(375 + 160 * Math.sin(a)), Math.round(500 + 240 * Math.cos(a)), Math.round(375 + 240 * Math.sin(a))) })],
  maison: [t(0, 12, 300, 650, 300, 380, 700, 380, 700, 650, 300, 650), t(1, 12, 260, 400, 500, 180, 740, 400), t(0, 10, 450, 650, 450, 520, 550, 520, 550, 650), t(2, 10, 590, 440, 660, 440, 660, 500, 590, 500, 590, 440)],
  arbre: [t(0, 14, 470, 680, 470, 450), t(0, 14, 530, 680, 530, 450), t(3, 14, ...cercle(500, 330, 160))],
  poisson: [t(2, 12, 250, 375, 400, 260, 600, 300, 700, 375, 600, 450, 400, 490, 250, 375), t(2, 12, 700, 375, 820, 280, 820, 470, 700, 375), t(0, 16, 360, 350, 362, 352)],
  coeur: [t(1, 16, 500, 640, 280, 420, 260, 300, 330, 220, 430, 230, 500, 320, 570, 230, 670, 220, 740, 300, 720, 420, 500, 640)],
  fleur: [t(3, 12, 500, 680, 500, 420), ...[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return t(5, 12, ...cercle(Math.round(500 + 85 * Math.cos(a)), Math.round(330 + 85 * Math.sin(a)), 55, 18)) }), t(4, 14, ...cercle(500, 330, 40, 16))],
  chat: [t(0, 12, ...cercle(500, 420, 180)), t(0, 12, 360, 300, 340, 160, 440, 250), t(0, 12, 640, 300, 660, 160, 560, 250), t(0, 16, 440, 400, 442, 402), t(0, 16, 560, 400, 562, 402), t(1, 10, 480, 470, 500, 490, 520, 470), t(0, 6, 380, 480, 250, 460), t(0, 6, 380, 500, 250, 520), t(0, 6, 620, 480, 750, 460), t(0, 6, 620, 500, 750, 520)],
  bateau: [t(0, 12, 220, 480, 780, 480, 680, 600, 320, 600, 220, 480), t(0, 10, 500, 480, 500, 150), t(1, 10, 500, 170, 700, 440, 500, 440), t(2, 8, 120, 660, 250, 640, 380, 670, 510, 640, 640, 670, 770, 640, 900, 660)],
  lune: [t(4, 14, 560, 160, 420, 220, 360, 380, 420, 540, 560, 600, 470, 500, 450, 380, 470, 260, 560, 160)],
  nuage: [t(2, 12, 260, 500, 250, 420, 330, 380, 380, 290, 480, 260, 570, 300, 640, 260, 730, 300, 750, 400, 760, 500, 260, 500)],
}
export const PHRASES_DEMO = [
  'Un chat qui fait du ski',
  'Mamie mange une glace géante',
  'Un poisson qui lit le journal',
  'Le soleil qui fait la sieste',
  'Une maison qui s’envole',
  'Un arbre qui danse sous la pluie',
  'Papa qui pêche une baleine',
  'Une fleur qui chante',
]
export const DEVINETTES_DEMO = ['Un gros soleil', 'Une maison', 'Un bateau sur la mer', 'Un chat tout rond', 'Une fleur', 'Un poisson qui sourit', 'Un cœur', 'La lune']

/** Les mots du mot mystère (la vraie liste est dans la base ; celle-ci sert à la démo). */
export const MOTS_DEMO: Record<Langue, string[]> = {
  fr: ['ARBRE', 'AVION', 'BALLE', 'CHIEN', 'FLEUR', 'GLACE', 'LAPIN', 'NEIGE', 'PLAGE', 'POMME', 'SAPIN', 'TABLE', 'TRAIN', 'VACHE', 'PIANO', 'ROBOT', 'CREPE', 'PANDA', 'HIBOU', 'SUCRE'],
  en: ['TREES', 'PLANE', 'PUPPY', 'BEACH', 'APPLE', 'TABLE', 'TRAIN', 'PIANO', 'ROBOT', 'PANDA', 'SUGAR', 'CLOUD', 'HORSE', 'BREAD', 'MUSIC', 'SMILE', 'LEMON', 'TIGER', 'HOUSE', 'HONEY'],
  es: ['ARBOL', 'AVION', 'PERRO', 'PLAYA', 'NIEVE', 'FRESA', 'SILLA', 'PIANO', 'ROBOT', 'PANDA', 'LIMON', 'NUBES', 'QUESO', 'LIBRO', 'BAILE', 'TIGRE', 'CIELO', 'DULCE', 'GATOS', 'FUEGO'],
  pt: ['PRAIA', 'GATOS', 'LIVRO', 'FESTA', 'CHUVA', 'PEIXE', 'PORTA', 'PIANO', 'NOITE', 'PANDA', 'FRUTA', 'NUVEM', 'LEITE', 'BOLOS', 'VERDE', 'TIGRE', 'FOLHA', 'CIRCO', 'BANHO', 'MILHO'],
  it: ['GATTO', 'LIBRO', 'PIZZA', 'FIORE', 'CIELO', 'TRENO', 'PORTA', 'PIANO', 'ROBOT', 'PANDA', 'LATTE', 'TORTA', 'VENTO', 'BOSCO', 'FESTA', 'TIGRE', 'MIELE', 'PONTE', 'VOLPE', 'PIUMA'],
  de: ['APFEL', 'BLUME', 'KATZE', 'TISCH', 'WOLKE', 'STERN', 'TORTE', 'PIANO', 'INSEL', 'PANDA', 'MILCH', 'REGEN', 'BIRNE', 'KERZE', 'VOGEL', 'TIGER', 'SONNE', 'HAFEN', 'MUSIK', 'PFERD'],
}
