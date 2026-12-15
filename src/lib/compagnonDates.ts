// Le compagnon et le temps qui passe (Elisa, 3 déc. : « souvenir d'adoption », « fêter son adoption chaque année »,
// « il dort naturellement la nuit »).

/** Il dort de 21 h à 6 h (l'heure du téléphone), quelle que soit la saison : l'hiver, la nuit tombe bien avant l'heure
 *  de se coucher (le ciel, lui, suit le soleil : src/lib/soleil.ts). */
export const ilDort = (d = new Date()) => d.getHours() >= 21 || d.getHours() < 6

const jourDe = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** Le nombre d'années depuis son arrivée, le jour anniversaire de son arrivée (sinon 0). Arrivé un 29 février : sa
 *  fête tombe le 28 les autres années. */
export function anniversaireAdoption(adopte: string, maintenant = new Date()): number {
  const a = new Date(adopte)
  if (Number.isNaN(a.getTime())) return 0
  const ans = maintenant.getFullYear() - a.getFullYear()
  if (ans < 1) return 0
  const fin = new Date(maintenant.getFullYear(), a.getMonth() + 1, 0).getDate()
  const jour = Math.min(a.getDate(), fin)
  return maintenant.getMonth() === a.getMonth() && maintenant.getDate() === jour ? ans : 0
}

/** « arrivé aujourd’hui », « arrivé hier », « arrivé le 1er décembre 2026 ». */
export function arriveLe(adopte: string, maintenant = new Date()): string {
  const a = new Date(adopte)
  if (Number.isNaN(a.getTime())) return 'arrivé il y a peu'
  const jours = Math.round((jourDe(maintenant).getTime() - jourDe(a).getTime()) / 86400000)
  if (jours <= 0) return 'arrivé aujourd’hui'
  if (jours === 1) return 'arrivé hier'
  const mois = a.toLocaleDateString('fr-FR', { month: 'long' })
  // le jour et le mois ne se séparent pas en fin de ligne
  return `arrivé le ${a.getDate() === 1 ? '1er' : a.getDate()}\u00A0${mois} ${a.getFullYear()}`
}
