import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'

// Où est la maison, au premier lancement (l'audit international du 28 déc. : « 18h00 (17h00 à Guernsey) » à Brest, chez soi)
const BREST = { nom: 'Maison', lat: 48.39, lon: -4.49 }, PARIS = { nom: 'Maison', lat: 48.85, lon: 2.35 }
const jouer = (tz, deja, endroits) => {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', `import { loadTs } from './tests/loadTs.mjs'
const m = new Map(${JSON.stringify(deja ? [['nidoo.fuseau.maison', deja]] : [])}); globalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }
const M = await loadTs('src/lib/ouEstLaMaison.ts', { paquets: ['@photostructure/tz-lookup'] })
await M.retenirMaison(${JSON.stringify(endroits)}, undefined, new Date('2026-12-28T12:00Z'))
console.log(JSON.stringify(m.get('nidoo.fuseau.maison') ?? null))`], { env: { ...process.env, TZ: tz }, encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return JSON.parse(r.stdout.trim().split('\n').pop())
}
test('chez soi, la maison est à l’heure d’ici ; en voyage, à celle de son adresse', () => {
  assert.equal(jouer('Europe/Paris', null, [BREST]), 'Europe/Paris')
  assert.equal(jouer('Europe/Paris', null, []), 'Europe/Paris')
  assert.equal(jouer('Asia/Bangkok', null, [PARIS]), 'Europe/Paris')
  assert.equal(jouer('Asia/Bangkok', null, [{ nom: 'École', lat: 48.85, lon: 2.35 }]), 'Asia/Bangkok')
})
test('une maison mal placée avant se remet au bon endroit, un choix reste', () => {
  assert.equal(jouer('Europe/Paris', 'Europe/Guernsey', [BREST]), 'Europe/Paris')
  assert.equal(jouer('Asia/Bangkok', 'Europe/Guernsey', [BREST]), 'Europe/Paris')
  // « J'habite ici maintenant », dit à Bangkok ; puis de passage à Paris
  assert.equal(jouer('Europe/Paris', 'Asia/Bangkok', [BREST]), 'Asia/Bangkok')
  assert.equal(jouer('Asia/Bangkok', 'Europe/Paris', [PARIS]), 'Europe/Paris')
})
