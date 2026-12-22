// La voûte du ciel, en vrai : où est chaque étoile, vue d'ici, à cette heure (« La maison s'éveille », Elisa, 22 déc. :
// « quelque chose de vraiment immersif, incroyable, jamais vu »). Des formules d'almanach, calculées sur le téléphone :
// la position ne part nulle part pour ça. Précision : moins d'un degré (deux largeurs de Lune), vérifiée dans
// tests/ciel.test.mjs.
import type { Constellation } from './etoiles'

const RAD = Math.PI / 180
const tour = (x: number) => ((x % 360) + 360) % 360
/** Jours depuis le 1ᵉʳ janvier 2000 à midi (temps universel). */
export const jours2000 = (t: Date) => t.getTime() / 86_400_000 - 10_957.5

/** L'heure sidérale d'ici, en degrés : quelle tranche du ciel passe au-dessus de nous. */
export const heureSiderale = (t: Date, lon: number) => tour(280.46061837 + 360.98564736629 * jours2000(t) + lon)

/** Hauteur au-dessus de l'horizon et direction (0 nord, 90 est, 180 sud), en degrés. */
export function horizon(ra: number, dec: number, lat: number, sideral: number): { haut: number; vers: number } {
  const h = (sideral - ra) * RAD, d = dec * RAD, l = lat * RAD
  const haut = Math.asin(Math.sin(l) * Math.sin(d) + Math.cos(l) * Math.cos(d) * Math.cos(h))
  const vers = Math.atan2(-Math.cos(d) * Math.sin(h), Math.sin(d) * Math.cos(l) - Math.cos(d) * Math.sin(l) * Math.cos(h))
  return { haut: haut / RAD, vers: tour(vers / RAD) }
}

/** Le Soleil : son ascension droite et sa déclinaison. */
export function soleil(t: Date): { ra: number; dec: number; longitude: number } {
  const n = jours2000(t)
  const g = (357.528 + 0.9856003 * n) * RAD
  const longitude = tour(280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g))
  const e = 23.439 * RAD, l = longitude * RAD
  return { ra: tour(Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / RAD), dec: Math.asin(Math.sin(e) * Math.sin(l)) / RAD, longitude }
}

/** La Lune : où elle est, et la part éclairée (0 nouvelle, 1 pleine) ; `croit` : elle grandit. */
export function lune(t: Date): { ra: number; dec: number; part: number; croit: boolean } {
  const n = jours2000(t)
  const L = 218.316 + 13.176396 * n, M = (134.963 + 13.064993 * n) * RAD, F = (93.272 + 13.22935 * n) * RAD
  const D = (297.85 + 12.190749 * n) * RAD, S = (357.528 + 0.9856003 * n) * RAD
  const lon = (L + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + 0.658 * Math.sin(2 * D) + 0.214 * Math.sin(2 * M) - 0.186 * Math.sin(S) - 0.114 * Math.sin(2 * F)) * RAD
  const lat = (5.128 * Math.sin(F) + 0.281 * Math.sin(M + F) + 0.278 * Math.sin(M - F) + 0.173 * Math.sin(2 * D - F)) * RAD
  const e = 23.439 * RAD
  const ra = Math.atan2(Math.sin(lon) * Math.cos(e) - Math.tan(lat) * Math.sin(e), Math.cos(lon)) / RAD
  const dec = Math.asin(Math.sin(lat) * Math.cos(e) + Math.cos(lat) * Math.sin(e) * Math.sin(lon)) / RAD
  const ecart = tour(lon / RAD - soleil(t).longitude)
  return { ra: tour(ra), dec, part: (1 - Math.cos(ecart * RAD)) / 2, croit: ecart < 180 }
}

/** Fait-il nuit ici, à cette heure ? (le Soleil à 8° sous l'horizon : les étoiles sortent) */
export const nuitIci = (t: Date, lat: number, lon: number) => {
  const s = soleil(t)
  return horizon(s.ra, s.dec, lat, heureSiderale(t, lon)).haut < -8
}

/** Quel ciel montrer : celui de maintenant s'il fait nuit, sinon celui de la nuit qui vient (une heure après le noir,
 *  quand les étoiles sont bien là). Sous le soleil de minuit : maintenant quand même. */
export function quelCiel(maintenant: Date, lat: number, lon: number): { quand: Date; enDirect: boolean } {
  if (nuitIci(maintenant, lat, lon)) return { quand: maintenant, enDirect: true }
  for (let m = 15; m <= 24 * 60; m += 15) {
    const t = new Date(maintenant.getTime() + m * 60_000)
    if (nuitIci(t, lat, lon)) return { quand: new Date(t.getTime() + 60 * 60_000), enDirect: false }
  }
  return { quand: maintenant, enDirect: true }
}

