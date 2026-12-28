// Les widgets, le 28 décembre : relus tous ensemble, lisibles l'iPhone posé en charge
// (StandBy), et plus de rendez-vous ni de repas passés.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const W = 'ios/App/NidooWidgets/', lire = (f) => readFileSync(f, 'utf8')

test('un proche a fait quelque chose, ou on quitte l’appli : nuits, budget et deux maisons sont relus aussi', () => {
  const f = lire('ios/App/Partage/Fraicheur.swift')
  assert.match(f, /async let autres = actualiserLesAutres\(\)/)
  for (const m of ['NuitsMemoire', 'DeuxMemoire', 'BudgetMemoire', 'MoisMemoire']) assert.ok(f.includes(`${m}.etat != `) || f.includes(`${m}.actualiser() != `), m)
  assert.match(f, /getCurrentConfigurations/, 'seulement ceux qui sont posés')
})

test('en petit, rien n’est écrit en foncé directement sur le fond (StandBy l’enlève)', () => {
  const dates = lire(W + 'VuesOrganisation.swift'), petit = dates.slice(dates.indexOf('private func petit(_ d: Etat.Jour'), dates.indexOf('/// Une seule date à venir'))
  assert.ok(petit.includes('Theme.texte)') && !/Theme\.(encre|brume)\b/.test(petit))
  assert.match(lire(W + 'VuesTendresse.swift'), /Text\("Humeur"\)[^\n]*Theme\.texte\)/)
  assert.match(lire(W + 'VuesUrgences.swift'), /Text\("Qui appeler \?"\)[^\n]*Theme\.texteDoux\)/)
  assert.match(lire(W + 'Theme.swift'), /!fondVisible && rendu == \.fullColor && !famille\.surEcranVerrouille/)
})

test('un rendez-vous passé depuis trois heures et le repas du soir après 22 h laissent la place aux suivants', () => {
  const m = lire(W + 'Modeles.swift')
  assert.match(m, /debut\.addingTimeInterval\(3 \* 3600\)/)
  assert.match(m, /repasPasse = \["midi": 14, "soir": 22\]/)
  assert.match(lire(W + 'Donnees.swift'), /instants \+= base\.etat\?\.passages\(maintenant\)/, 'à l’heure dite, sans attendre une relecture')
})
