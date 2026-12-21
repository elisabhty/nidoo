// « À préparer » : des idées selon l'événement (Elisa, 21 déc. : « améliore l'intelligence »). Une séance de piscine
// pense au maillot, le pédiatre au carnet de santé. On les ajoute d'un toucher, rien n'est mis d'office.
import { plat, presqueMeme } from './orthographe'
import type { EventKind } from './types'

const IDEES: [RegExp, string[]][] = [
  [/ (?:anniv|anniversaire)/, ['Acheter le cadeau', 'Commander le gâteau', 'Envoyer les invitations', 'Prévoir les bougies']],
  [/ (?:mariage|bapteme|communion)/, ['Acheter le cadeau', 'Choisir les tenues', 'Réserver l’hôtel']],
  [/ (?:noel|reveillon)/, ['Emballer les cadeaux', 'Choisir le menu', 'Faire les courses du repas']],
  [/ halloween/, ['Trouver les déguisements', 'Acheter les bonbons']],
  [/ (?:piscine|natation|aquagym|bebe nageur)/, ['Préparer le maillot et la serviette', 'Prendre le bonnet']],
  [/ (?:pediatre|vaccin)/, ['Prendre le carnet de santé', 'Prendre la carte Vitale']],
  [/ (?:orthodont|dentiste|medecin|docteur|dr |ophtalmo|dermato|gyneco|kine|osteo|radio|irm|scanner|prise de sang|analyse|hopital|cardio|orl)/, ['Prendre la carte Vitale', 'Prendre l’ordonnance', 'Noter nos questions']],
  [/ (?:veto|veterinaire)/, ['Prendre le carnet de vaccination', 'Sortir la caisse de transport']],
  [/ (?:camping|tente)/, ['Sortir la tente', 'Vérifier les duvets', 'Préparer la glacière']],
  [/ (?:ski|neige|montagne)/, ['Sortir les combinaisons', 'Louer les skis', 'Prendre la crème solaire']],
  [/ (?:plage|mer |ocean)/, ['Prendre la crème solaire', 'Préparer les serviettes']],
  [/ (?:avion|vol |aeroport)/, ['Vérifier les papiers d’identité', 'S’enregistrer en ligne', 'Faire les valises']],
  [/ (?:sortie scolaire|classe verte|classe de neige)/, ['Signer l’autorisation', 'Préparer le pique-nique', 'Préparer le sac à dos']],
  [/ (?:rentree)/, ['Acheter les fournitures', 'Étiqueter les affaires', 'Préparer le cartable']],
  [/ (?:reunion parents|parents profs|conseil de classe)/, ['Noter nos questions', 'Faire garder les enfants']],
  [/ (?:kermesse|gouter|fete de l ecole)/, ['Préparer un gâteau', 'Prévoir les boissons']],
  [/ (?:barbecue|raclette|apero|brunch|pique nique)/, ['Faire les courses', 'Prévoir les boissons']],
  [/ (?:resto|restaurant)/, ['Réserver une table']],
  [/ (?:cinema|cine|concert|spectacle|theatre|cirque|musee|expo|zoo|parc|bowling|patinoire|escape)/, ['Réserver les billets', 'Faire garder les enfants']],
  [/ (?:demenagement|demenager)/, ['Trouver des cartons', 'Réserver le camion', 'Prévenir pour le courrier']],
  [/ (?:match|foot|basket|rugby|hand|judo|danse|tennis|gym|karate|escalade|equitation|volley|boxe|entrainement)/, ['Préparer le sac de sport', 'Remplir la gourde']],
  [/ (?:visite|etat des lieux)/, ['Préparer le dossier', 'Noter nos questions']],
]
const PAR_CATEGORIE: Partial<Record<EventKind, string[]>> = {
  anniversaire: ['Acheter le cadeau', 'Commander le gâteau', 'Envoyer les invitations', 'Prévoir les bougies'],
  vacances: ['Faire les valises', 'Vérifier les papiers d’identité', 'Préparer la trousse à pharmacie', 'Réserver le trajet'],
  repas: ['Choisir le menu', 'Faire les courses', 'Prévoir les boissons'],
}

/** Au plus quatre idées, sans celles déjà notées (à une faute près). */
export function ideesPreparatifs(titre: string, kind: EventKind, deja: readonly string[] = [], max = 4): string[] {
  const t = ` ${plat(titre)} `
  const trouvees = titre.trim() ? IDEES.filter(([re]) => re.test(t)).flatMap(([, l]) => l) : []
  const toutes = [...new Set([...trouvees, ...(PAR_CATEGORIE[kind] ?? [])])]
  return toutes.filter((x) => !deja.some((d) => presqueMeme(d, x))).slice(0, max)
}
