// La date d'un événement, en court (Elisa, 3 déc. : « Du 31 déc. 2026 au 22 janv. 2027 ») : les mois abrégés,
// l'année seulement si ce n'est pas celle-ci (ou si les deux dates n'ont pas la même). Un seul jour garde son nom
// (« Samedi 5 déc. à 19h30 ») : c'est lui qu'on cherche d'un coup d'œil.

import { aussiMaison } from './fuseau'

const moisCourt = (d: Date, long = false) => d.toLocaleDateString('fr-FR', { month: long ? 'long' : 'short' })
const jourMois = (d: Date, mois: boolean, annee: boolean, long = false) => `${d.getDate() === 1 ? '1er' : d.getDate()}${mois ? ` ${moisCourt(d, long)}` : ''}${annee ? ` ${d.getFullYear()}` : ''}`
// « 15h00 », ou en long « 15 h 00 », espaces insécables (la fiche d'un événement, Elisa, 21 déc.)
const heure = (d: Date, long = false) => `${d.getHours()}${long ? '\u00a0h\u00a0' : 'h'}${String(d.getMinutes()).padStart(2, '0')}`

export function quandCourt(debut: Date, fin: Date, opts: { plusieurs: boolean; journee: boolean; maintenant?: Date; /** où il a été noté */ fuseau?: string | null; /** « Samedi 26 décembre à 15 h 00 » */ long?: boolean }): string {
  const long = !!opts.long
  const cetteAnnee = (opts.maintenant ?? new Date()).getFullYear()
  if (opts.plusieurs) {
    const memeAnnee = debut.getFullYear() === fin.getFullYear()
    const annee = !memeAnnee || fin.getFullYear() !== cetteAnnee
    const memeMois = memeAnnee && debut.getMonth() === fin.getMonth()
    // « Du 28 au 29 nov. », « Du 28 nov. au 2 déc. », « Du 31 déc. 2026 au 22 janv. 2027 »
    return `Du ${jourMois(debut, !memeMois, annee && !memeAnnee, long)} au ${jourMois(fin, true, annee, long)}`
  }
  const jour = debut.toLocaleDateString('fr-FR', { weekday: 'long' })
  const texte = `${jour.charAt(0).toUpperCase()}${jour.slice(1)} ${jourMois(debut, true, debut.getFullYear() !== cetteAnnee, long)}`
  return opts.journee ? texte : `${texte} à ${heure(debut, long)}${aussiMaison(debut, opts.fuseau)}`
}
