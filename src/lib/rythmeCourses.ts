// Les courses qui reviennent (Elisa, 27 déc. : « il sait ce que tu achètes souvent, mais pas quand ça va manquer »). Les courses
// cochées ont une date : trois achats du même article, à peu près au même rythme, et Nidoo sait quand il revient. Une seule
// proposition à la fois, au bon moment ; « pas maintenant » la range. Tout se calcule sur le téléphone, sans rien envoyer.
import { cle, estVague, fiche, lireArticle, memeArticle } from './courses'
import type { ListItem } from './types'

type Appris = Record<string, { nom: string; /** les jours d'achat, « AAAA-MM-JJ » */ jours: string[] }>
type Remis = Record<string, { /** l'achat d'après lequel on proposait */ dernier: string; jusqua: string; fois: number }>
export type Reprise = { k: string; nom: string; /** tous les combien de jours */ tous: number; dernier: string; /** du jour où ça revient au jour où on n'en parle plus */ des: string; fin: string }

const JOUR = 864e5
const num = (j: string) => Math.round(Date.parse(`${j}T00:00:00Z`) / JOUR)
const jourDe = (n: number) => new Date(n * JOUR).toISOString().slice(0, 10)
const local = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const cleDe = (nom: string) => cle(fiche(nom)?.nom ?? nom)

/** Ce que les courses cochées apprennent en plus (elles peuvent être effacées de la liste ensuite). Une course retirée sans être
 *  cochée n'a pas été achetée : elle ne compte pas. */
export function apprendre(avant: Appris, items: Pick<ListItem, 'kind' | 'done' | 'title' | 'created_at'>[]): Appris {
  const l: Appris = { ...avant }
  for (const i of items) {
    if (i.kind !== 'course' || !i.done) continue
    const nom = lireArticle(i.title).nom, k = cleDe(nom)
    if (!k || estVague(nom)) continue
    const jour = local(new Date(i.created_at)), x = l[k]
    if (x?.jours.includes(jour)) continue
    l[k] = { nom, jours: [...(x?.jours ?? []), jour].sort().slice(-9) }
  }
  return l
}

/** Le rythme d'un article ; null : pas assez d'achats, ou trop irréguliers pour le dire. */
export function rythmeDe(jours: string[]): { tous: number; dernier: string } | null {
  // ajouté le vendredi, et encore le samedi : les mêmes courses
  const l: number[] = []
  for (const n of [...new Set(jours)].sort().map(num)) if (!l.length || n - l[l.length - 1] > 1) l.push(n)
  if (l.length < 3) return null
  const ecarts = l.slice(1).map((n, i) => n - l[i]), tri = [...ecarts].sort((a, b) => a - b)
  const tous = Math.round((tri[Math.floor((tri.length - 1) / 2)] + tri[Math.ceil((tri.length - 1) / 2)]) / 2)
  if (tous < 3 || tous > 60) return null
  const marge = Math.max(2, tous * 0.4)
  // deux fois sur trois au moins : sinon, ce n'est pas une habitude
  return ecarts.filter((e) => Math.abs(e - tous) <= marge).length * 3 >= ecarts.length * 2 ? { tous, dernier: jourDe(l[l.length - 1]) } : null
}

/** Ce qui revient, le plus en retard d'abord. `remis` : ce qu'on a rangé d'un « pas maintenant ». */
export function reprises(appris: Appris, remis: Remis = {}): Reprise[] {
  return Object.entries(appris).flatMap(([k, x]) => {
    const r = rythmeDe(x.jours)
    if (!r) return []
    const range = remis[k]?.dernier === r.dernier ? remis[k] : null
    // rangé deux fois : on attend le prochain achat
    if (range && range.fois > 1) return []
    // la veille pour ce qui revient chaque semaine ou plus ; et on n'insiste pas quand l'habitude est passée
    const des = num(r.dernier) + r.tous - (r.tous >= 7 ? 1 : 0)
    return [{ k, nom: x.nom, tous: r.tous, dernier: r.dernier, des: range && range.jusqua > jourDe(des) ? range.jusqua : jourDe(des), fin: jourDe(num(r.dernier) + Math.max(r.tous * 2 + 3, r.tous + 10)) }]
  }).sort((a, b) => a.des.localeCompare(b.des) || a.nom.localeCompare(b.nom))
}
/** Celle à proposer maintenant : elle revient, et n'est pas déjà dans la liste. */
export const aProposer = (l: Reprise[], jour: string, dansLaListe: string[]): Reprise | null =>
  l.find((r) => r.des <= jour && jour <= r.fin && !dansLaListe.some((x) => memeArticle(x, r.nom))) ?? null
export const remettre = (remis: Remis, r: Reprise, jour: string): Remis => ({
  ...remis,
  [r.k]: { dernier: r.dernier, jusqua: jourDe(num(jour) + Math.max(2, Math.round(r.tous / 3))), fois: remis[r.k]?.dernier === r.dernier ? remis[r.k].fois + 1 : 1 },
})

/** « Tous les 8 jours », « chaque semaine » */
export const direRythme = (n: number) => (n === 7 ? 'chaque semaine' : n === 14 ? 'toutes les deux semaines' : n >= 28 && n <= 31 ? 'chaque mois' : `tous les ${n} jours`)
export const depuis = (r: Reprise, jour: string) => num(jour) - num(r.dernier)

// ───── Gardé sur ce téléphone ─────

const APPRIS = (fid: string) => `nidoo.courses.rythme.${fid}`, REMIS = (fid: string) => `nidoo.courses.plustard.${fid}`
const lire = <T,>(k: string): T => { try { return (JSON.parse(localStorage.getItem(k) ?? '{}') ?? {}) as T } catch { return {} as T } }
const ecrire = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* sans conséquence */ } }
/** Apprend des courses du moment, et dit ce qui revient. */
export function reprisesDe(fid: string, items: ListItem[]): Reprise[] {
  const avant = lire<Appris>(APPRIS(fid)), l = apprendre(avant, items)
  if (JSON.stringify(l) !== JSON.stringify(avant)) ecrire(APPRIS(fid), l)
  return reprises(l, lire<Remis>(REMIS(fid)))
}
export const pasMaintenant = (fid: string, r: Reprise, jour = local(new Date())) => ecrire(REMIS(fid), remettre(lire<Remis>(REMIS(fid)), r, jour))
