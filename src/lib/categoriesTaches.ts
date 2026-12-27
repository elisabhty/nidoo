// Les catégories des tâches (Elisa, 21 déc. : « pour les tâches c'est possible de mettre des catégories ? Tâches
// ménagères etc. » ; « oui celles-là + crée les miennes avec filtre »). Huit catégories proposées, que l'appli devine
// d'après le nom de la tâche ; la maison en crée d'autres (table categories_taches, migration
// 20261221001000_categories_taches.sql). Une tâche garde la clé de la sienne : « menage », ou « perso:<id> ».
import { enMotsFrancais } from './categoriesLangue'

export type CategoriePerso = { id: string; family_id: string; nom: string; emoji: string; created_by: string | null; created_at: string }
export type CategorieTache = { cle: string; nom: string; emoji: string; perso: boolean }

export const CATEGORIES_TACHES: readonly CategorieTache[] = [
  // (Elisa, 25 déc. : « catégorie, ajoute quotidien » ; « Appeler mamie lundi » en est une)
  { cle: 'quotidien', nom: 'Quotidien', emoji: '☀️', perso: false },
  { cle: 'menage', nom: 'Ménage', emoji: '🧹', perso: false },
  { cle: 'cuisine', nom: 'Cuisine', emoji: '🍳', perso: false },
  { cle: 'enfants', nom: 'Enfants', emoji: '🧒', perso: false },
  { cle: 'admin', nom: 'Administratif', emoji: '📄', perso: false },
  { cle: 'achats', nom: 'Achats', emoji: '🛍️', perso: false },
  { cle: 'bricolage', nom: 'Bricolage', emoji: '🔧', perso: false },
  { cle: 'animaux', nom: 'Animaux', emoji: '🐾', perso: false },
]

/** Les images qu'on peut donner à une catégorie à soi. */
export const EMOJIS_CATEGORIE = ['🏷️', '🧺', '🚗', '💊', '🎒', '📚', '💼', '🏋️', '🎁', '🌱', '🧾', '🧸', '🍼', '💻', '🎉', '✈️', '🏡', '🛒', '💡', '🎨', '⚽', '🎵', '🐶', '❤️']

/** Au plus, pour une maison : la barre des filtres reste lisible. */
export const MAX_CATEGORIES_PERSO = 20

export const clePerso = (id: string) => `perso:${id}`

/** Les proposées, puis celles de la maison (dans l'ordre où elles ont été créées). */
export function toutesCategories(perso: readonly CategoriePerso[]): CategorieTache[] {
  const miennes = [...perso].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((c) => ({ cle: clePerso(c.id), nom: c.nom.trim(), emoji: c.emoji || '🏷️', perso: true }))
  return [...CATEGORIES_TACHES, ...miennes]
}

/** La catégorie d'une tâche ; une catégorie retirée depuis (ou inconnue) : aucune. */
export function categorieDe(cle: string | null | undefined, toutes: readonly CategorieTache[]): CategorieTache | null {
  return cle ? toutes.find((c) => c.cle === cle) ?? null : null
}

const plat = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ')

