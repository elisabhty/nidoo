import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

// Elisa, 27 déc. : « C'est très brouillon on dirait que c'est le même événement pour les 3 »
test('chaque événement a sa pastille date, ouverte ou repliée, titre d’abord', () => {
  const s = lire('src/components/agendaAccueil.tsx')
  assert.ok(s.includes('function PastilleDate'), 'pastille date')
  assert.ok(s.includes('<PastilleDate jour={at} signe={signe} />'), 'journée ouverte : pastille date')
  assert.ok(s.includes('<PastilleDate jour={jour} signe={signe} />'), 'journée repliée : même pastille')
  assert.ok(!s.includes('rdv-replie-quand'), 'plus de hiérarchie inversée sur les repliées')
  assert.ok(s.includes("[dansJours(at, maintenant), quand, repas]"), 'sous-titre ouverte : dans X jours, heure')
  assert.ok(s.includes("[loin ? longue.replace"), 'sous-titre repliée : dans X jours, heure')
})

test('l’en-tête ne répète plus la date du premier événement', () => {
  const s = lire('src/components/agendaAccueil.tsx')
  assert.ok(s.includes("{finie ? nom : 'À venir'}"), 'en-tête simplifié')
  assert.ok(s.includes('Voir tout'), 'voir tout gardé')
})

test('la pastille date est dans la DA et les lignes ont la même hauteur', () => {
  const s = lire('src/index.css')
  assert.ok(s.includes('.rdv-date {'), 'style pastille')
  assert.ok(s.includes('background: var(--color-teinte-doux)'), 'lavande DA')
  assert.ok(/\.rdv-replie \{[^}]*min-height: 66px/.test(s), 'repliée même hauteur que ouverte')
})
