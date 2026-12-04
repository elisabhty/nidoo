import type { EventKind, Repete } from './types'
import { plat, plusProche } from './orthographe'

/** Les catégories de l'agenda (Elisa, 29 novembre) : anniversaire, rendez-vous, repas en famille, sortie, vacances,
 *  événement, autre ; et « Activité » (30 nov. : le judo, le piano, la danse… chaque semaine), « Autre » en dernier,
 *  deux rangées de quatre. Chacune a son image, sa couleur (les points du mois et de la semaine) et ses réglages de
 *  départ : un rendez-vous ou un repas ont une heure, des vacances durent plusieurs jours, une activité revient chaque
 *  semaine. */
export type Categorie = {
  key: EventKind
  label: string
  /** sur la carte de la fiche (court, pour tenir sur une ligne) */
  court: string
  art: string
  couleur: string
  /** l'exemple du nom */
  exemple: string
  lieu: string
  notes: string
  /** toute la journée, au départ */
  journee: boolean
  /** sur plusieurs jours, au départ */
  plusieurs?: boolean
  /** les heures proposées (la première est celle de départ) */
  heures: string[]
  /** les raccourcis de date : jours de semaine (rendez-vous) ou fêtes et week-ends */
  raccourcis: 'semaine' | 'fetes' | 'weekend' | 'aucun'
  /** se répète, au départ (une activité : chaque semaine) */
  repete?: Repete
  /** plus proposée dans la fiche, mais toujours lue (les événements déjà rangés là) */
  cache?: boolean
}

export const CATEGORIES: Categorie[] = [
  { key: 'anniversaire', label: 'Anniversaire', court: 'Anniversaire', art: 'picto-gateau', couleur: '#F58B5C', exemple: 'Son prénom', lieu: 'Où se fête-t-il ?', notes: 'Ajouter un détail (idée de cadeau…)', journee: true, heures: ['12:00', '16:00', '19:30'], raccourcis: 'aucun' },
  // « Événement » redisait ce qu'on crée (Elisa, 3 déc.) ; il revient en « Fête » (Noël, réveillon, fête de l'école),
  // le genre « evenement » que la base connaît déjà
  { key: 'evenement', label: 'Fête', court: 'Fête', art: 'picto-fete', couleur: '#7050D5', exemple: 'Ex. : Noël, fête de l’école', lieu: 'Ex. : Chez Mamie', notes: 'Ajouter un détail (qui apporte quoi…)', journee: false, heures: ['19:30', '12:00', '16:00'], raccourcis: 'fetes' },
  { key: 'rdv', label: 'Rendez-vous', court: 'Rendez-vous', art: 'picto-rdv', couleur: '#3E9BE9', exemple: 'Ex. : Dentiste de Léa', lieu: 'Ex. : Cabinet du Dr Martin', notes: 'Ajouter un détail (papiers à apporter…)', journee: false, heures: ['09:00', '14:00', '17:00'], raccourcis: 'semaine' },
  // « Activité » devient « Sport » (Elisa, 3 déc. : des catégories moins proches les unes des autres)
  { key: 'activite', label: 'Sport', court: 'Sport', art: 'picto-activite', couleur: '#4C9A2A', exemple: 'Ex. : Judo de Léa, foot', lieu: 'Ex. : Gymnase Jean-Moulin', notes: 'Ajouter un détail (tenue, matériel, qui l’emmène…)', journee: false, heures: ['17:00', '14:00', '10:00'], raccourcis: 'semaine', repete: 'semaine' },
  { key: 'repas', label: 'Repas en famille', court: 'Repas', art: 'picto-repas', couleur: '#E9A100', exemple: 'Ex. : Déjeuner chez Mamie', lieu: 'Ex. : Chez Mamie, à Lyon', notes: 'Ajouter un détail (menu, qui apporte quoi…)', journee: false, heures: ['12:00', '12:30', '19:30'], raccourcis: 'fetes' },
  { key: 'sortie', label: 'Sortie', court: 'Sortie', art: 'picto-sortie', couleur: '#12A594', exemple: 'Ex. : Zoo, cinéma, parc', lieu: 'Ex. : Parc de la Tête d’Or', notes: 'Ajouter un détail (billets, goûter…)', journee: true, heures: ['10:00', '14:00', '16:00'], raccourcis: 'weekend' },
  { key: 'vacances', label: 'Vacances', court: 'Vacances', art: 'picto-vacances', couleur: '#D6409F', exemple: 'Ex. : Vacances à la mer', lieu: 'Ex. : Biarritz', notes: 'Ajouter un détail (train, location…)', journee: true, plusieurs: true, heures: ['08:00', '10:00', '14:00'], raccourcis: 'weekend' },
  { key: 'ecole', label: 'École', court: 'École', art: 'picto-ecole', couleur: '#E5484D', exemple: 'Ex. : Réunion parents-profs', lieu: 'Ex. : École Jean-Jaurès', notes: 'Ajouter un détail (à apporter, qui y va…)', journee: false, heures: ['08:30', '16:30', '18:00'], raccourcis: 'semaine' },
  { key: 'autre', label: 'Autre', court: 'Autre', art: 'picto-autre', couleur: '#8E8AA6', exemple: 'Ex. : Réunion de parents', lieu: 'Où ?', notes: 'Ajouter un détail', journee: true, heures: ['09:00', '14:00', '18:00'], raccourcis: 'weekend' },
]

