import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
const { quandListe } = await loadTs('src/lib/util.ts')

const auj = new Date(); auj.setHours(0, 0, 0, 0)
const dans = (j, h = 0) => new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() + j, h)
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const dit = (j, h, e = {}, o = {}) => quandListe({ kind: 'sortie', starts_at: dans(j, h).toISOString(), yearly: false, all_day: !h, ...e }, dans(j, h), { auj, premier: true, ...o }).replace(/\u00a0/g, ' ')

test('une seule ligne : dans combien de temps, à la place de la date', () => {
  assert.equal(dit(0, 15), 'Aujourd’hui · 15h00')
  assert.equal(dit(1, 10), 'Demain · 10h00')
  assert.equal(dit(8, 16), 'Dans 8 jours · 16h00')
  assert.equal(dit(60), 'Dans 60 jours')
  assert.equal(dit(61), dans(61).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }))
  assert.equal(dit(8, 16, { weekly: true }), `Dans 8 jours · 16h00 · Tous les ${dans(8).toLocaleDateString('fr-FR', { weekday: 'long' })}s`)
  assert.equal(dit(8, 0, { yearly: true }), 'Dans 8 jours · chaque année')
})

test('le deuxième du même jour ne redit pas le jour', () => {
  assert.equal(dit(8, 12, {}, { premier: false }), '12h00')
  assert.equal(dit(8, 0, {}, { premier: false }), 'Toute la journée')
})

test('plusieurs jours : les deux dates restent', () => {
  assert.match(dit(10, 0, { ends_on: iso(dans(12)) }), /^Du .+ au .+ · dans 10 jours$/)
  assert.match(dit(-1, 0, { ends_on: iso(dans(1)) }), /^En ce moment · Du .+ au .+$/)
  assert.match(dit(3, 0, { ends_on: iso(dans(4)) }), /^Du [^·]+ au [^·]+$/)
})

test('un anniversaire', () => {
  const a = { kind: 'anniversaire', yearly: true }
  assert.equal(dit(0, 0, a), 'Aujourd’hui 🎉')
  assert.equal(dit(25, 0, a), 'Dans 25 jours')
  assert.equal(dit(45, 0, a), dans(45).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }))
  // le filtre Anniversaires n'a pas le mois en titre : la date reste devant
  assert.match(dit(25, 0, a, { date: true }), /^\d+(er)? \S+( \d{4})? · dans 25 jours$/)
  assert.match(dit(45, 0, a, { date: true }), /^\d+(er)? \S+( \d{4})?$/)
})
