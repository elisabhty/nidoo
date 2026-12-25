import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { ilYA, libelle, distance } = await loadTs('src/lib/positions.ts')

test('il y a combien de temps', () => {
  const t = new Date(2026, 10, 21, 18, 0).getTime()
  const avant = (min) => new Date(t - min * 60000).toISOString()
  assert.equal(ilYA(avant(1), t), 'à l’instant')
  assert.equal(ilYA(avant(12), t), 'il y a 12 min')
  assert.equal(ilYA(avant(130), t), 'il y a 2 h')
  assert.equal(ilYA(new Date(2026, 10, 20, 21, 5).toISOString(), t), 'hier à 21:05')
  assert.match(ilYA(new Date(2026, 10, 12, 9, 0).toISOString(), t), /^le 12 nov/)
})

test('le lieu et la distance', () => {
  assert.equal(libelle({ lieu: 'Rue André Lalande', ville: 'Évry' }), 'Rue André Lalande, Évry')
  assert.equal(libelle({ lieu: null, ville: 'Annecy' }), 'Annecy')
  assert.equal(libelle({ lieu: 'Gare d’Annecy', ville: 'Annecy' }), 'Gare d’Annecy')
  // Annecy → Paris : environ 440 km
  const d = distance({ lat: 45.8992, lon: 6.1294 }, { lat: 48.8566, lon: 2.3522 })
  assert.ok(d > 430000 && d < 450000, String(d))
})

test('personne n’est suivi : l’appli n’envoie plus aucune position à la maison (Elisa, 25 déc.)', () => {
  const fichiers = readdirSync('src', { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f))
  for (const f of fichiers) {
    const code = readFileSync(`src/${f}`, 'utf8')
    assert.ok(!/position_partager|position_reglages|positionSuivre\(\{ oui: true/.test(code), f)
    assert.ok(!/Où sont mes proches\s?\?['"<`]/.test(code), `${f} : la page est partie`)
  }
})
