// « On installe la maison » (Elisa, 17 déc.) : juste après la création (ou l'arrivée) dans une maison, quelques
// questions courtes qui la remplissent pour de vrai : qui vit là, ses journées, les emplois du temps, les repas, les
// contacts, les premières choses ; et pour finir, la maison s'éveille (la voix, le ciel, le signe : src/screens/Eveil.tsx).
// Une question par page, chacune se passe, et on reprend où on en était si on a fermé l'appli. Ici : les règles seulement (src/screens/Installation.tsx les affiche).
//
// Qui remplit l'emploi du temps ? (Elisa : « normalement c'est l'enfant qui doit mettre son planning, ça dépend de
// l'âge aussi ») :
//   • bébé : pas d'école, mais sa crèche ou sa nounou peuvent s'y noter (Elisa, 23 déc.) ;
//   • maternelle, primaire : le parent, avec une journée type (pas de Pronote à cet âge) ;
//   • collège, lycée : lui-même, quand il arrive avec son téléphone ; le parent, s'il n'en a pas (Pronote, photo) ;
//   • un adulte en études ou en formation : lui-même.
//
// Les journées (Elisa, 19 déc.) : « Je m'occupe d'un ou plusieurs enfants » dit qui tient les horaires des enfants ;
// l'écran d'après (« Chacun son rythme ») propose seulement ce qui sert : mes horaires de travail, mes cours, ceux de mes
// enfants. À la retraite, ou à la maison sans enfant, on passe. Pas un mot de Pronote ici : les façons d'importer
// viennent après « + Ajouter ».

export type Niveau = 'bebe' | 'maternelle' | 'primaire' | 'college' | 'lycee'
/** Ce qui remplit mes journées (plusieurs réponses possibles : on peut travailler et étudier). « reconversion » : « Je suis
 *  en formation » (le nom est resté, pour les réponses déjà gardées) ; « enfants » : je m'occupe d'un ou plusieurs enfants. */
export type Journee = 'travail' | 'etudes' | 'reconversion' | 'maison' | 'retraite' | 'enfants' | 'primaire' | 'college' | 'lycee'
export type Role = 'cree' | 'rejoint'
export type Page = 'famille' | 'moi' | 'plannings' | 'allergies' | 'gouts' | 'contacts' | 'debut' | 'voix' | 'siri' | 'position' | 'notifs'

/** Un enfant annoncé, qui arrivera avec son téléphone : il n'est pas créé ici (il le serait deux fois). */
export type Attendu = { id: string; prenom: string; niveau: Niveau }
export type Installation = {
  role: Role
  page: Page
  /** la classe de chaque enfant ajouté (id du membre) */
  niveaux: Record<string, Niveau>
  attendus: Attendu[]
  /** mes journées ; vide : pas encore dit */
  journees: Journee[]
  /** la page « On personnalise ton expérience » est passée : en reprenant, on revient droit à la question */
  commence?: boolean
  /** ce qu'on a dit à sa maison (« La maison s'éveille ») : sa première tâche, et le jour s'il y en a un */
  dite?: { titre: string; jour: string | null; /** confiée à un autre que moi : c'est à lui qu'elle sera rappelée */ autre?: boolean }
  /** « Finir plus tard » : elle ne se rouvre plus toute seule, on la retrouve dans Famille › Réglages */
  pause?: boolean
}

export const NIVEAUX: { key: Niveau; label: string }[] = [
  { key: 'bebe', label: 'Bébé' },
  { key: 'maternelle', label: 'Maternelle' },
  { key: 'primaire', label: 'Primaire' },
  { key: 'college', label: 'Collège' },
  { key: 'lycee', label: 'Lycée' },
]
export const libelleNiveau = (n: Niveau | undefined) => NIVEAUX.find((x) => x.key === n)?.label ?? ''

/** À partir du collège, on propose d'abord qu'il arrive avec son téléphone et remplisse le sien. */
export const telephoneParDefaut = (n: Niveau) => n === 'college' || n === 'lycee'
/** Un enfant ajouté ici a un emploi du temps à remplir, sauf un bébé. */
export const aUnPlanning = (n: Niveau | undefined) => n !== 'bebe'
/** Par où commencer : une journée type avant le collège, Pronote ou une photo ensuite. */
export const modeDeDepart = (n: Niveau | undefined): 'type' | 'menu' => (n === 'maternelle' || n === 'primaire' ? 'type' : 'menu')
/** Mes journées appellent un emploi du temps de cours (le mien) : école, études, formation. */
export const jeSuisEnCours = (j: readonly Journee[]) => j.some((x) => ['etudes', 'reconversion', 'primaire', 'college', 'lycee'].includes(x))
/** Ce que l'écran « Chacun son rythme » me propose pour moi : mes horaires de travail, mes cours, les deux, ou rien. */
export function monEmploiDuTemps(j: readonly Journee[]): { titre: string; detail: string } | null {
  const travail = j.includes('travail')
  const cours = jeSuisEnCours(j)
  if (travail && cours) return { titre: 'Mes horaires et mes cours', detail: 'Travail, études, formation…' }
  if (travail) return { titre: 'Mes horaires de travail', detail: 'Tes jours, tes heures' }
  if (cours) return { titre: 'Mon emploi du temps', detail: 'Cours, études, formation…' }
  return null
}

