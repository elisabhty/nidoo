import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { instant, dureeTotale, nouveauDiaporama, INTRO, FONDU, FIN, MAX_PHOTOS, formatSelon, cadreReel, tirages, dureeDite } = await loadTs('src/lib/diaporama.ts')
const { rectangleCadre, placeCadre, partVisible } = await loadTs('src/lib/cadre.ts')

const photos = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, url: `u${i}` }))

test('un diaporama neuf : le titre de l’album, ses photos dans l’ordre, 30 au plus', () => {
  const d = nouveauDiaporama('a1', 'Vacances', photos(40))
  assert.equal(d.titre, 'Vacances')
  assert.equal(d.diapos.length, MAX_PHOTOS)
  assert.equal(d.diapos[0].id, 'p0')
  assert.deepEqual(d.diapos[0].cadre, { z: 1, x: 0, y: 0 })
  assert.equal(dureeTotale(d), INTRO + MAX_PHOTOS * 4 + FIN)
})

test('le temps du diaporama : le titre, les fondus, puis le fondu de la fin', () => {
  const d = { titre: 'Été', diapos: photos(3).map((p) => ({ ...p, cadre: { z: 1, x: 0, y: 0 } })), duree: 4 }
  assert.equal(instant(d, 1).titre, true)
  // juste après le titre : la première photo arrive en fondu par-dessus le titre
  const a = instant(d, INTRO + 0.3)
  assert.equal(a.i, 0)
  assert.equal(a.avant, -1)
  assert.ok(a.p > 0 && a.p < 1)
  // au milieu de la deuxième photo : elle seule
  const b = instant(d, INTRO + 4 + 2)
  assert.deepEqual([b.i, b.avant, b.p], [1, null, 1])
  // la troisième arrive en fondu sur la deuxième
  const c = instant(d, INTRO + 8 + FONDU / 2)
  assert.deepEqual([c.i, c.avant], [2, 1])
  assert.ok(Math.abs(c.p - 0.5) < 1e-9)
  // après la dernière : le fondu de la fin
  assert.ok(instant(d, INTRO + 12 + FIN / 2).fin > 0.4)
  // sans titre, la première photo est là tout de suite, sans fondu
  const s = instant({ ...d, titre: '  ' }, 0.1)
  assert.deepEqual([s.titre, s.i, s.avant], [false, 0, null])
})

test('le cadre : au centre, l’image remplit juste le cadre ; décalée ou zoomée, elle reste dedans', () => {
  // une photo 4000×3000 dans un cadre 16/10 : toute la largeur, une bande au milieu en hauteur
  const r = rectangleCadre(4000, 3000, 16 / 10, { z: 1, x: 0, y: 0 })
  assert.ok(Math.abs(r.sw - 4000) < 1e-6)
  assert.ok(Math.abs(r.sh - 2500) < 1e-6)
  assert.ok(Math.abs(r.sy - 250) < 1e-6)
  // poussée tout en haut (et plus loin encore) : on ne sort jamais de l'image
  const h = rectangleCadre(4000, 3000, 16 / 10, { z: 1, x: 0, y: 5 })
  assert.ok(Math.abs(h.sy) < 1e-6)
  // zoom ×2 : la moitié de la largeur, au centre
  const z = rectangleCadre(4000, 3000, 16 / 10, { z: 2, x: 0, y: 0 })
  assert.ok(Math.abs(z.sw - 2000) < 1e-6)
  assert.ok(Math.abs(z.sx - 1000) < 1e-6)
})

test('des photos surtout debout : un diaporama debout ; à égalité ou sans mesure, couché pour la télé (Elisa, 24 déc.)', () => {
  const debout = { w: 720, h: 1280 }, couche = { w: 1280, h: 720 }, carre = { w: 900, h: 900 }
  assert.equal(formatSelon([debout, debout, couche]), 'telephone'); assert.equal(formatSelon([debout, couche]), 'tele'); assert.equal(formatSelon([carre, carre, debout]), 'tele'); assert.equal(formatSelon([]), 'tele')
})

test('une photo qui perdrait plus d’un cinquième se montre entière, sauf cadrée à la main (Elisa, 26 déc.)', () => {
  const libre = { cadre: { z: 1, x: 0, y: 0 } }, tele = 16 / 9, telephone = 9 / 16
  const entiere = (x, w, h, r) => { const p = placeCadre(w, h, 1600, 1600 / r, cadreReel(x, w, h, r)); return p.w <= 1600.01 && p.h <= 1600.01 / r }
  // debout, carrée, ou d'iPhone couchée sur une télé : rien n'est coupé
  for (const [w, h] of [[3024, 4032], [1080, 1080], [4032, 3024]]) assert.ok(entiere(libre, w, h, tele), `${w}×${h}`)
  // d'iPhone debout sur un téléphone : un œil passait hors du cadre (l'expert design)
  assert.ok(entiere(libre, 3024, 4032, telephone))
  // une photo d'appareil (3/2) n'en perd que 16 % : elle remplit
  assert.deepEqual(cadreReel(libre, 6000, 4000, tele), libre.cadre)
  // cadrée à la main : on n'y touche pas
  assert.deepEqual(cadreReel({ ...libre, plein: true }, 3024, 4032, tele), libre.cadre)
  assert.deepEqual(cadreReel({ cadre: { z: 1, x: 0, y: 0.2 } }, 3024, 4032, tele), { z: 1, x: 0, y: 0.2 })
  // reculée pour la télé, puis le film passe debout : jamais plus petite qu'entière
  const z = partVisible(3024, 4032, tele)
  assert.equal(cadreReel({ cadre: { z, x: 0, y: 0 }, plein: true }, 3024, 4032, telephone).z, partVisible(3024, 4032, telephone))
})

test('le pêle-mêle de la fin : huit photos au plus, réparties, toutes posées avant la fin', () => {
  const d = (n, format = 'tele') => ({ format, diapos: photos(n).map((p) => ({ ...p, cadre: { z: 1, x: 0, y: 0 } })) })
  assert.deepEqual(tirages(d(3)).map((x) => x.diapo.id), ['p0', 'p1', 'p2'])
  const l = tirages(d(30, 'telephone'))
  assert.equal(l.length, 8)
  assert.deepEqual([l[0].diapo.id, l[7].diapo.id], ['p0', 'p29'])
  assert.equal(new Set(l.map((x) => x.diapo.id)).size, 8)
  assert.ok(l.at(-1).a + 1.5 < FIN)
  assert.equal(tirages(d(1)).length, 1)
})

test('la durée se dit « 28 s », puis « 1 min 05 »', () => {
  assert.deepEqual([27.5, 59.6, 60, 65, 123.5].map(dureeDite), ['28 s', '1 min', '1 min', '1 min 05', '2 min 04'])
})
