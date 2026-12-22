// « À préparer » : des idées selon l'événement (Elisa, 21 déc. : « améliore l'intelligence »). Une séance de piscine
// pense au maillot, le pédiatre au carnet de santé. On les ajoute d'un toucher, rien n'est mis d'office.
// Relues une par une (Elisa, 21 déc. : « pas d'ordonnance chez un dentiste ; un médecin, oui ») : chaque rendez-vous a les
// siennes, et la première règle qui convient est la seule (« Resto samedi » ne propose pas aussi de faire les courses).
import { plat, presqueMeme } from './orthographe'
import type { EventKind } from './types'

const VITALE = 'Prendre la carte Vitale'
const MUTUELLE = 'Prendre la carte de mutuelle'
const ORDONNANCE = 'Prendre l’ordonnance'
const QUESTIONS = 'Noter nos questions'

/** Du plus précis au plus large. Une liste vide : on connaît, et il n'y a rien à préparer. */
const IDEES: [RegExp, string[]][] = [
  // ───── la santé ─────
  [/ (?:orthodont|appareil dentaire|bagues)/, [VITALE, MUTUELLE, 'Se brosser les dents']],
  [/ (?:dentiste|dentaire|detartrage|carie)/, [VITALE, MUTUELLE, 'Se brosser les dents']],
  [/ (?:veto|veterinaire)/, ['Prendre son carnet de santé', 'Sortir la caisse de transport']],
  [/ vaccin/, ['Prendre le carnet de santé', 'Récupérer le vaccin à la pharmacie', VITALE]],
  [/ pediatre/, ['Prendre le carnet de santé', VITALE, QUESTIONS]],
  [/ (?:radio|irm|scanner|echographie|mammographie)(?: |s )/, [ORDONNANCE, VITALE, 'Prendre les anciens examens']],
  [/ (?:prise de sang|analyses?|bilan sanguin|laboratoire|labo) /, [ORDONNANCE, VITALE, 'Vérifier s’il faut être à jeun']],
  [/ (?:kine|kinesitherapeute|kinesi) /, [ORDONNANCE, 'Prendre une serviette']],
  [/ (?:orthophoniste|orthoptiste|podologue)/, [ORDONNANCE, VITALE]],
  [/ (?:opticien|lunettes|lentilles)/, [ORDONNANCE, MUTUELLE]],
  [/ (?:ophtalmo|ophtalmologue)/, ['Prendre les lunettes', VITALE, MUTUELLE]],
  [/ (?:osteo|osteopathe|psy|psychologue|psychomot)/, [QUESTIONS]],
  [/ (?:hopital|clinique|operation|anesthesiste|maternite)/, ['Prendre la convocation', VITALE, MUTUELLE, 'Préparer le sac']],
  [/ (?:dermato|gyneco|cardio|orl |allergo|neurologue|endocrino|rhumato|gastro|sage femme|specialiste)/, ['Prendre le courrier du médecin', VITALE, QUESTIONS]],
  [/ (?:medecin|docteur|dr |generaliste|medical)/, [VITALE, ORDONNANCE, QUESTIONS]],
  // ───── les papiers, la voiture, la maison ─────
  [/ (?:passeport|carte d identite|cni |prefecture|mairie)/, ['Préparer les papiers', 'Faire les photos d’identité', 'Prendre un justificatif de domicile']],
  [/ (?:notaire|banque|banquier|assurance|avocat|comptable)/, ['Préparer les documents', QUESTIONS]],
  [/ (?:controle technique|garage|garagiste|revision de la voiture)/, ['Prendre la carte grise', 'Vider la voiture']],
  [/ (?:etat des lieux|visite (?:d un |d |de l |du |de la )?(?:appart|appartement|maison|logement|studio|t\d))/, ['Préparer le dossier', QUESTIONS]],
  [/ (?:demenagement|demenager)/, ['Trouver des cartons', 'Réserver le camion', 'Faire suivre le courrier']],
  // ───── les fêtes ─────
  [/ (?:marche|spectacle|concert|film|fete de l ecole|chorale) de noel /, []],
  [/ (?:anniv|anniversaire)/, ['Acheter le cadeau', 'Commander le gâteau', 'Envoyer les invitations', 'Prévoir les bougies']],
  [/ (?:mariage|bapteme|communion)/, ['Acheter le cadeau', 'Choisir les tenues', 'Réserver l’hôtel']],
  [/ (?:noel|reveillon).* chez (?!nous |moi |la maison )/, ['Emballer les cadeaux', 'Apporter le dessert', 'Choisir les tenues']],
  [/ (?:noel|reveillon)/, ['Emballer les cadeaux', 'Choisir le menu', 'Faire les courses du repas']],
  [/ halloween/, ['Trouver les déguisements', 'Acheter les bonbons']],
  // ───── l'école, les petits ─────
  [/ (?:sortie scolaire|classe verte|classe de neige)/, ['Signer l’autorisation', 'Préparer le pique-nique', 'Préparer le sac à dos']],
  [/ rentree/, ['Acheter les fournitures', 'Étiqueter les affaires', 'Préparer le cartable']],
  [/ (?:reunion parents|parents profs|conseil de classe)/, [QUESTIONS, 'Faire garder les enfants']],
  [/ (?:photo de classe|photo de famille|photographe)/, ['Choisir les tenues']],
  [/ (?:kermesse|gouter|fete de l ecole)/, ['Préparer un gâteau', 'Prévoir les boissons']],
  [/ (?:creche|nounou|garderie)/, ['Préparer le sac de change', 'Prendre le doudou']],
  // ───── le sport ─────
  [/ (?:spectacle|gala|recital) (?:de|d) /, ['Réserver les places', 'Préparer la tenue']],
  [/ (?:piscine|natation|aquagym|bebe nageur|bebes nageurs)/, ['Préparer le maillot et la serviette', 'Prendre le bonnet']],
  [/ (?:ski|luge|raquettes|neige)(?: |s )/, ['Sortir les combinaisons', 'Louer le matériel', 'Prendre la crème solaire']],
  [/ (?:rando|randonnee|montagne)/, ['Préparer les chaussures de marche', 'Préparer le pique-nique', 'Remplir les gourdes']],
  [/ (?:match|foot|basket|rugby|handball|judo|danse|tennis|gym|karate|escalade|equitation|volley|boxe|entrainement)/, ['Préparer le sac de sport', 'Remplir la gourde']],
  // ───── partir ─────
  [/ (?:avion|aeroport)/, ['Vérifier les papiers d’identité', 'S’enregistrer en ligne', 'Faire les valises']],
  [/ (?:train|tgv|gare)(?: |s )/, ['Télécharger les billets', 'Faire les valises', 'Prévoir de quoi grignoter']],
  [/ (?:camping|tente)/, ['Sortir la tente', 'Vérifier les duvets', 'Préparer la glacière']],
  [/ (?:plage|mer |ocean)/, ['Préparer les serviettes', 'Prendre la crème solaire']],
  // ───── manger ─────
  [/ (?:resto|restaurant)/, ['Réserver une table']],
  // invités : on n'y va pas les mains vides, et ce n'est pas nous qui cuisinons
  [/ (?:diner|dejeuner|repas|brunch|apero|soiree|barbecue|raclette).* chez (?!nous |moi |la maison )/, ['Apporter le dessert', 'Acheter des fleurs']],
  [/ (?:barbecue|raclette|apero|brunch|pique nique)/, ['Faire les courses', 'Prévoir les boissons']],
  // ───── sortir ─────
  [/ (?:parc (?:d attractions?|asterix)|disney|disneyland|zoo|aquarium)/, ['Réserver les billets', 'Préparer le pique-nique']],
  [/ (?:cinema|cine|concert|spectacle|theatre|cirque|musee|expo|exposition|bowling|patinoire|escape)(?: |s )/, ['Réserver les places']],
]
const PAR_CATEGORIE: Partial<Record<EventKind, string[]>> = {
  anniversaire: ['Acheter le cadeau', 'Commander le gâteau', 'Envoyer les invitations', 'Prévoir les bougies'],
  vacances: ['Faire les valises', 'Réserver le trajet', 'Préparer la trousse à pharmacie', 'Vérifier les papiers d’identité'],
  repas: ['Choisir le menu', 'Faire les courses', 'Prévoir les boissons'],
}

/** Au plus quatre idées, sans celles déjà notées (à une faute près). */
export function ideesPreparatifs(titre: string, kind: EventKind, deja: readonly string[] = [], max = 4): string[] {
  const t = ` ${plat(titre)} `
  const regle = titre.trim() ? IDEES.find(([re]) => re.test(t)) : undefined
  // des vacances à la mer, au ski : les valises d'abord
  const liste = regle && kind === 'vacances' ? [...new Set(['Faire les valises', ...regle[1]])] : regle?.[1] ?? PAR_CATEGORIE[kind] ?? []
  return liste.filter((x) => !deja.some((d) => presqueMeme(d, x))).slice(0, max)
}
