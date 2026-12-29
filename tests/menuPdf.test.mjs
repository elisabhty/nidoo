// Le menu de la semaine en PDF (Elisa, 29 déc.) : les mêmes plats que dans l'appli, dans l'ordre où on les mange
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { semainePdf } = await loadTs('src/lib/menuPdf.ts', { sansReact: true }), { joursDe } = await loadTs('src/lib/menus.ts', { sansReact: true })
const jours = joursDe(new Date(2026, 11, 28))
let n = 0
const m = (jour, repas, recette, titre = null) => ({ id: `m${++n}`, family_id: 'f', jour, repas, recette, titre, ordre: n, portions: null, batch: false, added_by: null })

test('sept jours, du lundi au dimanche, même à cheval sur deux années', () => {
  const s = semainePdf(jours, [])
  assert.deepEqual(s.map((j) => `${j.nom} ${j.n}`), ['Lundi 28', 'Mardi 29', 'Mercredi 30', 'Jeudi 31', 'Vendredi 1', 'Samedi 2', 'Dimanche 3'])
  assert.ok(s.every((j) => j.midi === null && j.soir === null))
})
test('chaque plat à son jour et à son repas, le plat principal en grand, le reste dans l’ordre', () => {
  const s = semainePdf(jours, [m('2026-12-29', 'soir', 'D03'), m('2026-12-29', 'soir', 'Q02'), m('2026-12-29', 'soir', 'E08'), m('2026-12-31', 'midi', null, 'Chez mamie'), m('2026-12-27', 'soir', 'Q01')])
  assert.equal(s[1].soir.plat.nom, 'Carbonara')
  assert.deepEqual(s[1].soir.avec.map((a) => `${a.mot} ${a.nom}`), ['Entrée Œufs mimosa', 'Dessert Gâteau au chocolat'])
  assert.equal(s[3].midi.plat.nom, 'Chez mamie')
  // un plat d'une autre semaine n'y est pas
  assert.equal(s.flatMap((j) => [j.midi, j.soir]).filter(Boolean).length, 2)
})
test('le plat du bébé se dit, à côté du plat ou tout seul', () => {
  const s = semainePdf(jours, [m('2026-12-30', 'soir', 'DV09'), m('2026-12-30', 'soir', 'W01'), m('2026-12-30', 'midi', 'DV09')])
  assert.equal(s[2].soir.plat.nom, 'Couscous poulet-merguez')
  assert.deepEqual(s[2].soir.avec, [{ mot: 'Pour bébé', nom: 'Purée de lentilles corail et patate douce' }])
  assert.equal(s[2].midi.bebe, true)
  assert.equal(s[2].soir.bebe, false)
})
test('une allergie de la maison se lit sur le repas, même si elle est dans le dessert, et jamais à qui elle est', () => {
  const s = semainePdf(jours, [m('2026-12-29', 'soir', 'W01'), m('2026-12-29', 'soir', 'D03'), m('2026-12-30', 'midi', null, 'Gratin de crevettes'), m('2026-12-30', 'soir', 'W01')], ['oeufs', 'crustaces'])
  assert.deepEqual(s[1].soir.contient, ['œufs'])
  assert.deepEqual(s[2].midi.contient, ['crustacés'])
  assert.deepEqual(s[2].soir.contient, [])
  // sans allergie notée, rien
  assert.deepEqual(semainePdf(jours, [m('2026-12-29', 'soir', 'D03')])[1].soir.contient, [])
})
test('la page Repas a son bouton, et ne fait pas la feuille sans connaître les allergies', () => {
  const p = readFileSync(new URL('../src/components/menus.tsx', import.meta.url), 'utf8')
  assert.match(p, /k: 'pdf', label: 'PDF'/)
  assert.match(p, /const exporter = async \(\) => \{[^}]*if \(pasEncore\(\)\) return/)
})