// dans cet ordre : « Acheter des croquettes » est pour les animaux, « Ranger la cuisine » du ménage, « Acheter le
// gâteau » un achat
const MOTS: [string, string[]][] = [
  ['animaux', ['chien', 'chiens', 'chat', 'chats', 'chaton', 'chiot', 'croquettes', 'patee', 'litiere', 'veto', 'veterinaire', 'aquarium', 'poisson rouge', 'lapin', 'hamster', 'cochon d inde', 'vermifuge', 'toilettage', 'promener le chien', 'sortir le chien']],
  ['enfants', ['ecole', 'devoirs', 'creche', 'nounou', 'cartable', 'cantine', 'sortie scolaire', 'babysitter', 'baby sitter', 'baby sitting', 'doudou', 'couches', 'biberon', 'pediatre', 'reunion parents', 'colo', 'centre aere', 'bain des enfants', 'gouter des enfants', 'lire une histoire', 'carnet de liaison', 'fournitures scolaires', 'signer le carnet', 'reviser le controle', 'reviser la lecon', 'lecon', 'lecons', 'maths', 'dictee', 'poesie', 'expose', 'donner le bain', 'coucher les enfants', 'garder les enfants', 'baby sit']],
  ['bricolage', ['reparer', 'bricoler', 'bricolage', 'visser', 'percer', 'monter le meuble', 'monter l etagere', 'peindre', 'peinture', 'ampoule', 'fuite', 'plombier', 'electricien', 'serrure', 'joint', 'etagere', 'tringle', 'cheville', 'perceuse', 'tondre', 'pelouse', 'haie', 'pneu', 'pneus', 'vidange', 'garage', 'garagiste', 'reviser la voiture', 'revision de la voiture', 'controle technique', 'deboucher', 'bricole', 'desherber', 'jardiner']],
  ['admin', ['impots', 'impot', 'payer', 'facture', 'factures', 'papiers', 'dossier', 'formulaire', 'caf', 'assurance', 'banque', 'mutuelle', 'secu', 'securite sociale', 'carte vitale', 'passeport', 'carte d identite', 'contrat', 'declaration', 'virement', 'rembourser', 'remboursement', 'resilier', 'abonnement', 'courrier', 'quittance', 'loyer', 'amende', 'permis', 'attestation', 'inscription', 'inscrire', 'imprimer', 'la poste', 'poster', 'recommande', 'timbres', 'releve', 'mairie', 'prefecture', 'prendre rendez vous', 'prendre rdv']],
  ['menage', ['menage', 'aspirateur', 'aspirer', 'poussiere', 'serpillere', 'serpilliere', 'laver', 'lavage', 'lessive', 'linge', 'repasser', 'repassage', 'vaisselle', 'lave vaisselle', 'nettoyer', 'nettoyage', 'ranger', 'rangement', 'poubelle', 'poubelles', 'draps', 'salle de bain', 'toilettes', 'wc', 'vitres', 'balai', 'balayer', 'plier', 'etendre', 'desinfecter', 'detartrer', 'frotter', 'mettre la table', 'debarrasser', 'faire le lit', 'faire les lits', 'arroser les plantes', 'arroser les fleurs', 'trier']],
  ['cuisine', ['cuisiner', 'cuisine', 'recette', 'preparer le repas', 'preparer le diner', 'repas', 'diner', 'dejeuner', 'petit dejeuner', 'gouter', 'cuire', 'four', 'mariner', 'batch', 'batch cooking', 'menu', 'menus', 'eplucher', 'pates', 'soupe', 'gateau maison', 'faire un gateau', 'patisserie', 'congeler', 'decongeler']],
  ['achats', ['acheter', 'achat', 'commander', 'courses', 'amazon', 'cadeau', 'cadeaux', 'magasin', 'supermarche', 'pharmacie', 'colis', 'livraison', 'retourner le colis', 'recuperer le colis', 'drive']],
]

// la vie de tous les jours, à soi : en dernier, quand rien de plus précis ne parle (« Appeler la banque » reste administratif)
const QUOTIDIEN = ['appeler', 'rappeler', 'telephoner', 'telephone', 'ecrire a', 'envoyer un message', 'envoyer un sms', 'envoyer un mail', 'repondre', 'message', 'sms', 'mail', 'mails', 'prendre des nouvelles', 'souhaiter', 'remercier', 'rendre visite', 'passer voir', 'aller voir', 'rejoindre', 'retrouver',
  'rdv', 'rendez vous', 'medecin', 'docteur', 'dentiste', 'orthodontiste', 'ostheo', 'osteo', 'kine', 'opticien', 'ophtalmo', 'dermato', 'gyneco', 'prise de sang', 'vaccin', 'medicament', 'medicaments', 'ordonnance',
  'coiffeur', 'coiffeuse', 'manucure', 'esthetique', 'pressing', 'cordonnier', 'sport', 'gym', 'yoga', 'courir', 'marcher', 'piscine', 'lire', 'mediter', 'me reposer', 'dormir', 'reserver', 'recharger le telephone', 'faire le plein', 'bibliotheque', 'valise', 'faire mon sac', 'preparer mon sac']

