import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { loadTs } from './loadTs.mjs'

const { sha256, hexa, base64url, schemaGoogle, retourGoogle, adresseGoogle, codeDuRetour, souciConnexion } = await loadTs('src/lib/connexionRegles.ts')
const CLIENT = '123456-abc.apps.googleusercontent.com'

test('L’empreinte est la vraie, à toutes les longueurs', () => {
  for (const t of ['', 'abc', 'é'.repeat(40), ...Array.from({ length: 140 }, (_, i) => 'x'.repeat(i))]) {
    const juste = createHash('sha256').update(t).digest()
    assert.equal(hexa(sha256(t)), juste.toString('hex'))
    assert.equal(base64url(sha256(t)), juste.toString('base64url'))
  }
})

test('La demande à Google : l’identifiant à l’envers, la preuve et le nonce en empreinte', () => {
  assert.equal(schemaGoogle(CLIENT), 'com.googleusercontent.apps.123456-abc')
  const u = new URL(adresseGoogle({ client: CLIENT, nonce: 'n', verif: 'v', etat: 'e' }))
  assert.equal(u.host, 'accounts.google.com')
  assert.equal(u.searchParams.get('redirect_uri'), retourGoogle(CLIENT))
  assert.equal(u.searchParams.get('code_challenge'), createHash('sha256').update('v').digest('base64url'))
  assert.equal(u.searchParams.get('nonce'), createHash('sha256').update('n').digest('hex'))
  assert.ok(!u.href.includes('verif'))
})

test('Le retour de Google : le code, un refus, un retour qui n’est pas le nôtre', () => {
  const r = retourGoogle(CLIENT)
  assert.equal(codeDuRetour(`${r}?state=e&code=4%2F0Ab&scope=email`, 'e'), '4/0Ab')
  assert.equal(codeDuRetour(`${r}?error=access_denied&state=e`, 'e'), null)
  assert.throws(() => codeDuRetour(`${r}?state=autre&code=4`, 'e'))
  assert.throws(() => codeDuRetour(r, 'e'))
})

test('Chaque souci a sa phrase', () => {
  assert.match(souciConnexion(new Error('CONNEXION_FERMEE'), 'google', true), /Google n’est pas encore activée.*Passer pour le test/)
  assert.doesNotMatch(souciConnexion(new Error('CONNEXION_FERMEE'), 'google'), /test/)
  assert.match(souciConnexion({ code: 'identity_already_exists', message: 'Identity is already linked to another user' }, 'apple'), /autre maison/)
  assert.match(souciConnexion({ code: 'manual_linking_disabled', message: 'Manual linking is disabled' }, 'apple'), /pas encore activée/)
  assert.match(souciConnexion(new TypeError('Load failed: network'), 'apple'), /connexion/)
  assert.match(souciConnexion(new Error('?'), 'apple'), /Réessaie/)
})
