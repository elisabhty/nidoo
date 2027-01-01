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
  // (Elisa, 2 janv. : « il en faudrait beaucoup plus, pareil ailleurs ») ; une maison qui avait créé la sienne garde la sienne
  { cle: 'jardin', nom: 'Jardin', emoji: '🌱', perso: false },
  { cle: 'voiture', nom: 'Voiture', emoji: '🚗', perso: false },
  { cle: 'sante', nom: 'Santé', emoji: '💊', perso: false },
  { cle: 'beaute', nom: 'Beauté', emoji: '💅', perso: false },
  { cle: 'sport', nom: 'Sport', emoji: '🏋️', perso: false },
  { cle: 'vacances', nom: 'Vacances', emoji: '✈️', perso: false },
  { cle: 'fetes', nom: 'Fêtes', emoji: '🎉', perso: false },
  { cle: 'travail', nom: 'Travail', emoji: '💼', perso: false },
]

/** Le Mochi de chaque image (public/art/mochi) : la base garde l'émoji, l'appli montre Mochi. Une image qu'on ne connaît pas : l'émoji. */
const MOCHIS: Record<string, [string, string]> = {
  '🏷️': ['autres', 'Un peu de tout'], '🧹': ['menage', 'Ménage'], '🧺': ['menage', 'Ménage'], '🍳': ['cuisine', 'Cuisine'], '🧒': ['enfants', 'Enfants'], '🧸': ['enfants', 'Enfants'], '📄': ['papiers', 'Papiers'], '🛍️': ['shopping', 'Shopping'], '🔧': ['travaux', 'Travaux'], '🐾': ['animaux', 'Animaux'], '🐶': ['animaux', 'Animaux'], '☀️': ['quotidien', 'Quotidien'],
  '🚗': ['voiture', 'Voiture'], '💊': ['sante', 'Santé'], '🎒': ['ecole', 'École'], '📚': ['livres', 'Livres'], '💼': ['travail', 'Travail'], '🏋️': ['sport', 'Sport'], '⚽': ['sport', 'Sport'], '🎁': ['cadeaux', 'Cadeaux'], '🌱': ['jardin', 'Jardin'], '🧾': ['impots', 'Impôts'], '🍼': ['bebe', 'Bébé'], '💻': ['hightech', 'High-tech'], '🎉': ['fetes', 'Fêtes'], '✈️': ['vacances', 'Vacances'],
  '🏡': ['logement', 'Logement'], '🛒': ['courses', 'Courses'], '💡': ['energie', 'Énergie'], '🎨': ['art', 'Art'], '🎵': ['musique', 'Musique'], '❤️': ['dons', 'Solidarité'],
  '💅': ['beaute', 'Beauté'], '🍝': ['resto', 'Restos'], '🍗': ['repas', 'Repas en famille'], '🍿': ['sorties', 'Sorties'], '🎮': ['loisirs', 'Loisirs'], '⏰': ['rdv', 'Rendez-vous'], '🎂': ['anniversaire', 'Anniversaire'], '🎄': ['noel', 'Noël'], '💍': ['mariage', 'Mariage'], '👑': ['bijoux', 'Bijoux'], '📷': ['photo', 'Photo'], '🧳': ['valise', 'Valise'], '🏖️': ['plage', 'Plage'], '⛷️': ['neige', 'Montagne'],
  '🚲': ['velo', 'Vélo'], '🚇': ['transports', 'Transports'], '⛽': ['carburant', 'Carburant'], '📦': ['demenagement', 'Déménagement'], '🛋️': ['deco', 'Déco'], '📱': ['telephone', 'Téléphone'], '📺': ['abonnements', 'Abonnements'], '☂️': ['assurances', 'Assurances'], '💳': ['banque', 'Banque'], '🐷': ['epargne', 'Épargne'], '✅': ['liste', 'Liste'], '🏆': ['champion', 'Champion'],
}
export const mochiDe = (emoji: string): string | null => MOCHIS[emoji]?.[0] ?? null
export const nomDuMochi = (emoji: string) => MOCHIS[emoji]?.[1] ?? emoji
/** Les images qu'on peut donner à une catégorie à soi : chaque Mochi une fois. */
export const EMOJIS_CATEGORIE = Object.keys(MOCHIS).filter((e, i, l) => l.findIndex((x) => MOCHIS[x][0] === MOCHIS[e][0]) === i)

/** Au plus, pour une maison : la barre des filtres reste lisible. */
export const MAX_CATEGORIES_PERSO = 20

export const clePerso = (id: string) => `perso:${id}`

