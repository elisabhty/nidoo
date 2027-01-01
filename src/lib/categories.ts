import { enMotsFrancais } from './categoriesLangue'
import type { EventKind, Repete } from './types'
import { plat, plusProche } from './orthographe'
import { VRAIS_MOTS } from './vraisMots'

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
  { key: 'anniversaire', label: 'Anniversaire', court: 'Anniversaire', art: 'mochi/anniversaire', couleur: '#F58B5C', exemple: 'Son prénom', lieu: 'Où se fête-t-il ?', notes: 'Ajouter un détail (idée de cadeau…)', journee: true, heures: ['12:00', '16:00', '19:30'], raccourcis: 'aucun' },
  // « Événement » redisait ce qu'on crée (Elisa, 3 déc.) ; il revient en « Fête » (Noël, réveillon, fête de l'école),
  // le genre « evenement » que la base connaît déjà
  { key: 'evenement', label: 'Fête', court: 'Fête', art: 'mochi/fetes', couleur: '#7050D5', exemple: 'Ex. : Noël, fête de l’école', lieu: 'Ex. : Chez Mamie', notes: 'Ajouter un détail (qui apporte quoi…)', journee: false, heures: ['19:30', '12:00', '16:00'], raccourcis: 'fetes' },
  { key: 'rdv', label: 'Rendez-vous', court: 'Rendez-vous', art: 'mochi/rdv', couleur: '#3E9BE9', exemple: 'Ex. : Dentiste de Léa', lieu: 'Ex. : Cabinet du Dr Martin', notes: 'Ajouter un détail (papiers à apporter…)', journee: false, heures: ['09:00', '14:00', '17:00'], raccourcis: 'semaine' },
  // « Activité » devient « Sport » (Elisa, 3 déc. : des catégories moins proches les unes des autres)
  { key: 'activite', label: 'Sport', court: 'Sport', art: 'mochi/sport', couleur: '#4C9A2A', exemple: 'Ex. : Judo de Léa, foot', lieu: 'Ex. : Gymnase Jean-Moulin', notes: 'Ajouter un détail (tenue, matériel, qui l’emmène…)', journee: false, heures: ['17:00', '14:00', '10:00'], raccourcis: 'semaine', repete: 'semaine' },
  { key: 'repas', label: 'Repas en famille', court: 'Repas', art: 'mochi/repas', couleur: '#E9A100', exemple: 'Ex. : Déjeuner chez Mamie', lieu: 'Ex. : Chez Mamie, à Lyon', notes: 'Ajouter un détail (menu, qui apporte quoi…)', journee: false, heures: ['12:00', '12:30', '19:30'], raccourcis: 'fetes' },
  { key: 'sortie', label: 'Sortie', court: 'Sortie', art: 'mochi/sorties', couleur: '#12A594', exemple: 'Ex. : Zoo, cinéma, parc', lieu: 'Ex. : Parc de la Tête d’Or', notes: 'Ajouter un détail (billets, goûter…)', journee: true, heures: ['10:00', '14:00', '16:00'], raccourcis: 'weekend' },
  { key: 'vacances', label: 'Vacances', court: 'Vacances', art: 'mochi/vacances', couleur: '#D6409F', exemple: 'Ex. : Vacances à la mer', lieu: 'Ex. : Biarritz', notes: 'Ajouter un détail (train, location…)', journee: true, plusieurs: true, heures: ['08:00', '10:00', '14:00'], raccourcis: 'weekend' },
  { key: 'ecole', label: 'École', court: 'École', art: 'mochi/ecole', couleur: '#E5484D', exemple: 'Ex. : Réunion parents-profs', lieu: 'Ex. : École Jean-Jaurès', notes: 'Ajouter un détail (à apporter, qui y va…)', journee: false, heures: ['08:30', '16:30', '18:00'], raccourcis: 'semaine' },
  { key: 'autre', label: 'Autre', court: 'Autre', art: 'mochi/autres', couleur: '#8E8AA6', exemple: 'Ex. : Réunion de parents', lieu: 'Où ?', notes: 'Ajouter un détail', journee: true, heures: ['09:00', '14:00', '18:00'], raccourcis: 'weekend' },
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
// Des mots entiers (au pluriel aussi) : « parc » n'est pas dans « parcours », ni « colo » dans « colonel » (l'épreuve du
// 22 déc.). Une étoile : le début d'un mot (« ortho » n'est pas assez, « orthodont* » dit orthodontiste, orthodontie).
const MOTS: [EventKind, string[]][] = [
  ['ecole', ['reunion parents', 'parents profs', 'sortie scolaire', 'classe verte', 'classe de neige', 'rentree', 'conseil de classe', 'cantine', 'portes ouvertes', 'brevet', 'bac blanc', 'examen blanc', 'partiels', 'controle de math', 'controle de francais', 'controle d anglais', 'controle d histoire']],
  // les fêtes de toutes les familles : l'Aïd, Hanouka, Diwali… (les 20 familles, 22 déc.)
  ['evenement', ['fete', 'aid', 'aid el fitr', 'aid el kebir', 'aid el adha', 'ramadan', 'iftar', 'mawlid', 'hanouka', 'hanoucca', 'hanoukka', 'pessah', 'roch hachana', 'kippour', 'pourim', 'bar mitsva', 'bat mitsva', 'bar mitzvah', 'bat mitzvah', 'diwali', 'epiphanie', 'chandeleur', 'saint valentin', 'saint nicolas', 'cousinade', 'baby shower', 'noel', 'reveillon', 'nouvel an', 'mariage', 'bapteme', 'anniv*', 'halloween', 'paques', 'chasse aux oeufs', 'communion', 'soiree', 'carnaval', 'kermesse', 'cremaillere', 'enterrement de vie', 'feu d artifice']],
  // un spectacle de danse, un concert de piano : on y va, on n'y fait pas du sport
  ['sortie', ['spectacle', 'gala', 'concert', 'festival', 'exposition', 'expo']],
  ['rdv', ['dentiste', 'dentaire', 'detartrage', 'medecin', 'docteur', 'dr', 'generaliste', 'pediatre', 'orthodont*', 'orthophon*', 'orthopt*', 'kine', 'kinesi*', 'ophtalmo*', 'opticien', 'vaccin', 'vaccination', 'vacciner', 'rdv', 'rendez vous', 'coiffeur', 'coiffeuse', 'coiffure', 'pedicure', 'veto', 'veterinaire', 'notaire', 'banque', 'banquier', 'osteo*', 'dermato*', 'gyneco*', 'cardio*', 'neuro*', 'pneumo*', 'rhumato*', 'pmi', 'educateur', 'educatrice', 'assistante sociale', 'assistant social', 'assistante maternelle', 'conduite', 'examen', 'permis', 'visite de l appartement', 'visite d appartement', 'visite de la maison', 'etat des lieux', 'syndic', 'proprietaire', 'agence immobiliere', 'prefecture', 'mairie', 'passeport', 'allergo*', 'podologue', 'psy', 'psycho*', 'orl', 'radio', 'irm', 'scanner', 'echo', 'echographie', 'prise de sang', 'analyse', 'labo', 'laboratoire', 'hopital', 'clinique', 'maternite', 'sage femme', 'infirmier', 'infirmiere', 'nutritionniste', 'dieteticien*', 'visite medicale', 'plombier', 'electricien', 'chauffagiste', 'serrurier', 'ramoneur', 'ramonage', 'technicien', 'technicienne', 'mecanicien', 'garagiste', 'garage', 'controle technique', 'livraison', 'livreur', 'avocat', 'comptable', 'assureur', 'prefecture', 'mairie', 'passeport', 'entretien', 'estheticienne', 'manucure', 'etat des lieux']],
  ['vacances', ['vacances', 'voyage', 'sejour', 'avion', 'aeroport', 'vol pour', 'vol vers', 'vol retour', 'vol aller', 'train pour', 'train vers', 'tgv', 'camping', 'colo', 'week end a', 'weekend a', 'week end chez', 'weekend chez', 'week end en', 'weekend en']],
  // « Piscine de Noé » : la séance de la semaine, avec son heure (les testeurs, 4 déc.) ; plus une sortie à la journée
  ['activite', ['foot', 'football', 'judo', 'danse', 'tennis', 'basket', 'rugby', 'gym', 'gymnastique', 'natation', 'bebe nageur', 'bebes nageurs', 'equitation', 'poney', 'karate', 'taekwondo', 'escrime', 'escalade', 'athletisme', 'patinage', 'yoga', 'pilates', 'zumba', 'fitness', 'muscu', 'musculation', 'padel', 'badminton', 'ping pong', 'sport', 'entrainement', 'match', 'tournoi', 'competition', 'piano', 'guitare', 'violon', 'batterie', 'solfege', 'chorale', 'musique', 'eveil musical', 'cours de', 'cours d', 'velo', 'course a pied', 'footing', 'running', 'marathon', 'hand', 'handball', 'volley', 'boxe', 'ski', 'surf', 'piscine', 'scout']],
  ['repas', ['diner', 'dejeuner', 'dejeune', 'repas', 'brunch', 'gouter', 'barbecue', 'bbq', 'apero', 'aperitif', 'resto', 'restaurant', 'pique nique', 'raclette', 'fondue', 'crepe', 'galette', 'petit dej']],
  ['sortie', ['cinema', 'cine', 'zoo', 'parc', 'musee', 'theatre', 'cirque', 'balade', 'ballade', 'promenade', 'randonnee', 'rando', 'plage', 'aquarium', 'bowling', 'patinoire', 'karting', 'laser game', 'escape game', 'accrobranche', 'disneyland', 'disney', 'brocante', 'vide grenier', 'vernissage', 'fete foraine', 'bibliotheque', 'mediatheque', 'ludotheque']],
  ['ecole', ['ecole', 'college', 'lycee', 'creche', 'maternelle', 'classe']],
]
const RE_MOTS = MOTS.map(([k, mots]) => [k, new RegExp(` (?:${mots.map((m) => (m.endsWith('*') ? `${m.slice(0, -1)}[a-z]*` : `${m}[sx]?`)).join('|')}) `)] as const)
// (« analyse » et « anniversaire » se devinent aussi mal tapés : les mots entiers, et les débuts de mots en toutes lettres)
const MOTS_FAUTES = [...MOTS.flatMap(([k, l]) => l.filter((m) => !m.includes(' ') && !m.endsWith('*')).map((m) => [k, m] as const)),
  ...(['anniversaire'] as const).map((m) => ['evenement', m] as const), ...(['orthodontiste', 'orthophoniste', 'ophtalmologue', 'osteopathe', 'dermatologue', 'psychologue'] as const).map((m) => ['rdv', m] as const)]

