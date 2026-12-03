// La date d'un événement, en court (Elisa, 3 déc. : « Du 31 déc. 2026 au 22 janv. 2027 ») : les mois abrégés,
// l'année seulement si ce n'est pas celle-ci (ou si les deux dates n'ont pas la même). Un seul jour garde son nom
// (« Samedi 5 déc. à 19h30 ») : c'est lui qu'on cherche d'un coup d'œil.

const moisCourt = (d: Date) => d.toLocaleDateString('fr-FR', { month: 'short' })
const jourMois = (d: Date, mois: boolean, annee: boolean) => `${d.getDate() === 1 ? '1er' : d.getDate()}${mois ? ` ${moisCourt(d)}` : ''}${annee ? ` ${d.getFullYear()}` : ''}`
const heure = (d: Date) => `${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}`

export function quandCourt(debut: Date, fin: Date, opts: { plusieurs: boolean; journee: boolean; maintenant?: Date }): string {
  const cetteAnnee = (opts.maintenant ?? new Date()).getFullYear()
  if (opts.plusieurs) {
    const memeAnnee = debut.getFullYear() === fin.getFullYear()
    const annee = !memeAnnee || fin.getFullYear() !== cetteAnnee
    const memeMois = memeAnnee && debut.getMonth() === fin.getMonth()
    // « Du 28 au 29 nov. », « Du 28 nov. au 2 déc. », « Du 31 déc. 2026 au 22 janv. 2027 »
    return `Du ${jourMois(debut, !memeMois, annee && !memeAnnee)} au ${jourMois(fin, true, annee)}`
  }
  const jour = debut.toLocaleDateString('fr-FR', { weekday: 'long' })
  const texte = `${jour.charAt(0).toUpperCase()}${jour.slice(1)} ${jourMois(debut, true, debut.getFullYear() !== cetteAnnee)}`
  return opts.journee ? texte : `${texte} à ${heure(debut)}`
}
