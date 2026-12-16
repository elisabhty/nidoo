import assert from 'node:assert/strict'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

// La carte « Ce soir, on mange quoi ? » de la Maison, reliée à l'onglet « Repas » (Elisa, 15 déc.)
const { autrePlat, couvertsDu, joursDe, lundiDe, prochainRepas, ideesPourLaMaison, prochainsCreneaux, creneauEnClair, creneauEnDeux, repasAVenir, nombreDeRepas } = await loadTs('src/lib/menus.ts', { sansReact: true })
const { PREFS_DEFAUT, allergenesDe } = await loadTs('src/lib/cuisine.ts', { sansReact: true })
const a = (h, m = 0) => new Date(2026, 11, 15, h, m) // un mardi
const plat = (jour, repas, recette = 'Q01') => ({ id: jour + repas, family_id: 'f', jour, repas, recette, titre: null, ordre: 0, portions: null, batch: false, added_by: null })
const quand = (d, menus = []) => prochainRepas(d, menus).quand

test('le prochain repas suit l’heure : ce midi, ce soir, demain', () => {
  assert.equal(quand(a(11, 19)), 'ce midi')
  assert.equal(quand(a(13, 59)), 'ce midi')
  assert.equal(quand(a(14)), 'ce soir')
  assert.equal(quand(a(20, 59)), 'ce soir')
  assert.equal(quand(a(21)), 'demain midi')
  assert.equal(prochainRepas(a(21), []).jour, '2026-12-16')
})

test('le nombre de couverts d’un repas suit celui qu’on a choisi pour ses plats', () => {
  const pour = (portions, recette) => ({ ...plat('2026-12-17', 'soir', recette), portions })
  assert.equal(couvertsDu([pour(null)], 2), 2, 'rien de choisi : toute la maison')
  assert.equal(couvertsDu([pour(3)], 2), 3)
  assert.equal(couvertsDu([pour(3), pour(3, 'Q02')], 2), 3)
  assert.equal(couvertsDu([pour(null), pour(2, 'Q02')], 2), 2, 'toute la maison, ou le même nombre choisi')
  assert.equal(couvertsDu([pour(3), pour(null, 'Q02')], 2), null, 'des nombres différents : chaque plat dit le sien')
})

test('le repas déjà prévu dans la journée passe devant celui qui ne l’est pas (Elisa, 16 déc.)', () => {
  assert.equal(quand(a(11), [plat('2026-12-15', 'soir')]), 'ce soir')
  assert.equal(quand(a(11), [plat('2026-12-15', 'soir'), plat('2026-12-15', 'midi')]), 'ce midi')
  assert.equal(quand(a(15), [plat('2026-12-15', 'midi')]), 'ce soir')
  assert.equal(quand(a(22), [plat('2026-12-16', 'soir')]), 'demain soir')
  // en pleine nuit, celui de la journée qui commence
  assert.equal(quand(new Date(2026, 11, 16, 1, 33), [plat('2026-12-16', 'soir')]), 'ce soir')
  // le week-end aussi, même si la maison planifie ses midis
  assert.equal(quand(new Date(2026, 11, 19, 11), [plat('2026-12-19', 'soir')]), 'ce soir')
  // rien de prévu ce jour-là : une idée pour le premier repas, pas le menu du lendemain
  assert.equal(quand(a(11), [plat('2026-12-16', 'soir')]), 'ce midi')
})

test('les idées vont à la maison : ni allergie, ni plat déjà au menu, et pas la même midi et soir', () => {
  const soir = ideesPourLaMaison('2026-12-15', 'soir', PREFS_DEFAUT)
  const midi = ideesPourLaMaison('2026-12-15', 'midi', PREFS_DEFAUT)
  assert.notEqual(soir[0].id, midi[0].id)
  assert.equal(soir.length, midi.length)
  assert.ok(!ideesPourLaMaison('2026-12-15', 'soir', PREFS_DEFAUT, [soir[0].id]).some((r) => r.id === soir[0].id))
  const prefs = { ...PREFS_DEFAUT, fait: true, allergies: ['lait', 'gluten', 'oeufs'], regimes: ['vegetarien'] }
  for (const repas of ['midi', 'soir']) {
    const l = ideesPourLaMaison('2026-12-15', repas, prefs)
    assert.ok(l.length > 0)
    for (const r of l) assert.ok(!allergenesDe(r).some((x) => prefs.allergies.includes(x)), r.nom)
  }
})

test('« Changer » propose toujours un autre plat (Elisa, 15 déc.)', () => {
  const jours = joursDe(lundiDe(new Date(Date.now() + 7 * 86400000)))
  const m = { ...plat(jours[2], 'soir'), id: 'm' }
  const deux = { ...plat(jours[2], 'soir', 'Q02'), id: 'n', ordre: 1 }
  for (let i = 0; i < 60; i++) {
    const r = autrePlat(jours, [m, deux], m, ['equilibre'], PREFS_DEFAUT)
    assert.ok(r && r.id !== 'Q01' && r.id !== 'Q02', r?.nom)
  }
})

test('« On le mange quand ? » : les trois prochains repas', () => {
  const cases = (d) => prochainsCreneaux(d).map((c) => creneauEnDeux(c, d).join(' '))
  assert.deepEqual(cases(a(12, 15)), ['Aujourd’hui Midi', 'Ce soir Dîner', 'Demain Midi'])
  assert.deepEqual(cases(a(16)), ['Ce soir Dîner', 'Demain Midi', 'Demain Dîner'])
  assert.deepEqual(cases(a(22, 10)), ['Demain Midi', 'Demain Dîner', 'Jeudi Midi'])
  // le premier est toujours celui de la carte, quand la maison planifie ses midis
  for (const h of [8, 13, 14, 20, 21, 23]) assert.equal(creneauEnClair(prochainsCreneaux(a(h))[0], a(h)), quand(a(h)))
})

test('un repas se dit comme à l’oral', () => {
  const dit = (jour, repas) => creneauEnClair({ jour, repas }, a(12))
  assert.equal(dit('2026-12-15', 'soir'), 'ce soir')
  assert.equal(dit('2026-12-16', 'midi'), 'demain midi')
  assert.equal(dit('2026-12-21', 'soir'), 'lundi soir')
  assert.equal(dit('2026-12-22', 'midi'), 'mardi 22 midi')
})

test('les repas à venir : dans l’ordre, sans ceux d’avant, deux plats au même dîner n’en font qu’un', () => {
  const menus = [plat('2026-12-21', 'soir'), plat('2026-12-15', 'soir'), { ...plat('2026-12-15', 'soir', 'Q02'), id: 'b', ordre: 1 }, plat('2026-12-14', 'soir'), plat('2026-12-15', 'midi')]
  const cles = (d) => repasAVenir(menus, d).map((m) => `${m.jour.slice(8)} ${m.repas} ${m.ordre}`)
  assert.deepEqual(cles(a(12)), ['15 midi 0', '15 soir 0', '15 soir 1', '21 soir 0'])
  assert.deepEqual(cles(a(15)), ['15 soir 0', '15 soir 1', '21 soir 0'])
  assert.deepEqual(cles(a(22)), ['21 soir 0'])
  assert.equal(nombreDeRepas(repasAVenir(menus, a(12))), 3)
})
