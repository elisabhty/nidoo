import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { normaliserCode, invitantDuTexte, lettresImpossibles } = await loadTs('src/lib/codeInvitation.ts')

test('Invitation saisie au clavier ou copiée avec espaces et tirets', () => {
  assert.equal(normaliserCode(''), '')
  assert.equal(normaliserCode('de'), 'DE')
  assert.equal(normaliserCode(' de-mo 42 '), 'DEMO42')
  assert.equal(normaliserCode('DEMO42x'), 'DEMO42')
})

test('Invitation par lien, message partagé ou les deux', () => {
  const message = 'Coucou ! Touche le lien pour nous rejoindre (ton code : abC123).'
  const lien = 'https://nidoo.test/?de=Ana%C3%AFs&code=abc123#accueil'
  assert.equal(normaliserCode(lien), 'ABC123')
  assert.equal(normaliserCode(message), 'ABC123')
  assert.equal(normaliserCode(message + '\n' + lien), 'ABC123')
})

test('Aucun code déduit d’une adresse sans code valide', () => {
  for (const texte of ['https://nidoo.test', 'https://nidoo.test/?code=123', 'https://nidoo.test/?code=abcdefg', 'https://??code=abcdef', 'https://nidoo.test/?code=!!!!']) {
    assert.equal(normaliserCode(texte), '')
  }
})

test('Une faute de frappe n’efface pas ce qui est déjà écrit', () => {
  assert.equal(normaliserCode('ABC.'), 'ABC')
  assert.equal(normaliserCode('ABCé'), 'ABCE')
  assert.equal(normaliserCode('AB C2 34'), 'ABC234')
})

test('Le message que Nidoo envoie se colle tel quel, même sans son lien', () => {
  const texte = 'Coucou ! Je t’invite à rejoindre notre maison « Notre petit cocon » sur Nidoo 🏡 Ouvre le lien ou utilise le code KM7RTX pour envoyer ta demande.'
  assert.equal(normaliserCode(texte), 'KM7RTX')
  assert.equal(normaliserCode(texte + '\nhttps://elisabhty.github.io/nidoo/?code=KM7RTX&de=Marie.'), 'KM7RTX')
  assert.equal(normaliserCode('Le code c’est KM7RTX !'), 'KM7RTX')
  assert.equal(normaliserCode('Tiens : KM7RTX, à tout de suite'), 'KM7RTX')
  assert.equal(normaliserCode('Coucou, on se voit dimanche ?'), '')
  assert.equal(invitantDuTexte('viens https://x.test/?code=KM7RTX&de=Ana%C3%AFs'), 'Anaïs')
})

test('Les lettres qui n’existent dans aucun code sont signalées', () => {
  assert.equal(lettresImpossibles('KM7RTX'), '')
  assert.match(lettresImpossibles('KM7RTO'), /« O »/)
  assert.match(lettresImpossibles('K10RTO'), /« 1 », ni « 0 », ni « O »/)
})
