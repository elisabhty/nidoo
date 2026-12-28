// Les photos du Fil (Elisa, 28 déc.) : une photo en hauteur reste en grand, et sa place est réservée avant qu'elle arrive.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const garde = new Map([['nidoo.formes', JSON.stringify([['vieille.jpg', [900, 1200]], ['abimee.jpg', [0, 'x']], 'rien'])]])
globalThis.localStorage = { getItem: (k) => garde.get(k) ?? null, setItem: (k, v) => void garde.set(k, v) }
globalThis.window ??= globalThis
const { avecForme, formeDe, nomDePhoto, retenirForme } = await loadTs('src/lib/formePhoto.ts')

test('le chemin et le lien privé, même renouvelé, disent la même photo', () => {
  assert.equal(nomDePhoto('maison-1/abc.jpg'), 'abc.jpg')
  assert.equal(nomDePhoto('https://x.supabase.co/storage/v1/object/sign/moments/maison-1/abc.jpg?token=aaa.bbb/ccc'), 'abc.jpg')
  for (const sans of [null, undefined, '', 'data:image/jpeg;base64,/9j/4AAQ', 'blob:https://x/123']) assert.equal(nomDePhoto(sans), null)
})
test('une photo déjà vue garde sa place ; une mesure abîmée est ignorée', () => {
  assert.deepEqual(formeDe('m/vieille.jpg'), [900, 1200])
  assert.equal(formeDe('m/abimee.jpg'), null)
  assert.equal(formeDe('m/nouvelle.jpg'), null)
  retenirForme('https://x/m/nouvelle.jpg?token=1', [1200, 900])
  assert.deepEqual(formeDe('m/nouvelle.jpg'), [1200, 900])
  retenirForme('m/vide.jpg', [0, 0])
  assert.equal(formeDe('m/vide.jpg'), null)
})
test('les plus anciennes laissent la place', () => {
  let m = new Map()
  for (const n of ['a', 'b', 'c']) m = avecForme(m, n, [1, 1], 3)
  m = avecForme(m, 'a', [2, 1], 3)
  assert.deepEqual([...avecForme(m, 'd', [1, 1], 3).keys()], ['c', 'a', 'd'])
})
test('la place suit la forme de la photo, jamais un cadre fixe en largeur', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
  const regle = css.match(/\n\.fil-image-seule \{[^}]+\}/)?.[0] ?? ''
  assert.match(regle, /aspect-ratio: var\(--forme/)
  assert.match(regle, /width: min\([^;]*var\(--haut\) \* var\(--forme/)
})