/** Les neuf catégories proposées dans la fiche « Nouvel événement ». */
export const CATEGORIES_PROPOSEES = CATEGORIES.filter((c) => !c.cache)

/** La catégorie d'un événement (un genre inconnu, venu d'une version plus récente : « Événement »). */
export const categorieDe = (k: string | null | undefined): Categorie => CATEGORIES.find((c) => c.key === k) ?? CATEGORIES.find((c) => c.key === 'evenement')!

/** Les genres que la base acceptait avant les catégories : une nouvelle catégorie s'y range en « événement »
 *  (le temps que la base les accepte toutes). */
export const ANCIENS_GENRES: readonly string[] = ['anniversaire', 'rdv', 'evenement']
export const ancienGenre = (k: string): EventKind => (ANCIENS_GENRES.includes(k) ? (k as EventKind) : 'evenement')

/** L'icône devinée d'après le nom (Elisa, 3 déc. : « suggérer automatiquement une icône selon le titre : Noël,
 *  anniversaire, dentiste, vacances ») : la catégorie, tant qu'on n'en a pas choisi une soi-même. Jamais
 *  « Anniversaire » : sa fiche attend le prénom de quelqu'un ; « Anniversaire de Léa » devient une fête. */
const MOTS: [EventKind, string[]][] = [
  ['ecole', ['reunion parents', 'parents-profs', 'parents profs', 'sortie scolaire', 'rentree', 'conseil de classe', 'cantine']],
  ['evenement', ['fete', 'noel', 'reveillon', 'nouvel an', 'mariage', 'bapteme', 'anniv', 'halloween', 'paques', 'communion', 'soiree', 'carnaval', 'kermesse']],
  ['rdv', ['dentiste', 'medecin', 'docteur', 'pediatre', 'orthodont', 'kine', 'ophtalmo', 'vaccin', 'rdv', 'rendez-vous', 'rendez vous', 'coiffeur', 'veto', 'veterinaire', 'notaire', 'banque', 'osteo', 'dermato', 'gyneco', 'radio', 'prise de sang', 'analyse']],
  ['vacances', ['vacances', 'voyage', 'sejour', 'camping', 'colo', 'week-end a', 'weekend a']],
  // « Piscine de Noé » : la séance de la semaine, avec son heure (les testeurs, 4 déc.) ; plus une sortie à la journée
  ['activite', ['foot', 'judo', 'danse', 'tennis', 'basket', 'rugby', 'gym', 'natation', 'equitation', 'karate', 'escalade', 'yoga', 'sport', 'entrainement', 'match', 'piano', 'guitare', 'musique', 'velo', 'course a pied', 'hand', 'volley', 'boxe', 'ski', 'piscine']],
  ['repas', ['diner', 'dejeuner', 'repas', 'brunch', 'gouter', 'barbecue', 'apero', 'resto', 'restaurant', 'pique-nique', 'raclette', 'petit-dejeuner']],
  ['sortie', ['cinema', 'cine', 'zoo', 'parc', 'musee', 'spectacle', 'concert', 'theatre', 'cirque', 'balade', 'promenade', 'plage', 'expo', 'aquarium', 'bowling', 'patinoire']],
  ['ecole', ['ecole', 'college', 'lycee', 'creche', 'maternelle', 'classe']],
]
const sansAccent = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export function suggererCategorie(titre: string): EventKind | null {
  const t = ` ${sansAccent(titre).replace(/[’']/g, ' ')} `
  if (t.trim().length < 3) return null
  for (const [k, mots] of MOTS) {
    if (mots.some((m) => t.includes(` ${m}`))) return k
  }
  // une faute de frappe (Elisa, 3 déc. : « il faut que l'app soit intelligente ») : « dentite », « piscinne »,
  // « aniversaire » se reconnaissent aussi, mot par mot, si un seul mot connu leur ressemble
  const mots = plat(titre).split(' ').filter((m) => m.length >= 5)
  for (const mot of mots) {
    const trouve = plusProche(mot, MOTS.flatMap(([k, l]) => l.filter((m) => !m.includes(' ') && !m.includes('-')).map((m) => [k, m] as const)), ([, m]) => m, (a, b) => a[0] === b[0])
    if (trouve) return trouve[0]
  }
  return null
}
