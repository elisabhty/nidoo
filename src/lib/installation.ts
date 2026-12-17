// « On installe la maison » (Elisa, 17 déc.) : juste après la création (ou l'arrivée) dans une maison, quelques
// questions courtes qui la remplissent pour de vrai : qui vit là, ses journées, les emplois du temps, les repas, les
// notifications, la position, les contacts, les premières choses. Une question par page, chacune se passe, et on
// reprend où on en était si on a fermé l'appli. Ici : les règles seulement (src/screens/Installation.tsx les affiche).
//
// Qui remplit l'emploi du temps ? (Elisa : « normalement c'est l'enfant qui doit mettre son planning, ça dépend de
// l'âge aussi ») :
//   • bébé : personne, il n'en a pas ;
//   • maternelle, primaire : le parent, avec une journée type (pas de Pronote à cet âge) ;
//   • collège, lycée : lui-même, quand il arrive avec son téléphone ; le parent, s'il n'en a pas (Pronote, photo) ;
//   • un adulte en études ou en formation : lui-même.

export type Niveau = 'bebe' | 'maternelle' | 'primaire' | 'college' | 'lycee'
/** Ce qui remplit mes journées (plusieurs réponses possibles : on peut travailler et étudier). */
export type Journee = 'travail' | 'etudes' | 'reconversion' | 'maison' | 'retraite' | 'primaire' | 'college' | 'lycee'
export type Role = 'cree' | 'rejoint'
export type Page = 'famille' | 'moi' | 'plannings' | 'allergies' | 'gouts' | 'notifs' | 'position' | 'contacts' | 'debut'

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
/** Mes journées appellent un emploi du temps (le mien) : école, études, formation. */
export const jeSuisEnCours = (j: readonly Journee[]) => j.some((x) => x !== 'travail' && x !== 'maison' && x !== 'retraite')

/** Les pages, dans l'ordre. Elles ne se montrent que si elles ont quelque chose à demander. */
export function pagesDe(o: { role: Role; enfant: boolean; plannings: boolean; cuisineFaite: boolean; notifsFaites: boolean }): Page[] {
  const l: (Page | false)[] = [
    // celui qui rejoint ne refait pas la maison : elle est déjà remplie par celle qui l'a créée
    o.role === 'cree' && 'famille',
    'moi',
    o.plannings && 'plannings',
    o.role === 'cree' && !o.cuisineFaite && 'allergies',
    o.role === 'cree' && !o.cuisineFaite && 'gouts',
    !o.notifsFaites && 'notifs',
    'position',
    // un enfant ne tient pas les contacts d'urgence de la maison
    !o.enfant && 'contacts',
    'debut',
  ]
  return l.filter((p): p is Page => !!p)
}

/** La page d'après (ou d'avant) ; null : il n'y en a plus. La page gardée peut avoir disparu entre-temps. */
export function pageVoisine(pages: readonly Page[], page: Page, sens: 1 | -1): Page | null {
  const i = pages.indexOf(page)
  if (i >= 0) return pages[i + sens] ?? null
  const ordre: Page[] = ['famille', 'moi', 'plannings', 'allergies', 'gouts', 'notifs', 'position', 'contacts', 'debut']
  const rang = ordre.indexOf(page)
  return sens === 1 ? pages.find((p) => ordre.indexOf(p) > rang) ?? null : [...pages].reverse().find((p) => ordre.indexOf(p) < rang) ?? null
}

// ───────── Gardé sur ce téléphone ─────────

const cle = (fid: string) => `nidoo.installation.${fid}`
const cleJournees = (membre: string) => `nidoo.journees.${membre}`
const PAGES: readonly string[] = ['famille', 'moi', 'plannings', 'allergies', 'gouts', 'notifs', 'position', 'contacts', 'debut']

export const installationVide = (role: Role): Installation => ({ role, page: role === 'cree' ? 'famille' : 'moi', niveaux: {}, attendus: [], journees: [] })

/** Ce qui est gardé (null : rien à finir). Une valeur abîmée ne bloque jamais l'entrée dans la maison. */
export function lireInstallation(fid: string): Installation | null {
  try {
    const v = JSON.parse(localStorage.getItem(cle(fid)) ?? 'null') as Partial<Installation> | null
    if (!v || (v.role !== 'cree' && v.role !== 'rejoint')) return null
    const vide = installationVide(v.role)
    return {
      role: v.role,
      page: PAGES.includes(v.page ?? '') ? v.page! : vide.page,
      niveaux: v.niveaux && typeof v.niveaux === 'object' ? v.niveaux : {},
      attendus: Array.isArray(v.attendus) ? v.attendus.filter((a) => !!a && typeof a.prenom === 'string') : [],
      journees: Array.isArray(v.journees) ? v.journees : [],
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

/** Mes journées, gardées après l'installation : l'onglet « Cours » s'ouvre aussi à un adulte qui étudie. */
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
