// Une période du budget (Elisa, 26 déc. : « un filtre date pour l'export ou la recherche ») : du premier au dernier jour, les deux
// compris. Les mêmes raccourcis aux deux endroits ; son nom se lit en français, et devient celui du fichier.
import { moisPlus } from './budgetVivant'

export type Bornes = { du: string; au: string }
export const finDuMois = (m: string) => `${m}-${String(new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0).getDate()).padStart(2, '0')}`
export const duMoisAuMois = (a: string, z = a): Bornes => ({ du: `${a}-01`, au: finDuMois(z) })
export const dansLaPeriode = (jour: string, p: Bornes | null) => !p || (jour >= p.du && jour <= p.au)
/** Des mois entiers (« octobre à décembre ») : on peut les comparer, et parler de moyenne. */
export const moisEntiers = (p: Bornes) => p.du.endsWith('-01') && p.au === finDuMois(p.au.slice(0, 7))
export const unSeulMois = (p: Bornes) => (moisEntiers(p) && p.du.slice(0, 7) === p.au.slice(0, 7) ? p.du.slice(0, 7) : null)

/** Les cinq raccourcis, avec de vrais noms de mois. `mois` : celui que la page montre, s'il n'y est pas déjà. En début d'année,
 *  l'année d'avant : les autres couvrent déjà tout ce qu'il y a dans la nouvelle. */
export function raccourcis(auj: string, mois?: string): { nom: string; p: Bornes | null }[] {
  const m = auj.slice(0, 7), avant = moisPlus(m, -1), autre = mois && mois !== m ? mois : avant, a = Number(m.slice(5)) < 4 ? Number(m.slice(0, 4)) - 1 : Number(m.slice(0, 4))
  const nom = (x: string) => maj(dit(`${x}-15`, x.slice(0, 4) === m.slice(0, 4) || x === avant || x === moisPlus(m, 1) ? { month: 'long' } : { month: 'short', year: 'numeric' }))
  return [{ nom: 'Tout', p: null }, { nom: nom(m), p: duMoisAuMois(m) }, { nom: nom(autre), p: duMoisAuMois(autre) }, { nom: '3 mois', p: duMoisAuMois(moisPlus(m, -2), m) }, { nom: String(a), p: { du: `${a}-01-01`, au: `${a}-12-31` } }]
}
export const memePeriode = (x: Bornes | null, y: Bornes | null) => x?.du === y?.du && x?.au === y?.au
/** « en décembre 2026 », « d'octobre à décembre 2026 », « du 3 au 18 décembre 2026 » : au milieu d'une phrase. */
export function enPeriode(p: Bornes) {
  const n = nomDePeriode(p), bas = n.charAt(0).toLowerCase() + n.slice(1)
  return !moisEntiers(p) ? bas : / à /.test(n) ? `${/^[aeiouo]/.test(bas) ? 'd’' : 'de '}${bas}` : `en ${bas}`
}

const dit = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00`).toLocaleDateString('fr-FR', o)
const maj = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
/** « Décembre 2026 », « Octobre à décembre 2026 », « 2026 », « Du 3 au 18 décembre 2026 ». `court` : « 3 au 18 déc. », pour un bouton. */
export function nomDePeriode({ du, au }: Bornes, court = false): string {
  const a1 = du.slice(0, 4), a2 = au.slice(0, 4), month = court ? 'short' : 'long'
  if (moisEntiers({ du, au }) && !court) {
    if (a1 === a2 && du.endsWith('01-01') && au.endsWith('12-31')) return a1
    if (du.slice(0, 7) === au.slice(0, 7)) return maj(dit(du, { month, year: 'numeric' }))
    return maj(`${dit(du, a1 === a2 ? { month } : { month, year: 'numeric' })} à ${dit(au, { month, year: 'numeric' })}`)
  }
  const jour = (iso: string, m: boolean, a: boolean) => `${iso.endsWith('-01') ? '1er' : Number(iso.slice(8))}${m ? ` ${dit(iso, { month })}` : ''}${a ? ` ${iso.slice(0, 4)}` : ''}`
  const annee = !court || a1 !== a2 || a2 !== String(new Date().getFullYear())
  if (du === au) return `${court ? '' : 'Le '}${jour(du, true, annee)}`
  return `${court ? '' : 'Du '}${jour(du, du.slice(0, 7) !== au.slice(0, 7), a1 !== a2)} au ${jour(au, true, annee)}`
}
