import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
const { demandeWidget, VALABLE_MS } = await loadTs('src/lib/demandeWidget.ts')
const boite = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k) } }

test('la page arrêtée avec la mémoire de son onglet retrouve ce qu’on a touché (Elisa, 31 déc.)', () => {
  const telephone = boite()
  let t = 1000
  demandeWidget(() => [telephone, boite()], () => t).garder('attention/ely')
  t += 9000
  const apres = demandeWidget(() => [telephone, boite()], () => t)
  assert.equal(apres.recente(), 'attention/ely')
  // reprise, elle garde son âge : elle ne revient pas sans fin
  apres.garder('attention/ely')
  t += VALABLE_MS - 9000
  assert.equal(demandeWidget(() => [telephone, boite()], () => t).recente(), null)
})

test('servie, trop vieille ou dans le futur : l’icône de l’appli n’ouvre que l’accueil', () => {
  const telephone = boite()
  let t = 50000
  const d = demandeWidget(() => [telephone], () => t)
  d.garder('humeur'); d.oublier()
  assert.equal(d.recente(), null)
  d.garder('humeur'); t += VALABLE_MS
  assert.equal(d.recente(), null)
  t -= VALABLE_MS + 5
  assert.equal(d.recente(), null)
})

test('un nouveau toucher remplace l’ancien, et le même toucher repart à neuf', () => {
  const telephone = boite()
  let t = 0
  const d = demandeWidget(() => [telephone], () => t)
  d.garder('attention/a'); t = 20000; d.garder('attention/a'); t = 45000
  assert.equal(d.recente(), 'attention/a')
  d.garder('attention/b')
  assert.equal(d.recente(), 'attention/b')
})

test('un stockage plein, interdit ou abîmé n’empêche pas l’autre', () => {
  const casse = { getItem: () => '{', setItem() { throw new Error('plein') }, removeItem() { throw new Error('non') } }
  const bonne = boite()
  const d = demandeWidget(() => [casse, bonne], () => 10)
  d.garder('agenda')
  assert.equal(d.recente(), 'agenda')
  d.oublier()
  assert.equal(d.recente(), null)
  assert.equal(demandeWidget(() => { throw new Error('interdit') }).recente(), null)
})

test('Nidoo rouvert par son icône ne relit pas ce que le téléphone avait gardé', () => {
  const telephone = boite(), onglet = boite()
  demandeWidget(() => [telephone, onglet], () => 10).garder('attention/papa')
  assert.equal(demandeWidget(() => [telephone, boite()], () => 20, () => [boite()]).recente(), null)
  assert.equal(demandeWidget(() => [telephone, onglet], () => 20, () => [onglet]).recente(), 'attention/papa')
})
