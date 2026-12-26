import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { PARTIES, JOUETS, jouetA, luiA, lanceA, posesJouet, bonds, LANCE } = await loadTs('src/lib/jeuCompagnon.ts')
const CLIPS = JSON.parse(readFileSync('src/lib/clipsCompagnon.json', 'utf8'))
const ESPECES = ['chat', 'chien', 'lapin', 'renard', 'panda', 'koala', 'pingouin', 'hibou']
const duree = (e) => CLIPS[e].images / CLIPS[e].fps

test('chaque compagnon a sa partie, calée dans la durée de sa vidéo', () => {
  for (const e of ESPECES) {
    const p = PARTIES[e]
    assert.ok(p, e)
    for (const l of [p.lui.map((x) => x[0]), p.coups.map((c) => c.t), p.saut]) l.forEach((t, i) => assert.ok(t > (l[i - 1] ?? 0) && t < duree(e), `${e} : ${t}`))
    // il part de sa place et y revient, pour se rasseoir pile sur son dessin
    assert.equal(p.lui[0][1], 0, e)
    assert.equal(p.lui.at(-1)[1], 0, e)
    assert.ok(p.lui.at(-1)[0] <= duree(e) - 0.4, `${e} doit être revenu avant que sa vidéo s'efface`)
  }
})

test('il court vraiment après le jouet, et le jouet reste dans l’écran', () => {
  for (const e of ESPECES) {
    const p = PARTIES[e]
    assert.ok(Math.max(...p.lui.map((x) => Math.abs(x[1]))) >= 0.18, `${e} ne bouge presque pas`)
    for (let t = 0; t < duree(e); t += 0.02) {
      const { x, h } = jouetA(p, t)
      assert.ok(Math.abs(x) <= 1.02 && h >= 0 && h < 1, `${e} à ${t.toFixed(2)} s : ${x}, ${h}`)
      assert.ok(Math.abs(luiA(p, t)) < 0.5, e)
    }
    // il est du côté du jouet quand il lui donne le premier coup de patte
    assert.ok(Math.sign(luiA(p, p.coups[0].t + 0.05) || p.arrive) === Math.sign(p.arrive), e)
    // à la fin, le jouet attend à côté de lui, posé
    const f = jouetA(p, duree(e))
    assert.ok(Math.abs(f.x) > 0.55 && f.h === 0, `${e} : ${f.x}`)
  }
})

test('le jouet ne saute jamais d’un endroit à l’autre', () => {
  for (const e of ESPECES) {
    for (const cle of Object.keys(JOUETS)) {
      const l = posesJouet(e, cle, 'lance', LANCE), p = posesJouet(e, cle, 'partie', duree(e))
      for (const suite of [l, p]) for (let i = 1; i < suite.length; i++) assert.ok(Math.hypot(suite[i].x - suite[i - 1].x, suite[i].h - suite[i - 1].h) < 0.26, `${e}, ${cle}, image ${i}`)
      // de l'arrivée à la partie : même endroit, même hauteur, même penché (à un tour près)
      const a = l.at(-1), b = p[0]
      assert.ok(Math.abs(a.x - b.x) < 0.02 && Math.abs(a.h - b.h) < 0.03, `${e}, ${cle}`)
      assert.ok(Math.abs(((a.a - b.a + 540) % 360) - 180) < 14, `${e}, ${cle} : ${a.a} puis ${b.a}`)
      assert.equal(l[0].o, 0)
      assert.equal(p.at(-1).o, 1)
    }
  }
})

test('lancé, il arrive d’en bas, à côté de lui (jamais derrière)', () => {
  for (const e of ESPECES) {
    const p = PARTIES[e]
    assert.ok(lanceA(p, 0).h < -0.4)
    for (let t = 0; t <= LANCE; t += 0.02) assert.ok(Math.abs(lanceA(p, t).x) > 0.55, e)
  }
})

test('sans vidéo, son dessin fait le même chemin par bonds et retombe à sa place', () => {
  for (const e of ESPECES) {
    const b = bonds(e, duree(e))
    assert.ok(b.every((x) => x.y >= 0 && x.y < 0.5 && Math.abs(x.a) < 10), e)
    assert.ok(b.some((x) => x.y > 0.35), `${e} ne saute pas`)
    const f = b.at(-1)
    assert.deepEqual([f.x, f.y, f.a, f.sx, f.sy], [0, 0, 0, 1, 1], e)
  }
})
