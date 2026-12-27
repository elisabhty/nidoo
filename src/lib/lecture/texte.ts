// Lire un document sans l'envoyer à personne (Elisa, 26 déc. : « les iPhone les plus anciens, on peut travailler avec OCR ? »,
// « je veux pas faire à la main ») : l'iPhone donne les mots et leur place, et ce dossier retrouve ce qu'ils disent. Ici, les
// lignes, dans l'ordre où on les lit : d'une feuille penchée, d'une page à deux colonnes, ou d'un texte collé.

/** Un morceau de texte lu : `x` son bord gauche, `y` son milieu, `h` la hauteur des lettres ; `a` : sa pente. */
import './ancien'
export type Morceau = { t: string; x: number; y: number; w: number; h: number; a?: number; page?: number; vrai?: boolean }
export type Ligne = { t: string; x: number; y: number; w: number; /** hauteur des lettres, 1 : celle du texte courant */ h: number; page: number; /** la taille du texte courant, en points de l'image (0 : un texte collé) */ c: number }

export const plat = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’‘`´]/g, "'")
/** Pareil, lettre pour lettre : ce qu'on trouve à une place dans l'un est à la même place dans l'autre. */
export const platNet = (t: string) => t.split('').map((c) => (c === '’' || c === '‘' || c === '`' || c === '´' ? "'" : c.normalize('NFD')[0]?.toLowerCase() ?? c)).join('')
export const milieu = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)] ?? 0
export const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** Les petites fautes de lecture qu'on connaît : « oœufs », « eœufs », « Eufs », « I'école », « Dim.10/01 ». */
const propre = (t: string) => t
  // « de 14h à 77h30 », « S allée des Merles », « qu yaourt » : l'écriture à la main
  .replace(/(?<!\d)([2-9])(\d)(?=\s?h(?:\d\d|\s|$|[,.]))/g, (x, _, u: string) => (Number(x) > 24 ? `1${u}` : x)).replace(/(\d\s?h(?:\d\d)?)\s?à\s?(?=\d)/g, '$1 à ').replace(/(?<![\p{L}\d])S(?=\s(?:rue|all[ée]e|avenue|place|chemin|impasse|boulevard|quai|route)\s)/giu, '5').replace(/(?<=\p{L}\s)qu(?=\s[^aeiouhàâéèêîôûœ\s])/giu, 'au')
  .replace(/\s+/g, ' ').replace(/[eoOcC]œ(?=u)|[eoO]œ/g, 'œ').replace(/œe/g, 'œ').replace(/(?<!\p{L})[EŒ]uf(s?)\b/gu, 'Œuf$1').replace(/(?<!\p{L})(?:euf|[cC]euf|ceuf)(s?)(?!\p{L})/gu, 'œuf$1').replace(/\b([oO])euf(s?)\b/g, (_, o, s) => (o === 'O' ? 'Œuf' : 'œuf') + s).replace(/(?<=^|[\s'’])I(?=['’]\p{L})/gu, 'l').replace(/(\d\s?h)(\d\d:\d\d)/g, '$1 $2').replace(/(?<=\p{Ll}{2}\.)(?=\d)/gu, ' ')
  // « S février », « l2 mars » : un chiffre écrit à la main
  .replace(/(?<![\p{L}\d])([SsIlOo]\d?|\d[SsIlOo])(?= ?(?:janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[ûu]t|septembre|octobre|novembre|d[ée]cembre)\b)/gu, (x) => x.replace(/[Ss]/, '5').replace(/[Il]/, '1').replace(/[Oo]/, '0')).trim()

/** Les morceaux d'une page, redressés (une photo prise un peu de travers). */
export function redresser(l: readonly Morceau[]): Morceau[] {
  const pente = milieu(l.filter((m) => m.w > m.h * 3).map((m) => m.a ?? 0))
  return l.map((m) => ({ ...m, t: propre(m.t), y: m.y - (m.x + m.w / 2) * pente })).filter((m) => m.t)
}
const pages = (l: readonly Morceau[]) => [...new Set(l.map((m) => m.page ?? 0))].sort((a, b) => a - b).map((p) => redresser(l.filter((m) => (m.page ?? 0) === p)))

