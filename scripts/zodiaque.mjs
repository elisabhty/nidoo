// Les douze constellations du zodiaque, à plat, pour la page de l'anniversaire : tirées du vrai ciel (src/lib/ciel/etoiles.ts,
// Hipparcos et Stellarium), sans charger tout le ciel. node scripts/zodiaque.mjs
import { writeFileSync } from 'node:fs'
import { loadTs } from '../tests/loadTs.mjs'
const { CONSTELLATIONS, ETOILES } = await loadTs('src/lib/ciel/etoiles.ts')
const SIGNES = { Ari: 'Bélier', Tau: 'Taureau', Gem: 'Gémeaux', Cnc: 'Cancer', Leo: 'Lion', Vir: 'Vierge', Lib: 'Balance', Sco: 'Scorpion', Sgr: 'Sagittaire', Cap: 'Capricorne', Aqr: 'Verseau', Psc: 'Poissons' }
const eclat = new Map(); for (let i = 0; i < ETOILES.length; i += 4) eclat.set(`${ETOILES[i]},${ETOILES[i + 1]}`, ETOILES[i + 2])
let s = `// Écrit par scripts/zodiaque.mjs. Pour chaque signe : ses étoiles [x, y, taille] dans un cadre de 100 sur \`h\`, et les traits
// qui les relient (des suites de numéros d'étoiles).
export type Figure = { h: number; etoiles: readonly (readonly [number, number, number])[]; traits: readonly (readonly number[])[] }
export const ZODIAQUE: Record<string, Figure> = {\n`
for (const [id, nom] of Object.entries(SIGNES)) {
  const c = CONSTELLATIONS.find((x) => x.id === id), cles = [], traits = []
  for (const l of c.lignes) { const t = []; for (let i = 0; i < l.length; i += 2) { const k = `${l[i]},${l[i + 1]}`; if (!cles.includes(k)) cles.push(k); t.push(cles.indexOf(k)) } traits.push(t) }
  const p = cles.map((k) => k.split(',').map((v) => v / 100)); const r = Math.PI / 180
  const m = p.reduce((a, [ra, d]) => [a[0] + Math.cos(d * r) * Math.cos(ra * r), a[1] + Math.cos(d * r) * Math.sin(ra * r), a[2] + Math.sin(d * r)], [0, 0, 0]); const ra0 = Math.atan2(m[1], m[0]), d0 = Math.atan2(m[2], Math.hypot(m[0], m[1]))
  // projection à plat ; l'ascension croît vers la gauche, comme quand on lève les yeux
  let xy = p.map(([ra, d]) => { const a = ra * r - ra0, b = d * r, k = Math.sin(d0) * Math.sin(b) + Math.cos(d0) * Math.cos(b) * Math.cos(a); return [-Math.cos(b) * Math.sin(a) / k, -(Math.cos(d0) * Math.sin(b) - Math.sin(d0) * Math.cos(b) * Math.cos(a)) / k] })
  const t = (f) => [Math.min(...xy.map(f)), Math.max(...xy.map(f))]
  let [x0, x1] = t((v) => v[0]), [y0, y1] = t((v) => v[1])
  if ((y1 - y0) > (x1 - x0) * 1.05) { xy = xy.map(([x, y]) => [-y, x]);[x0, x1] = t((v) => v[0]);[y0, y1] = t((v) => v[1]) } // trop haute : couchée
  const e = 100 / (x1 - x0)
  s += `  ${nom}: { h: ${Math.round((y1 - y0) * e)}, etoiles: [${xy.map(([x, y], i) => `[${((x - x0) * e).toFixed(1)}, ${((y - y0) * e).toFixed(1)}, ${Math.max(1, Math.min(3, 3.4 - (eclat.get(cles[i]) ?? 40) / 17)).toFixed(1)}]`).join(', ')}], traits: ${JSON.stringify(traits)} },\n`
}
writeFileSync('src/lib/zodiaque.ts', s + '}\n')