/** « Chacun son rythme » : de qui on propose l'emploi du temps, en plus du mien. Dans la maison que je crée, tous ceux que
 *  je viens d'ajouter, le bébé (la crèche, la nounou) et le grand-parent (ses rendez-vous) aussi, les enfants d'abord
 *  (Elisa, 23 déc. : « on ne voit pas les gens qu'on a ajoutés avant »). Dans celle que je rejoins : les enfants, si je m'en occupe. */
export function prochesAOrganiser<T extends { id: string }>(o: { role: Role; moi: string; /** je suis un enfant */ enfant: boolean; /** je m'occupe d'enfants */ sesEnfants: boolean; enfants: readonly T[]; sansTelephone: readonly T[] }): T[] {
  if (o.enfant) return []
  if (o.role !== 'cree') return o.sesEnfants ? [...o.enfants] : []
  return [...o.enfants, ...o.sansTelephone.filter((m) => m.id !== o.moi && !o.enfants.some((e) => e.id === m.id))]
}

/** L'ordre des pages. Les quatre dernières ne font qu'une histoire, « La maison s'éveille » (Elisa, 22 déc. : « prendre en
 *  compte les autorisations, micro, position, etc. […] vraiment immersif ») : ce qu'on dit à sa maison (le micro), et même
 *  de loin, sans ouvrir l'appli (Siri, 23 déc. : « sur l'onboarding, pour qu'il l'autorise »), monte
 *  au ciel, le vrai, celui d'ici (la position), et redescend allumer la lanterne (les notifications). */
const ORDRE: readonly Page[] = ['famille', 'moi', 'plannings', 'allergies', 'gouts', 'contacts', 'debut', 'voix', 'siri', 'position', 'notifs']
export const EVEIL: readonly Page[] = ['voix', 'siri', 'position', 'notifs']

/** Les pages, dans l'ordre. Elles ne se montrent que si elles ont quelque chose à demander. */
export function pagesDe(o: { role: Role; enfant: boolean; plannings: boolean; cuisineFaite: boolean; /** cette version de l'appli sait parler à Siri */ siri?: boolean }): Page[] {
  const non: (Page | false)[] = [
    // celui qui rejoint ne refait pas la maison : elle est déjà remplie par celle qui l'a créée
    o.role !== 'cree' && 'famille',
    !o.plannings && 'plannings',
    (o.role !== 'cree' || o.cuisineFaite) && 'allergies',
    (o.role !== 'cree' || o.cuisineFaite) && 'gouts',
    // un enfant ne tient pas les contacts d'urgence de la maison
    o.enfant && 'contacts',
    !o.siri && 'siri',
  ]
  return ORDRE.filter((p) => !non.includes(p))
}

/** La page d'après (ou d'avant) ; null : il n'y en a plus. La page gardée peut avoir disparu entre-temps. */
export function pageVoisine(pages: readonly Page[], page: Page, sens: 1 | -1): Page | null {
  const i = pages.indexOf(page)
  if (i >= 0) return pages[i + sens] ?? null
  const rang = ORDRE.indexOf(page)
  return sens === 1 ? pages.find((p) => ORDRE.indexOf(p) > rang) ?? null : [...pages].reverse().find((p) => ORDRE.indexOf(p) < rang) ?? null
}

// ───────── « On personnalise ton expérience » (Elisa, 17 déc. : « un truc qui fait 0, 1 %, 2 %, 3 %, qui tourne ») ─────────

/** Ce qui est déjà fait en arrivant, une étape par question. Celle qui crée : son nom, qui elle est, son anniversaire, son
 *  personnage, le compagnon, la maison, la relecture, l'invitation. Celui qui rejoint : le code et les mêmes questions
 *  sur lui. */
const DEJA: Record<Role, number> = { cree: 8, rejoint: 6 }
/** Les pages qu'on attend ensuite (il peut y en avoir un peu moins : voir pagesDe). */
const PREVUES: Record<Role, number> = { cree: 10, rejoint: 6 }
/** La barre de lumière pendant la création, de 0 à 1 : la même que celle des questions qui suivent, elle ne repart pas de
 *  zéro (Elisa, 17 déc. : « pas homogène »). */
export const avance = (role: Role, faites: number, siri = false) => Math.min(faites, DEJA[role]) / (DEJA[role] + PREVUES[role] + (siri ? 1 : 0))
/** Où on en est, en vrai : les étapes faites sur toutes les étapes (création comprise). `faites` : les pages passées. */
export const pourcentage = (role: Role, pages: number, faites: number) => Math.round((100 * (DEJA[role] + Math.min(faites, pages))) / (DEJA[role] + pages))