/** Les rangées d'une page : ce qui est à la même hauteur, de gauche à droite. */
export function rangees(l: readonly Morceau[]): Morceau[][] {
  const haut = milieu(l.map((m) => m.h)) || 1, r: Morceau[][] = []
  for (const m of [...l].sort((a, b) => a.y - b.y)) {
    const d = r[r.length - 1]
    if (d && m.y - d.reduce((s, x) => s + x.y, 0) / d.length < haut * 0.55) d.push(m)
    else r.push([m])
  }
  return r.map((x) => x.sort((a, b) => a.x - b.x))
}

/** Là où une page se coupe en deux colonnes (la page d'un livre de cuisine), ou null. Il faut un couloir vide sur une bonne hauteur. */
function couloir(l: readonly Morceau[]): { x: number; haut: number } | null {
  if (l.length < 8) return null
  const g = Math.min(...l.map((m) => m.x)), d = Math.max(...l.map((m) => m.x + m.w)), large = d - g
  let mieux: { x: number; haut: number; n: number } | null = null
  for (let k = 0.22; k <= 0.72; k += 0.02) {
    const x = g + large * k, coupe = l.filter((m) => m.x < x && m.x + m.w > x)
    // le titre et la ligne d'en-tête passent au-dessus du couloir : on ne regarde que ce qui est dessous
    const haut = coupe.length ? Math.max(...coupe.map((m) => m.y)) : -Infinity
    const sous = l.filter((m) => m.y > haut), a = sous.filter((m) => m.x + m.w <= x), b = sous.filter((m) => m.x >= x), n = Math.min(a.length, b.length)
    if (n >= 4 && sous.length >= l.length * 0.6 && (!mieux || n > mieux.n)) mieux = { x, haut, n }
  }
  return mieux
}

