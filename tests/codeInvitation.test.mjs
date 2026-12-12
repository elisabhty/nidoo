import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { normaliserCode } = await loadTs('src/lib/codeInvitation.ts')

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
