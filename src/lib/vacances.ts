// Les vacances d'une zone de France (A, B ou C), depuis le calendrier officiel de l'Éducation nationale. Depuis le 28 décembre, chaque enfant a
// son propre calendrier, de n'importe quel pays (calendrierScolaire.ts) : cette zone-là ne sert plus qu'aux maisons et aux plannings de garde
// d'avant, en France.
import { officielles } from './calendrierScolaire'
import type { Vacances, Zone } from './cours'

/** Les villes repères de chaque zone (les académies de l'Éducation nationale, dites comme les parents les connaissent). */
export const VILLES_DES_ZONES: Record<Zone, string> = {
  A: 'Lyon, Bordeaux, Grenoble, Dijon, Clermont-Ferrand, Besançon, Limoges, Poitiers',
  B: 'Lille, Marseille, Nantes, Strasbourg, Rennes, Nice, Rouen, Caen, Reims, Amiens, Orléans, Tours, Nancy, Metz',
  C: 'Paris et l’Île-de-France, Montpellier, Toulouse',
}
/** Sans réseau, et rien de gardé : on fait sans (les cours s'affichent comme d'habitude). */
export const vacancesDeLaZone = (z: Zone): Promise<Vacances[]> => officielles('FR', z).then((l) => l.map(({ nom, debut, fin }) => ({ nom, debut, fin })), () => [])