const enListe = (l: readonly string[], lien = 'et') => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ${lien} ${l[l.length - 1]}` : l[0] ?? '')

/** Ce que Nidoo a retenu, une ligne par réglage vraiment fait : une question passée n'apparaît pas. */
export function resumeInstallation(o: {
  proches: readonly string[]; attendus: readonly string[]; plannings: number
  /** null : les repas n'ont pas été réglés */
  repas: { allergies: readonly string[]; regimes: readonly string[]; evites: number } | null
  notifs: boolean; position: boolean; siri?: boolean; contact: string | null; /** dite à voix haute à sa maison */ dite?: string | null
}): string[] {
  const l = ['Ton profil et ton personnage']
  if (o.proches.length) l.push(`Ta famille\u00a0: ${o.proches.length > 3 ? `${o.proches.length + 1} personnes` : `toi, ${enListe(o.proches)}`}`)
  else l.push('Ta maison')
  if (o.attendus.length) l.push(`${enListe(o.attendus)} ${o.attendus.length > 1 ? 'arrivent' : 'arrive'} bientôt`)
  if (o.plannings) l.push(o.plannings > 1 ? `${o.plannings} emplois du temps` : 'Un emploi du temps')
  if (o.repas) {
    const { allergies, regimes, evites } = o.repas
    if (allergies.length) l.push(`Menus sans ${enListe(allergies.map((a) => a.toLowerCase()), 'ni')}`)
    if (regimes.length) l.push(`Repas\u00a0: ${enListe(regimes.map((a) => a.toLowerCase()))}`)
    // (la liste reste courte : les aliments évités se disent seulement s'il n'y a rien de plus important)
    if (evites && !allergies.length && !regimes.length) l.push(evites > 1 ? `${evites} aliments évités` : 'Un aliment évité')
    if (!allergies.length && !regimes.length && !evites) l.push('Repas\u00a0: on mange de tout')
  }
  if (o.dite) l.push(`Ta première tâche\u00a0: ${o.dite}`)
  if (o.siri) l.push('Siri remplit ta liste de courses')
  if (o.notifs) l.push('Tes rappels sont activés')
  if (o.position) l.push('Ta place sur la carte')
  if (o.contact) l.push(`En cas d’urgence\u00a0: ${o.contact}`)
  return l
}

// ───────── Gardé sur ce téléphone ─────────

const cle = (fid: string) => `nidoo.installation.${fid}`
const cleJournees = (membre: string) => `nidoo.journees.${membre}`

export const installationVide = (role: Role): Installation => ({ role, page: role === 'cree' ? 'famille' : 'moi', niveaux: {}, attendus: [], journees: [] })

/** Ce qui est gardé (null : rien à finir). Une valeur abîmée ne bloque jamais l'entrée dans la maison. */
export function lireInstallation(fid: string): Installation | null {
  try {
    const v = JSON.parse(localStorage.getItem(cle(fid)) ?? 'null') as Partial<Installation> | null
    if (!v || (v.role !== 'cree' && v.role !== 'rejoint')) return null
    const vide = installationVide(v.role)
    return {
      role: v.role,
      page: (ORDRE as readonly string[]).includes(v.page ?? '') ? v.page! : vide.page,
      niveaux: v.niveaux && typeof v.niveaux === 'object' ? v.niveaux : {},
      attendus: Array.isArray(v.attendus) ? v.attendus.filter((a) => !!a && typeof a.prenom === 'string') : [],
      journees: Array.isArray(v.journees) ? v.journees : [],
      ...(v.commence ? { commence: true } : {}),
      ...(v.dite && typeof v.dite.titre === 'string' ? { dite: { titre: v.dite.titre, jour: v.dite.jour ?? null, ...(v.dite.autre ? { autre: true } : {}) } } : {}),
      ...(v.pause ? { pause: true } : {}),
    }
  } catch {
    return null
  }
}
export function garderInstallation(fid: string, i: Installation) {
  try {
    localStorage.setItem(cle(fid), JSON.stringify(i))
  } catch {
    /* tant pis : elle vaut pour cette fois */
  }
}
/** La maison vient d'être créée (ou la demande envoyée) : les questions l'attendront à l'entrée. */
export const preparerInstallation = (fid: string, role: Role) => garderInstallation(fid, installationVide(role))
export function suspendreInstallation(fid: string) {
  const i = lireInstallation(fid)
  if (i) garderInstallation(fid, { ...i, pause: true })
}
export function reprendreInstallation(fid: string) {
  const i = lireInstallation(fid)
  if (i) garderInstallation(fid, { ...i, pause: undefined })
}
export function finirInstallation(fid: string) {
  try {
    localStorage.removeItem(cle(fid))
  } catch {
    /* elle se représentera, sans gravité */
  }
}

/** Mes journées, gardées après l'installation : la semaine type propose « Travail » ou « Cours », et les cartes « L'école »
 *  d'« À venir » comptent un adulte qui étudie. */
export function lireJournees(membre: string): Journee[] {
  try {
    const v = JSON.parse(localStorage.getItem(cleJournees(membre)) ?? '[]') as unknown
    return Array.isArray(v) ? (v as Journee[]) : []
  } catch {
    return []
  }
}
export function garderJournees(membre: string, j: readonly Journee[]) {
  try {
    if (j.length) localStorage.setItem(cleJournees(membre), JSON.stringify(j))
    else localStorage.removeItem(cleJournees(membre))
  } catch {
    /* tant pis */
  }
}