/** Les proposées, puis celles de la maison (dans l'ordre où elles ont été créées). */
export function toutesCategories(perso: readonly CategoriePerso[]): CategorieTache[] {
  const miennes = [...perso].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((c) => ({ cle: clePerso(c.id), nom: c.nom.trim(), emoji: c.emoji || '🏷️', perso: true }))
  // (les huit de janvier laissent la place à celle que la maison avait déjà créée : pas deux « Jardin »)
  const noms = new Set(miennes.map((c) => plat(c.nom)))
  return [...CATEGORIES_TACHES.filter((c, i) => i < 8 || !noms.has(plat(c.nom))), ...miennes]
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
  ['voiture', ['voiture', 'pneu', 'pneus', 'vidange', 'garage', 'garagiste', 'controle technique', 'faire le plein', 'essence', 'laver la voiture']],
  ['jardin', ['jardin', 'jardiner', 'tondre', 'pelouse', 'haie', 'desherber', 'potager', 'arroser les plantes', 'arroser les fleurs', 'planter', 'rempoter', 'tailler les rosiers']],
  ['bricolage', ['reparer', 'bricoler', 'bricolage', 'visser', 'percer', 'monter le meuble', 'monter l etagere', 'peindre', 'peinture', 'ampoule', 'fuite', 'plombier', 'electricien', 'serrure', 'joint', 'etagere', 'tringle', 'cheville', 'perceuse', 'deboucher', 'bricole']],
  ['sante', ['medecin', 'docteur', 'dentiste', 'orthodontiste', 'ostheo', 'osteo', 'kine', 'opticien', 'ophtalmo', 'dermato', 'gyneco', 'prise de sang', 'vaccin', 'medicament', 'medicaments', 'ordonnance', 'pharmacie', 'vitamines', 'hopital']],
  ['beaute', ['coiffeur', 'coiffeuse', 'manucure', 'esthetique', 'estheticienne', 'epilation', 'ongles']],
  ['admin', ['impots', 'impot', 'payer', 'facture', 'factures', 'papiers', 'dossier', 'formulaire', 'caf', 'assurance', 'banque', 'mutuelle', 'secu', 'securite sociale', 'carte vitale', 'passeport', 'carte d identite', 'contrat', 'declaration', 'virement', 'rembourser', 'remboursement', 'resilier', 'abonnement', 'courrier', 'quittance', 'loyer', 'amende', 'permis', 'attestation', 'inscription', 'inscrire', 'imprimer', 'la poste', 'poster', 'recommande', 'timbres', 'releve', 'mairie', 'prefecture', 'prendre rendez vous', 'prendre rdv']],
  ['menage', ['menage', 'aspirateur', 'aspirer', 'poussiere', 'serpillere', 'serpilliere', 'laver', 'lavage', 'lessive', 'linge', 'repasser', 'repassage', 'vaisselle', 'lave vaisselle', 'nettoyer', 'nettoyage', 'ranger', 'rangement', 'poubelle', 'poubelles', 'draps', 'salle de bain', 'toilettes', 'wc', 'vitres', 'balai', 'balayer', 'plier', 'etendre', 'desinfecter', 'detartrer', 'frotter', 'mettre la table', 'debarrasser', 'faire le lit', 'faire les lits', 'trier']],
  ['cuisine', ['cuisiner', 'cuisine', 'recette', 'preparer le repas', 'preparer le diner', 'repas', 'diner', 'dejeuner', 'petit dejeuner', 'gouter', 'cuire', 'four', 'mariner', 'batch', 'batch cooking', 'menu', 'menus', 'eplucher', 'pates', 'soupe', 'gateau maison', 'faire un gateau', 'patisserie', 'congeler', 'decongeler']],
  ['achats', ['acheter', 'achat', 'commander', 'courses', 'amazon', 'cadeau', 'cadeaux', 'magasin', 'supermarche', 'colis', 'livraison', 'retourner le colis', 'recuperer le colis', 'drive']],
  ['vacances', ['vacances', 'valise', 'valises', 'voyage', 'hotel', 'billets de train', 'billets d avion', 'faire mon sac', 'preparer mon sac']],
  ['fetes', ['anniversaire', 'fete', 'invitations', 'invites', 'gonfler les ballons', 'sapin', 'noel']],
  ['sport', ['sport', 'gym', 'yoga', 'courir', 'marcher', 'piscine', 'footing', 'musculation']],
  ['travail', ['bureau', 'collegue', 'collegues', 'boulot', 'reunion', 'dossier client', 'note de frais', 'conges']],
]

// la vie de tous les jours, à soi : en dernier, quand rien de plus précis ne parle (« Appeler la banque » reste administratif)
const QUOTIDIEN = ['appeler', 'rappeler', 'telephoner', 'telephone', 'ecrire a', 'envoyer un message', 'envoyer un sms', 'envoyer un mail', 'repondre', 'message', 'sms', 'mail', 'mails', 'prendre des nouvelles', 'souhaiter', 'remercier', 'rendre visite', 'passer voir', 'aller voir', 'rejoindre', 'retrouver',
  'rdv', 'rendez vous', 'pressing', 'cordonnier', 'lire', 'mediter', 'me reposer', 'dormir', 'reserver', 'recharger le telephone', 'bibliotheque']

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
  // (la maison a déjà sa catégorie du même nom, « Voiture » : « Changer les pneus » y va)
  const ici = (cle: string) => { const n = plat(CATEGORIES_TACHES.find((c) => c.cle === cle)!.nom), sienne = perso.find((c) => plat(c.nom.trim()) === n); return sienne ? clePerso(sienne.id) : cle }
  for (const [cle, mots] of MOTS) if (mots.some((m) => f.includes(` ${m} `))) return ici(cle)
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
  jardin: { fond: '#E3F3DC', texte: '#2F6420' },
  voiture: { fond: '#E2ECFB', texte: '#224F94' },
  sante: { fond: '#FBE5E4', texte: '#96322E' },
  beaute: { fond: '#F9E5F3', texte: '#8A2C6E' },
  sport: { fond: '#FDEBD9', texte: '#8A4A0C' },
  vacances: { fond: '#DCF3F0', texte: '#13615A' },
  fetes: { fond: '#FBF0CF', texte: '#735400' },
  travail: { fond: '#E8EAF0', texte: '#454F6B' },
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
