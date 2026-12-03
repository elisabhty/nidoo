import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { CATALOGUE, widgetsDe, taillesTexte } = await loadTs('src/lib/catalogueWidgets.ts')

test('les 14 widgets de l’appli iPhone, chacun avec au moins une taille', () => {
  assert.equal(CATALOGUE.length, 14)
  assert.equal(new Set(CATALOGUE.map((w) => w.kind)).size, 14)
  for (const w of CATALOGUE) assert.ok(w.tailles.length > 0, w.kind)
})

test('le filtre par taille', () => {
  assert.equal(widgetsDe('tous').length, 14)
  assert.deepEqual(widgetsDe('petit').map((w) => w.nom), ['Notre maison', 'Bisou express', 'Où sont mes proches ?', 'Prochaines dates', 'Notre compagnon'])
  assert.ok(widgetsDe('grand').every((w) => w.tailles.includes('grand')))
  assert.equal(taillesTexte(CATALOGUE.find((w) => w.kind === 'NidooDates')), 'Petit · Moyen · Écran verrouillé')
})
