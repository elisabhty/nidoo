// Les prénoms des deux maisons ne se traduisent pas, et une phrase qui en porte un se traduit (« Noé dort chez Karim ») : la page de
// l'autre parent et le document n'ont pas la liste de la maison. « Papa » et « Maman », eux, se disent dans la langue.
import { heureLocale } from './dates'
import { parlerTrace } from '../lib/deuxTrace'
import { garderLesNoms, tr } from './parole'

parlerTrace(tr)

const COMMUN = /^(?:papa|papounet|père|papi|papy|tonton|maman|mère|mamie|mamy|tata)$/i
type Qui = { fiche: { prenom: string }; moi: string; autre: string; rythme?: { adresse?: string } | null; demandes?: { contenu: unknown }[] }
/** « Devant la gare » : l'endroit du relais, avec leurs mots (écrit aussi en milieu de phrase, sans sa majuscule) */
const endroits = (x: Qui) => [x.rythme, ...(x.demandes ?? []).map((d) => d.contenu)].flatMap((r) => { const a = (r as { adresse?: string } | null | undefined)?.adresse?.trim(); return a ? [a, a[0].toLowerCase() + a.slice(1)] : [] })
export const garderNoms = (noms: readonly (string | null | undefined)[]) => garderLesNoms(noms.filter((n) => n && !COMMUN.test(n.trim())))
export const garderDeux = (l: readonly Qui[]) => garderNoms(l.flatMap((x) => [x.fiche.prenom, x.moi, x.autre, ...endroits(x)]))
/** « 16 h 40 », toute seule dans une colonne : l'heure de la langue (le traducteur y lirait une durée). */
export const heureDite = (t: string) => { const m = /^(\d{1,2})\s?h(?:\s?(\d{2}))?$/.exec(t); return (m && heureLocale(+m[1], +(m[2] ?? 0))) ?? t }
