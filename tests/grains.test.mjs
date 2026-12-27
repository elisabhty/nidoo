import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { grainDePhoto, grainEn, placeChoisie, placeGrain, placesDe, poserGrain, SANS_GRAIN } = await loadTs('src/lib/grains.ts')
const { ZONES } = await loadTs('src/lib/grainsZones.ts')
const { PERSOS } = await loadTs('src/lib/persos.ts')
const { encodeLook, lookOf } = await loadTs('src/lib/look.ts')
const { decrire } = await loadTs('src/lib/presentation.ts')
const { grainDe } = await loadTs('src/lib/lecture/grain.ts')
const { LES_RECETTES, platDe, photoDe } = await loadTs('src/lib/recettes.ts')

test('chaque figurine sait où porter un grain de beauté, et chaque place toute prête s’y pose', () => {
  for (const p of PERSOS) {
    assert.ok(ZONES[p.id], p.id)
    const places = placesDe(p)
    assert.ok(places.length >= 2, p.id)
    const vus = places.map((q, i) => {
      const pose = poserGrain(p, q.u, q.w), la = placeGrain(p, pose)
      assert.ok(la && la.x > 60 && la.x < 240 && la.y > 60 && la.y < 260, `${p.id} ${q.label}`)
      assert.equal(placeChoisie(p, pose), i + 1, `${p.id} ${q.label}`)
      return la
    })
    // la gauche à gauche, la droite à droite, et jamais deux places au même endroit
    assert.ok(vus[0].x < 150 && vus[1].x > 150, p.id)
    for (let a = 0; a < vus.length; a++) for (let b = 0; b < a; b++) assert.ok(Math.hypot(vus[a].x - vus[b].x, vus[a].y - vus[b].y) > 3, `${p.id} ${a} ${b}`)
  }
  assert.equal(placeChoisie(PERSOS[0], SANS_GRAIN), 0)
})
test('il se garde dans le personnage, suit quand on change de figurine, et se prend au doigt', () => {
  const p = PERSOS[2], pose = grainDePhoto(p, { u: 0.71, w: 0.66 }), look = { ...lookOf('perso:a0.k3'), ...pose }
  const relu = lookOf(encodeLook(look))
  assert.deepEqual([relu.M, relu.N], [pose.M, pose.N])
  assert.ok(encodeLook(look).length < 200)
  assert.doesNotMatch(encodeLook({ ...look, ...SANS_GRAIN }), /[MN]/)
  for (const q of PERSOS) assert.ok(placeGrain(q, relu).x > 150, q.id)
  const la = placeGrain(p, pose), encore = placeGrain(p, grainEn(p, la.x, la.y))
  assert.ok(Math.hypot(la.x - encore.x, la.y - encore.y) < 1.2)
  assert.equal(placeGrain(p, SANS_GRAIN), null)
})
test('il se dit gentiment', () => {
  assert.match(decrire({ cheveux: 'brun', grain: { u: 0.5, w: 0.7 } }), /ton charmant grain de beauté/)
})

// une peau dessinée (aucune vraie photo) : du grain, une joue plus éclairée que l'autre, des yeux et une bouche
function peau(taches, teint = [214, 168, 140], ecart = 130) {
  const w = 520, h = 620, d = new Uint8ClampedArray(w * h * 4), cx = 260, cy = 240
  let g = 7
  const alea = () => ((g = (g * 48271) % 2147483647) / 2147483647 - 0.5) * 7
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4, lum = 1 + ((x - cx) / w) * 0.16, n = alea()
    let c = teint.map((v) => v * lum + n)
    for (const [ox, oy, r, col] of [[cx - ecart / 2, cy, 17, [40, 25, 20]], [cx + ecart / 2, cy, 17, [40, 25, 20]], [cx, cy + ecart * 1.1, 26, [170, 80, 80]]]) if (Math.hypot(x - ox, (y - oy) * 1.6) < r) c = col
    for (const t of taches) {
      const [u, v, r, col, long] = t, q = Math.hypot((x - cx - u * ecart) / (long ?? 1), y - cy - v * ecart), a = Math.max(0, Math.min(1, (r - q) / 1.6 + 0.5))
      c = c.map((z, i) => z * (1 - a) + col[i] * a)
    }
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255
  }
  return { v: { w, h, d }, p: [[cx - ecart / 2, cy], [cx + ecart / 2, cy], [cx, cy + ecart * 0.6], [cx - 24, cy + ecart * 1.1], [cx + 24, cy + ecart * 1.1]] }
}
const BRUN = [92, 58, 44], cherche = (t, teint, ecart) => { const { v, p } = peau(t, teint, ecart); return grainDe(v, p) }
test('sur la photo : une petite tache brune et ronde, là où elle est', () => {
  for (const [u, v] of [[0.6, 0.72], [-0.55, 0.85], [0.35, 1.42], [-0.62, 0.62]]) {
    const g = cherche([[u, v, 5, BRUN]])
    assert.ok(g && Math.abs(g.u - u) < 0.04 && Math.abs(g.w - v / 1.1) < 0.05, `${u} ${v} ${JSON.stringify(g)}`)
  }
  // une peau foncée aussi
  assert.ok(cherche([[0.6, 0.72, 5, [44, 27, 20]]], [122, 82, 62]))
})
test('ni un bouton, ni un trait, ni des taches de rousseur, ni un visage trop petit', () => {
  assert.equal(cherche([]), null)
  assert.equal(cherche([[0.6, 0.72, 6, [206, 110, 100]]]), null, 'un bouton')
  assert.equal(cherche([[0.6, 0.72, 3, BRUN, 9]]), null, 'un pli')
  assert.equal(cherche([[0.6, 0.72, 4, BRUN], [0.45, 0.6, 4, BRUN], [0.7, 0.55, 4, BRUN], [-0.6, 0.7, 4, BRUN], [-0.45, 0.62, 4, BRUN], [-0.7, 0.55, 4, BRUN]]), null, 'des taches de rousseur')
  assert.equal(cherche([[0.6, 0.72, 2.4, BRUN]], undefined, 50), null, 'trop petit')
})

test('chaque recette a son plat en feutrine', () => {
  for (const r of LES_RECETTES) {
    assert.ok(existsSync(`public/${platDe(r).slice(2)}`), `${r.id} ${r.nom}`)
    assert.equal(photoDe(r), null)
  }
})
