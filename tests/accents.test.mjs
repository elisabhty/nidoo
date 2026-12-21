import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
const { accentuer } = await loadTs('src/lib/accents.ts')

test('les accents courants des imports TikTok et Instagram reviennent, la casse gardée', () => {
  assert.equal(accentuer('Marche de Noel de La Villette'), 'Marché de Noël de La Villette')
  assert.equal(accentuer('211 avenue Jean-Jaures, Paris 19e'), '211 avenue Jean-Jaurès, Paris 19e')
  assert.equal(accentuer('MARCHE DE NOEL'), 'MARCHÉ DE NOËL')
  assert.equal(accentuer('Creperie du Chateau'), 'Crêperie du Château')
  assert.equal(accentuer('Musee d’Orsay'), 'Musée d’Orsay')
  assert.equal(accentuer('Saint-Germain-des-Pres'), 'Saint-Germain-des-Prés')
})

test('rien ne change quand le mot est ambigu ou déjà juste', () => {
  for (const t of ['On marche le long du canal', 'Le Petit Cambodge', 'Marché de Noël', 'Five Guys', 'Big Mamma', 'La cote du resto', 'pres de chez moi', '']) {
    assert.equal(accentuer(t), t, t)
  }
})