/** « Cousine arrive » n'est pas une cousinade mal tapée, ni Anouka une Hanouka. */
const PAS_DES_FAUTES = new Set(['cousine', 'cousines', 'partie', 'parties', 'partir', 'anouka', 'hanouna', 'neurone', 'conduire'])

export function suggererCategorie(ecrit: string): EventKind | null {
  const titre = enMotsFrancais(ecrit)
  const t = ` ${plat(titre)} `
  if (t.trim().length < 3) return null
  // « Ski du 6 au 13 février » : un séjour, pas la séance de la semaine
  if (/ (?:ski|surf|neige|montagne|mer|campagne) /.test(t) && / du .*\d.* au /.test(t)) return 'vacances'
  for (const [k, re] of RE_MOTS) if (re.test(t)) return k
  // une faute de frappe (Elisa, 3 déc. : « il faut que l'app soit intelligente ») : « dentite », « piscinne »,
  // « aniversaire » se reconnaissent aussi, mot par mot, si un seul mot connu leur ressemble ; mais un vrai mot n'est pas
  // une faute (« malade » n'est pas « balade », « reste » n'est pas « resto »)
  for (const mot of plat(titre).split(' ')) {
    if (mot.length < 5 || VRAIS_MOTS.has(mot) || PAS_DES_FAUTES.has(mot)) continue
    const trouve = plusProche(mot, MOTS_FAUTES, ([, m]) => m, (a, b) => a[0] === b[0])
    if (trouve) return trouve[0]
  }
  return null
}
