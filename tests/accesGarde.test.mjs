import assert from 'node:assert/strict'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'
const m = await loadTs('src/lib/accesGarde.ts')
const cle = '00ff10a5'.repeat(6)

test('le secret revient tel quel, et seulement pour sa page', () => {
  const o = m.versOctets('planning', cle)
  assert.equal(o.length, 25) // (un identifiant de clé d'accès fait 64 octets au plus)
  assert.equal(m.depuisOctets('planning', o.buffer), cle)
  assert.equal(m.depuisOctets('fiche', o.buffer), null)
  for (const x of [null, undefined, new ArrayBuffer(0), new Uint8Array(24).buffer]) assert.equal(m.depuisOctets('planning', x), null)
})
test('on ne range qu’un vrai secret', async () => {
  for (const x of ['', 'abc', cle.toUpperCase(), cle + '00']) assert.equal(await m.garderAcces('fiche', x, 'Fiche'), 'souci')
})
test('les navigateurs qui oublient après une semaine : tous ceux de l’iPhone et de l’iPad, et Safari sur Mac', () => {
  const oui = ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/26.1 Mobile/15E148 Safari/604.1', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 CriOS/143.0 Mobile/15E148 Safari/604.1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.5 Safari/605.1.15']
  const non = ['Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/143.0 Safari/537.36', 'Mozilla/5.0 (Windows NT 10.0) Gecko/20100101 Firefox/146.0']
  for (const u of oui) assert.equal(m.navigateurOublie(u, 0), true, u)
  for (const u of non) assert.equal(m.navigateurOublie(u, 0), false, u)
  assert.equal(m.navigateurOublie(non[1], 5), true) // un iPad se présente comme un Mac, avec des doigts
})
test('le mot que chacun connaît : Face ID, Touch ID sur un iPhone à bouton, l’empreinte sur Android', () => {
  const mot = (ua, haut, doigts) => m.moyenDeReconnaitre(ua, haut, doigts).replace(/\u00a0/g, ' ')
  assert.equal(mot('iPhone', 844, 5), 'Face ID'); assert.equal(mot('iPhone', 667, 5), 'Touch ID')
  assert.equal(mot('Linux; Android 15', 900, 5), 'l’empreinte'); assert.equal(mot('Macintosh', 1100, 0), 'Touch ID'); assert.equal(mot('Macintosh', 1100, 5), 'Face ID ou Touch ID'); assert.equal(mot('Windows NT 10.0', 1080, 0), 'Windows Hello')
  assert.deepEqual([['iPhone', 5], ['Android', 5], ['Macintosh', 5], ['Macintosh', 0], ['Windows', 0]].map((x) => m.appareilDit(...x)), ['téléphone', 'téléphone', 'iPad', 'ordinateur', 'ordinateur'])
})
