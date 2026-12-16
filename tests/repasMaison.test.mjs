import assert from 'node:assert/strict'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

// La carte « Ce soir, on mange quoi ? » de la Maison, reliée à l'onglet « Repas » (Elisa, 15 déc.)
const { autrePlat, couvertsDu, joursDe, lundiDe, prochainRepas, ideesPourLaMaison, creneauEnClair, etatDuJour, repasAMontrer, etatCourses, ideesDuGenre, recetteDe } = await loadTs('src/lib/menus.ts', { sansReact: true })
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

test('un repas se dit comme à l’oral', () => {
  const dit = (jour, repas) => creneauEnClair({ jour, repas }, a(12))
  assert.equal(dit('2026-12-15', 'soir'), 'ce soir')
  assert.equal(dit('2026-12-16', 'midi'), 'demain midi')
  assert.equal(dit('2026-12-21', 'soir'), 'lundi soir')
  assert.equal(dit('2026-12-22', 'midi'), 'mardi 22 midi')
})

test('le point sous le jour : rien, prévu, cuisiné (Elisa, 16 déc.)', () => {
  const j = '2026-12-16'
  const fait = { ...plat(j, 'soir'), pret: true }
  assert.equal(etatDuJour([], j), 'vide')
  assert.equal(etatDuJour([plat(j, 'soir')], j), 'prevu')
  assert.equal(etatDuJour([fait], j), 'fait')
  assert.equal(etatDuJour([fait, plat(j, 'midi')], j), 'prevu', 'il reste un repas à faire')
  const resto = { ...plat(j, 'midi'), recette: null, titre: 'Resto' }
  assert.equal(etatDuJour([fait, resto], j), 'fait', 'un resto ne se cuisine pas')
  assert.equal(etatDuJour([resto], j), 'prevu')
  assert.equal(etatDuJour([fait], '2026-12-17'), 'vide')
})

test('toucher un jour montre le dîner, sauf s’il n’y a qu’un déjeuner', () => {
  const j = '2026-12-16'
  assert.equal(repasAMontrer([], j), 'soir')
  assert.equal(repasAMontrer([plat(j, 'midi')], j), 'midi')
  assert.equal(repasAMontrer([plat(j, 'midi'), plat(j, 'soir')], j), 'soir')
})

test('les courses d’un plat : à mettre, dans la liste, faites', () => {
  const plat = ['Spaghetti', 'Bœuf haché', 'Carotte', 'Oignon']
  const l = (noms, fait = false) => noms.map((nom) => ({ nom, fait }))
  assert.equal(etatCourses([], []), null)
  assert.equal(etatCourses(plat, []), 'a-mettre')
  assert.equal(etatCourses(plat, l(['Oignons'])), 'a-mettre', 'un oignon pour autre chose ne compte pas')
  assert.equal(etatCourses(plat, l(['Spaghetti', 'Oignons'])), 'dans-la-liste')
  assert.equal(etatCourses(plat, [...l(['Spaghetti', 'Carottes'], true), ...l(['Oignon'])]), 'dans-la-liste')
  assert.equal(etatCourses(plat, l(plat, true)), 'faites')
  // envoyées d'ici : ce qu'on a décoché, on l'a déjà ; et la liste a pu être vidée
  assert.equal(etatCourses(plat, l(['Oignon']), true), 'dans-la-liste')
  assert.equal(etatCourses(plat, [], true), 'faites')
})

test('« Remplacer » un dessert donne un dessert, une entrée une entrée, sans tourner en rond (Elisa, 16 déc.)', () => {
  const jours = joursDe(lundiDe(new Date(2026, 11, 16)))
  for (const cat of ['dessert', 'entree']) {
    const l = ideesDuGenre(cat, jours[2], PREFS_DEFAUT)
    assert.ok(l.length > 3 && l.every((r) => r.cat === cat && r.mois.includes(12)))
    const vus = new Set()
    let m = plat(jours[2], 'midi', l[0].id)
    for (let i = 0; i < l.length; i++) {
      vus.add(m.recette)
      const r = autrePlat(jours, [m, plat(jours[2], 'midi', 'Q27')], m, [], PREFS_DEFAUT)
      assert.equal(r.cat, cat)
      assert.notEqual(r.id, m.recette)
      m = { ...m, recette: r.id }
    }
    assert.equal(vus.size, l.length, 'toutes les idées y passent')
  }
})

test('un plat mijoté n’a plus un hot-dog pour image', () => {
  assert.equal(recetteDe(plat('2026-12-16', 'midi', 'Q27')).emoji, '🍲')
})