const DIRECTIONS = ['au nord', 'au nord-est', 'à l’est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l’ouest', 'au nord-ouest']
export const direction = (vers: number) => DIRECTIONS[Math.round(tour(vers) / 45) % 8]

/** Le milieu d'une constellation (la moyenne de ses points, sur la sphère : aucune ne se coupe à 0 h). */
export function milieu(c: Constellation): { ra: number; dec: number } {
  let x = 0, y = 0, z = 0
  for (const l of c.lignes) for (let i = 0; i < l.length; i += 2) {
    const ra = (l[i] / 100) * RAD, dec = (l[i + 1] / 100) * RAD
    x += Math.cos(dec) * Math.cos(ra); y += Math.cos(dec) * Math.sin(ra); z += Math.sin(dec)
  }
  return { ra: tour(Math.atan2(y, x) / RAD), dec: Math.atan2(z, Math.hypot(x, y)) / RAD }
}

/** Celle qu'on montre d'abord : la plus facile à reconnaître parmi celles qui sont bien levées, ni au ras des toits ni
 *  tout en haut de la tête. */
export function laPlusBelle(cs: readonly Constellation[], lat: number, sideral: number): { c: Constellation; haut: number; vers: number } | null {
  let mieux: { c: Constellation; haut: number; vers: number; note: number } | null = null
  for (const c of cs) {
    const m = milieu(c)
    const { haut, vers } = horizon(m.ra, m.dec, lat, sideral)
    if (haut < 22) continue
    const note = c.rang - Math.abs(haut - 45) / 14
    if (!mieux || note > mieux.note) mieux = { c, haut, vers, note }
  }
  return mieux && { c: mieux.c, haut: mieux.haut, vers: mieux.vers }
}

/** Projeter une étoile à l'écran (stéréographique : les constellations gardent leur forme), quand on regarde vers
 *  (`vers`, `haut`). x vers la droite, y vers le bas, 1 = un rayon de 57° ; null derrière soi. */
export function projeter(etoile: { haut: number; vers: number }, regard: { haut: number; vers: number }): { x: number; y: number } | null {
  const a = (etoile.vers - regard.vers) * RAD, h = etoile.haut * RAD, h0 = regard.haut * RAD
  const cos = Math.sin(h0) * Math.sin(h) + Math.cos(h0) * Math.cos(h) * Math.cos(a)
  if (cos < -0.2) return null
  const k = 2 / (1 + cos)
  return { x: k * Math.cos(h) * Math.sin(a), y: -k * (Math.cos(h0) * Math.sin(h) - Math.sin(h0) * Math.cos(h) * Math.cos(a)) }
}

/** Sans position : le ciel du pays (sa capitale, à peu près). [latitude, longitude] */
export const CIEL_DU_PAYS: Record<string, readonly [number, number]> = {
  FR: [48.9, 2.4], GP: [16.2, -61.5], GF: [4.9, -52.3], MQ: [14.6, -61.1], NC: [-22.3, 166.4], PF: [-17.5, -149.6], RE: [-20.9, 55.4], DE: [52.5, 13.4], DZ: [36.8, 3.1],
  AT: [48.2, 16.4], BE: [50.8, 4.4], BR: [-15.8, -47.9], CM: [3.9, 11.5], CN: [39.9, 116.4], KM: [-11.7, 43.3], CI: [5.3, -4], DK: [55.7, 12.6], EG: [30, 31.2], ES: [40.4, -3.7],
  US: [40.7, -74], GR: [38, 23.7], HT: [18.5, -72.3], IN: [28.6, 77.2], IE: [53.3, -6.3], IL: [31.8, 35.2], IT: [41.9, 12.5], JP: [35.7, 139.7], LB: [33.9, 35.5], LU: [49.6, 6.1],
  MG: [-18.9, 47.5], ML: [12.6, -8], MA: [34, -6.8], MC: [43.7, 7.4], NO: [59.9, 10.8], NL: [52.4, 4.9], PL: [52.2, 21], PT: [38.7, -9.1], RO: [44.4, 26.1], GB: [51.5, -0.1],
  RU: [55.8, 37.6], SN: [14.7, -17.5], SE: [59.3, 18.1], CH: [46.9, 7.4], TN: [36.8, 10.2], TR: [39.9, 32.9], VN: [21, 105.8],
}
