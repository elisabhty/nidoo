import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { serieDe, gainDuJour, prochainPalier, joursDeSuite, etoilesAVenir } = await loadTs('src/lib/serie.ts')

// un samedi midi (5 déc. 2026)
const maintenant = new Date(2026, 11, 5, 12)
const il = (j, h = 10) => new Date(2026, 11, 5 - j, h).toISOString()

test('la série : les jours de suite, jusqu’à aujourd’hui ou jusqu’à hier (Elisa, 5 déc.)', () => {
  // aujourd'hui et les trois jours d'avant, puis un trou
  let s = serieDe([il(0), il(1), il(1, 20), il(2), il(3), il(5)], maintenant)
  assert.equal(s.jours, 4)
  assert.equal(s.aujourdhui, true)
  assert.equal(s.record, 4)
  // pas encore aujourd'hui : la série d'hier tient encore
  s = serieDe([il(1), il(2)], maintenant)
  assert.equal(s.jours, 2)
  assert.equal(s.aujourdhui, false)
  // un jour manqué : on repart
  s = serieDe([il(0), il(2), il(3), il(4)], maintenant)
  assert.equal(s.jours, 1)
  assert.equal(s.reprise, true)
  assert.equal(s.record, 3)
  // rien du tout
  s = serieDe([], maintenant)
  assert.equal(s.jours, 0)
  assert.equal(s.record, 0)
})

test('la semaine va du lundi au dimanche, aujourd’hui marqué', () => {
  const s = serieDe([il(0), il(4)], maintenant)
  assert.deepEqual(s.semaine.map((j) => j.lettre), ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'])
  assert.deepEqual(s.semaine.map((j) => j.fait), [false, true, false, false, false, true, false])
  assert.equal(s.semaine.findIndex((j) => j.ajd), 5)
  assert.equal(s.semaine[6].avenir, true)
})

test('l’étoile du jour grandit avec la série', () => {
  assert.deepEqual([1, 2, 3, 6, 7, 30].map(gainDuJour), [1, 1, 2, 2, 3, 3])
  assert.deepEqual(prochainPalier(1), { jours: 3, gain: 2 })
  assert.deepEqual(prochainPalier(4), { jours: 7, gain: 3 })
  assert.equal(prochainPalier(7), null)
  assert.equal(joursDeSuite(1), '1 jour de suite')
  assert.equal(joursDeSuite(5), '5 jours de suite')
})

test('les vidéos de Panda (la flamme du jour, la série complète) existent et se posent sur son dessin', async () => {
  const { readFileSync, existsSync } = await import('node:fs')
  const clips = JSON.parse(readFileSync(new URL('../src/lib/clipsPanda.json', import.meta.url)))
  for (const [nom, c] of Object.entries(clips)) {
    assert.ok(['jour', 'semaine', 'coucou', 'victoire', 'regal', 'anniv', 'bienvenue', 'minuteur', 'photo'].includes(nom), nom)
    assert.ok(existsSync(new URL(`../public/${c.src}`, import.meta.url)), c.src)
    // sa dernière image gardée à part (bon appétit : la toque et la cuillère)
    if (c.fin) assert.ok(existsSync(new URL(`../public/${c.fin}`, import.meta.url)), c.fin)
    const [l, t, w, h] = c.dessin
    assert.ok(w > 0.3 && w <= 1 && h > 0.3 && h <= 1 && l >= -0.01 && t >= -0.01 && l + w <= 1.01 && t + h <= 1.01, `${nom} : ${c.dessin}`)
    assert.ok(c.images > 24 && c.fps > 0, nom)
  }
})

test('l’étoile du prochain palier, posée sur son jour dans la semaine (Elisa, 8 déc.)', () => {
  // un mardi midi (8 déc. 2026) ; la semaine va du lundi 7 au dimanche 13
  const mardi = new Date(2026, 11, 8, 12)
  const avant = (j) => new Date(2026, 11, 8 - j, 10).toISOString()
  // aujourd'hui fait, 1 jour de suite : jeudi = 3 jours (+2) ; dimanche n'en serait qu'à 6
  let m = etoilesAVenir(serieDe([avant(0)], mardi))
  assert.deepEqual([...m], [['2026-12-10', 2]])
  // pas encore aujourd'hui, hier fait : aujourd'hui = 2, mercredi = 3 (+2), dimanche = 7 (+3)
  m = etoilesAVenir(serieDe([avant(1)], mardi))
  assert.deepEqual([...m], [['2026-12-09', 2], ['2026-12-13', 3]])
  // 5 jours de suite aujourd'hui compris : jeudi = 7 (+3)
  m = etoilesAVenir(serieDe([0, 1, 2, 3, 4].map(avant), mardi))
  assert.deepEqual([...m], [['2026-12-10', 3]])
  // pas encore aujourd'hui, 2 jours jusqu'à hier : aujourd'hui serait le 3e (+2), samedi le 7e (+3)
  m = etoilesAVenir(serieDe([1, 2].map(avant), mardi))
  assert.deepEqual([...m], [['2026-12-08', 2], ['2026-12-12', 3]])
  // déjà au plus haut : plus d'étoile à venir
  m = etoilesAVenir(serieDe([0, 1, 2, 3, 4, 5, 6, 7].map(avant), mardi))
  assert.equal(m.size, 0)
})
