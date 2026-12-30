import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { anniversaireAujourdhui, fanions, joursDeFete } = await loadTs('src/lib/feteMaison.ts')

const evt = (kind, d) => ({ id: 'e', kind, title: 'x', starts_at: d.toISOString(), all_day: true, yearly: true })

test('la maison fait la fête le jour d’un anniversaire', () => {
  const m = new Date(2026, 11, 4, 9)
  assert.equal(anniversaireAujourdhui([evt('anniversaire', new Date(2015, 11, 4))], null, m), true)
  assert.equal(anniversaireAujourdhui([evt('anniversaire', new Date(2015, 11, 5))], null, m), false)
  assert.equal(anniversaireAujourdhui([evt('repas', new Date(2026, 11, 4))], null, m), false, 'un repas ce jour-là n’est pas une fête')
  assert.equal(anniversaireAujourdhui([{ ...evt('anniversaire', new Date(2015, 11, 4)), yearly: false }], null, m), true)
  assert.equal(anniversaireAujourdhui([], '12-04', m), true, 'mon anniversaire, retenu sur le téléphone')
  assert.equal(anniversaireAujourdhui([], '12-05', m), false)
})

test('les fanions laissent la place aux photos', () => {
  const xs = fanions([25, 50, 75])
  assert.ok(xs.length > 4)
  for (const x of xs) for (const p of [25, 50, 75]) assert.ok(Math.abs(x - p) >= 7.5)
  assert.equal(fanions([]).length, 16)
})

test('les jours de fête qui viennent, pour le widget', () => {
  const m = new Date(2026, 11, 28, 9)
  assert.deepEqual(joursDeFete([evt('anniversaire', new Date(2015, 11, 28)), evt('anniversaire', new Date(2019, 0, 12)), evt('repas', new Date(2027, 0, 5)), evt('anniversaire', new Date(2012, 5, 1))], '01-20', m), ['2026-12-28', '2027-01-12', '2027-01-20'])
})