/** La taille d'une écriture : sa hauteur, tempérée par la largeur de ses lettres (la hauteur lue dépend des « p » et des accents). */
const large = (t: string) => { let n = 0; for (const c of t) n += /[ilI.,:;'’!|1 ]/.test(c) ? 0.55 : /[A-ZÀ-ÝmwMW]/.test(c) ? 1.32 : 1; return n || 1 }
const taille = (m: Morceau) => (m.t.length < 4 ? m.h : Math.sqrt(m.h * (m.w / large(m.t)) * 1.9))

/** Les lignes d'un document, dans l'ordre de lecture ; `colonnes` : lire une page à deux colonnes l'une après l'autre. */
export function lignesDe(morceaux: readonly Morceau[], colonnes = false): Ligne[] {
  const sortie: Ligne[] = []
  for (const [p, l] of pages(morceaux).entries()) {
    const corps = milieu(l.map(taille)) || 1, c = colonnes ? couloir(l) : null
    const blocs = c ? [l.filter((m) => m.y <= c.haut), l.filter((m) => m.y > c.haut && m.x < c.x), l.filter((m) => m.y > c.haut && m.x >= c.x)] : [l]
    for (const b of blocs) for (const r of rangees(b)) sortie.push({ t: r.map((m) => m.t).join('  '), x: r[0].x, y: r[0].y, w: r[r.length - 1].x + r[r.length - 1].w - r[0].x, h: Math.max(...r.map(taille)) / corps, page: p, c: corps })
  }
  return sortie
}
/** Ce qui ne finit pas une ligne : « à », « de », « rue », une virgule. */
const EN_SUSPENS = /(?:^|[\s'’])(?:à|a|de|du|des|d['’]|la|le|les|l['’]|au|aux|et|ou|en|sur|sous|avec|pour|par|dans|chez|un|une|votre|notre|nos|vos|ce|cette|saint|sainte|rue|avenue|boulevard|place|quai|route|chemin)$|[,&+-]$/i
/** Les phrases coupées en bout de ligne, recollées : une ligne qui va jusqu'au bord continue sur la suivante, si l'une ou l'autre le dit. */
export function suivies(l: readonly Ligne[]): Ligne[] {
  const r: Ligne[] = [], bords = new Map<number, [number, number]>()
  for (const x of l) { const b = bords.get(x.page) ?? [Infinity, -Infinity]; bords.set(x.page, [Math.min(b[0], x.x), Math.max(b[1], x.x + x.w)]) }
  let avant: Ligne | null = null
  for (const x of l) {
    const d = r[r.length - 1], [g, b] = bords.get(x.page)!
    const suite: boolean = !!avant && !!d && x.c > 0 && avant.page === x.page && (avant.x + avant.w > b - (b - g) * 0.16 || EN_SUSPENS.test(avant.t)) && x.y - avant.y < x.c * 2.6 && x.y > avant.y && Math.abs(x.h / avant.h - 1) < 0.3 && (Math.abs(x.x - avant.x) < x.c * 1.2 || avant.x < g + (b - g) * 0.16) && !/[.!?:]$/.test(avant.t) && !/ {2}/.test(x.t + avant.t) && (/^[\p{Ll}(]/u.test(x.t) || EN_SUSPENS.test(avant.t) || (avant.t.split(' ').length > 8 && !/^\d/.test(x.t) && !/\d{5}/.test(avant.t + x.t)))
    if (suite) d.t += (/[-–]$/.test(d.t) && /^\p{Ll}/u.test(x.t) ? '' : ' ') + x.t
    else r.push({ ...x })
    avant = x
  }
  return r
}
/** Un texte collé (un e-mail, un SMS) : ses lignes, toutes de la même taille. */
export const lignesDuTexte = (t: string): Ligne[] => t.split(/\r?\n/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean).map((x, i) => ({ t: x, x: 0, y: i * 20, w: x.length * 8, h: 1, page: 0, c: 0 }))

const PETITS = /^(?:de|du|des|la|le|les|et|à|a|au|aux|en|sur|sous|lès|d|l)$/i
/** Un nom écrit en capitales : « PARIS LA DÉFENSE ARENA » → « Paris la Défense Arena », « 99 JARDINS DE L'ARCHE » → « 99 Jardins de l'Arche ». */
export const enNom = (t: string) => t.replace(/\p{L}+/gu, (v, i: number) => (v.length < 2 && i ? (/^[ld]$/i.test(v) && /^['’]/.test(t.slice(i + 1)) ? v.toLowerCase() : v) : v !== v.toUpperCase() || /^[B-DF-HJ-NP-TV-XZ]{2,4}$|^(?:OL|OM|PSG|ASSE|UGC|CAF|CPAM)$/.test(v) ? v : i && PETITS.test(v) ? v.toLowerCase() : v.length < 2 ? v : v[0] + v.slice(1).toLowerCase()))

/** « GRANDE KERMESSE » → « Grande kermesse » ; « MONET EN PLEIN AIR » → « Monet en plein air » ; ce qui a déjà des minuscules reste. */
export function sansCrier(t: string): string {
  if (t.length < 4 || /[a-zà-ÿ]/.test(t)) return t
  return majuscule(t.toLowerCase())
}

const FEMININ = /^(?:poele|casserole|cocotte|assiette|plaque|marmite|pate|sauce|creme|farine|levure|preparation|garniture|viande|farce|main|crepe|passoire|feuille|grille|boule|mozzarella|vanille|cuisson|recette|tarte|pizza|plancha|bouteille|table|spatule|maryse|cuillere|brioche|puree|vinaigrette|marinade|bechamel|semoule|ricotta|tomate|courgette|carotte|aubergine|patate|pomme|banane|fille|famille|maison|ville|place|liste|mousse|ganache|tourte|quiche|galette|soupe|salade|dinde|volaille|escalope|gousse|gamelle|louche|friteuse|cuve)$|(?:tion|ette|ure|ee|ille|elle|ance)$/
/** « mon sucre » → « le sucre », « notre casserole » → « la casserole », ou, `ton`, « votre pâte » → « ta pâte ». */
export const sansPossessif = (t: string, ton = false) => t.replace(/(?<![\p{L}'])(mon|ton|son|ma|ta|mes|tes|vos|nos|votre|notre)(\s\d+)?\s(?!(?:choix|go[ûu]t|c[ôo]t[ée]|avis|envie)(?!\p{L}))([\p{L}]+)/giu, (tout, p: string, n: string | undefined, m: string) => {
  if (ton && !/^v/i.test(p)) return tout
  const f = /^[mt]a$/i.test(p) || FEMININ.test(plat(m)), d = /s$/i.test(p) ? (ton ? 'tes' : 'les') : f && !(ton && /^[aeiouhéèêâîôûœ]/i.test(m)) ? (ton ? 'ta' : 'la') : ton ? 'ton' : 'le'
  return `${/^\p{Lu}/u.test(p) ? majuscule(d) : d}${n ?? ''} ${m}`
})