const enMots = (t: string) => ` ${plat(t).replace(/[^a-z0-9]+/g, ' ').trim()} `

/** « Bébé Lou » s'appelle aussi « Lou ». */
const appelsDe = (nom: string) => { const n = enMots(nom).trim(); return [n, ...n.split(' ').slice(1)].filter((x) => x.length >= 3) }

/** La catégorie que dit le nom d'une tâche (« Passer l'aspirateur » : Ménage), sinon null. Une catégorie de la maison
 *  dont le nom est dans la tâche (« Jardin » pour « Arroser le jardin ») passe avant les proposées. `enfants` : les
 *  prénoms des petits de la maison ; quand rien d'autre ne parle, « Emmener Noé au judo » est pour les enfants. */
export function devinerCategorie(titre: string, perso: readonly CategoriePerso[] = [], enfants: readonly string[] = []): string | null {
  const t = enMots(titre)
  if (t.trim().length < 3) return null
  for (const c of perso) {
    const n = enMots(c.nom).trim()
    if (n.length >= 3 && t.includes(` ${n} `)) return clePerso(c.id)
  }
  const f = enMots(enMotsFrancais(titre))
  for (const [cle, mots] of MOTS) if (mots.some((m) => f.includes(` ${m} `))) return cle
  if (enfants.some((e) => appelsDe(e).some((n) => t.includes(` ${n} `)))) return 'enfants'
  return QUOTIDIEN.some((m) => f.includes(` ${m} `)) ? 'quotidien' : null
}

/** Pour la barre des filtres : les catégories qui ont des tâches (dans l'ordre des catégories), et combien chacune. */
export function categoriesUtilisees(cles: readonly (string | null | undefined)[], toutes: readonly CategorieTache[]): { c: CategorieTache; n: number }[] {
  const compte = new Map<string, number>()
  for (const k of cles) if (k) compte.set(k, (compte.get(k) ?? 0) + 1)
  return toutes.filter((c) => compte.has(c.cle)).map((c) => ({ c, n: compte.get(c.cle)! }))
}

/** Un nom de catégorie propre : 24 caractères au plus, une majuscule au début. */
export function nomCategorie(brut: string): string {
  const t = brut.replace(/\s+/g, ' ').trim().slice(0, 24).trim()
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''
}

/** La couleur d'une catégorie (Elisa, 21 déc. : « améliorer l'UI/UX de la catégorie ») : un fond pâle et un texte
 *  foncé de la même teinte (contraste 4,5:1 au moins), pour la reconnaître d'un coup d'œil dans la liste. Les
 *  proposées ont la leur ; les nôtres en prennent une parmi six, toujours la même pour une catégorie. */
export type Teinte = { fond: string; texte: string }
const TEINTES_PROPOSEES: Record<string, Teinte> = {
  quotidien: { fond: '#DDF0F5', texte: '#155E72' },
  menage: { fond: '#E4EEFA', texte: '#1F5596' },
  cuisine: { fond: '#FCEBDB', texte: '#8F4C10' },
  enfants: { fond: '#FBE6EF', texte: '#93305F' },
  admin: { fond: '#ECEAF7', texte: '#4A3F9C' },
  achats: { fond: '#E2F2E7', texte: '#20633B' },
  bricolage: { fond: '#EFE9E0', texte: '#654829' },
  animaux: { fond: '#FCF0D2', texte: '#7A5100' },
}
const TEINTES_PERSO: Teinte[] = [
  { fond: '#DFF1EF', texte: '#16605E' },
  { fond: '#EFE6F8', texte: '#633894' },
  { fond: '#FBE6E2', texte: '#973B31' },
  { fond: '#E1ECF7', texte: '#25577F' },
  { fond: '#E0F1E7', texte: '#286645' },
  { fond: '#F4ECD9', texte: '#6F5118' },
]
export function teinteCategorie(cle: string): Teinte {
  const t = TEINTES_PROPOSEES[cle]
  if (t) return t
  let h = 0
  for (const ch of cle) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return TEINTES_PERSO[h % TEINTES_PERSO.length]
}
