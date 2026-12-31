import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readdirSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const S = await loadTs('src/lib/sonsDoux.ts')
const dossier = new URL('../public/sons/nuit/', import.meta.url)

test('dix sons, chacun avec son nom, et un fichier par son', () => {
  assert.equal(S.SONS_NUIT.length, 10)
  assert.equal(new Set(S.SONS_NUIT.map((s) => s.nom)).size, 10)
  assert.deepEqual(readdirSync(dossier).sort(), S.SONS_NUIT.map((s) => `${s.id}.mp3`).sort())
})

/** La durée d'un MP3 à débit constant : ses trames, comptées une à une. */
function dureeMp3(o) {
  const DEBITS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], HZ = [44100, 48000, 32000]
  let i = o.toString('latin1', 0, 3) === 'ID3' ? 10 + ((o[6] << 21) | (o[7] << 14) | (o[8] << 7) | o[9]) : 0, n = 0, hz = 0
  while (i + 4 < o.length && o[i] === 0xff && (o[i + 1] & 0xfe) === 0xfa) {
    hz = HZ[(o[i + 2] >> 2) & 3]
    i += Math.floor((144000 * DEBITS[o[i + 2] >> 4]) / hz) + ((o[i + 2] >> 1) & 1)
    n++
  }
  return (n * 1152) / hz
}
test('chaque fichier contient toute sa boucle et déborde des deux côtés (sinon un blanc à chaque tour)', () => {
  for (const s of S.SONS_NUIT) {
    const d = dureeMp3(readFileSync(new URL(`${s.id}.mp3`, dossier)))
    assert.ok(d >= s.boucle + 2 * S.MARGE - 0.01 && d < s.boucle + 2 * S.MARGE + 0.2, `${s.id} : ${d} s pour une boucle de ${s.boucle} s`)
  }
})

test('le son s’éteint toujours, et doucement', () => {
  assert.ok(Math.max(...S.MINUTES) <= 60)
  assert.equal(S.volumeA(1800), 1)
  assert.equal(S.volumeA(S.FONDU / 2), 0.5)
  assert.equal(S.volumeA(0), 0)
  assert.equal(S.direReste(1800), 'Encore 30 min')
  assert.equal(S.direReste(1741), 'Encore 30 min')
  assert.equal(S.direReste(91), 'Encore 2 min')
  assert.equal(S.direReste(60), 'Il s’éteint doucement')
})

test('on change de son sans repartir pour un tour, sauf à la toute fin', () => {
  assert.equal(S.duree(0, 30), 1800)
  assert.equal(S.duree(1200.4, 30), 1200)
  assert.equal(S.duree(120, 15), 900)
})

test('un son livré par l’iPhone sans statut (0) est bien arrivé ; absent ou vide, non (31 déc.)', async () => {
  const { octetsSon } = await loadTs('src/lib/octetsSon.ts')
  const avant = globalThis.fetch
  const rep = (ok, status, n) => { globalThis.fetch = async () => ({ ok, status, arrayBuffer: async () => new ArrayBuffer(n) }) }
  try {
    rep(false, 0, 8); assert.equal((await octetsSon('x')).byteLength, 8)
    rep(true, 200, 8); assert.equal((await octetsSon('x')).byteLength, 8)
    rep(false, 404, 8); await assert.rejects(octetsSon('x'))
    rep(false, 0, 0); await assert.rejects(octetsSon('x'))
  } finally { globalThis.fetch = avant }
})
