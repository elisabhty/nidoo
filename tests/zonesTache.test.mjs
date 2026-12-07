import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { createRequire } from 'node:module'
import { buildSync } from 'esbuild'
import { createElement } from 'react'

const require = createRequire(import.meta.url)
const { outputFiles } = buildSync({
  entryPoints: ['src/components/zonesTache.tsx'],
  bundle: true, write: false, format: 'cjs', platform: 'node',
  packages: 'external', jsx: 'automatic',
})
const module = { exports: {} }
new Function('module', 'exports', 'require', outputFiles[0].text)(module, module.exports, require)
const { ZonesTache, rondDepuisTitre } = module.exports

test('les zones de coche et de modification sont des boutons indépendants', () => {
  const actions = []
  const rond = createElement('span')
  const cible = { current: null }
  const [cocher, modifier] = ZonesTache({
    titre: 'Acheter le gâteau', occupee: false, editing: false,
    coche: rond, children: 'Acheter le gâteau', cible,
    onCocher: e => actions.push(['cocher', e.currentTarget]),
    onModifier: () => actions.push(['modifier']),
  }).props.children
  assert.equal(cocher.type, 'button')
  assert.equal(modifier.type, 'button')
  assert.equal(cocher.props.children, rond)
  assert.equal(cocher.ref, cible)
  assert.equal(cocher.props['aria-label'], 'Cocher Acheter le gâteau')
  assert.equal(modifier.props['aria-label'], 'Modifier Acheter le gâteau')
  const bouton = { firstElementChild: rond }
  cocher.props.onClick({ currentTarget: bouton })
  modifier.props.onClick()
  assert.deepEqual(actions, [['cocher', bouton], ['modifier']])
})

test('les tâches occupées ne peuvent pas être cochées ni modifiées et le mode édition garde le texte passif', () => {
  const base = { titre: 'Tâche', fait: true, occupee: true, editing: false, coche: '✓', children: 'Tâche', onCocher() {}, onModifier() {} }
  const [check, edit] = ZonesTache(base).props.children
  assert.equal(check.props.disabled, true)
  assert.equal(edit.props.disabled, true)
  assert.equal(check.props['aria-label'], 'Décocher Tâche')
  const [checkEdition, titre] = ZonesTache({ ...base, editing: true, occupee: false }).props.children
  assert.equal(checkEdition.props.disabled, false)
  assert.equal(titre.type, 'div')
  assert.equal(titre.props.onClick, undefined)
})

test('le rebond cible la coche indépendante et conserve le repli du bouton unique des courses', () => {
  const rondTache = {}, rondCourse = {}
  const titre = {
    closest: selecteur => selecteur === '[data-ligne-tache]'
      ? { querySelector: s => s === '[data-coche-tache]' ? { firstElementChild: rondTache } : null }
      : { firstElementChild: rondCourse }
  }
  assert.equal(rondDepuisTitre(titre), rondTache)
  assert.equal(rondDepuisTitre({ closest: s => s === 'button' ? { firstElementChild: rondCourse } : null }), rondCourse)
})
