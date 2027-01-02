import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ideeDemandee } from '../src/lib/menuAccueil.ts'

const midi = '2027-01-02|midi', soir = '2027-01-02|soir', idees = ['a', 'b', 'c']

test('la carte vide ne montre aucune suggestion avant une demande explicite', () => {
  assert.equal(ideeDemandee(idees, null, midi), null)
  assert.equal(ideeDemandee(idees, { repas: midi, n: 0 }, midi), 'a')
  assert.equal(ideeDemandee(idees, { repas: midi, n: 1 }, midi), 'b')
  assert.equal(ideeDemandee(idees, { repas: midi, n: -1 }, midi), 'c')
  assert.equal(ideeDemandee(idees, { repas: midi, n: 3 }, midi), 'a')
  assert.equal(ideeDemandee(idees, { repas: midi, n: 0 }, soir), null)
  assert.equal(ideeDemandee(idees, { repas: midi, n: 0 }, '2027-01-03|midi'), null)
  assert.equal(ideeDemandee([], { repas: midi, n: 0 }, midi), null)
})

test('la Maison propose toujours midi et soir, état tiré du menu réel, et la demande ne l’écrit pas', () => {
  const source = readFileSync(new URL('../src/components/ceSoir.tsx', import.meta.url), 'utf8')
  assert.match(source, /\(\['midi', 'soir'\] as Repas\[\]\)\.map/)
  assert.match(source, /const prevu = platsDu\(menus, jour, creneau\)\.length > 0/)
  assert.match(source, /prevu \? 'Au menu' : 'Rien de prévu'/)
  assert.match(source, /useState<ChoixIdee \| null>\(null\)/)
  assert.match(source, /const generer = \(\) => \(tap\(\), setSens\(1\), setChoix/)
  assert.match(source, /onClick=\{generer\}.*Générer une idée/)
  assert.match(source, /onClick=\{\(e\) => mettreAuMenu\(r, e\.currentTarget\)\}/)
  assert.match(source, /const lundi = lundiDe\(maintenant\)/)
  assert.doesNotMatch(source, /ligneAutre/)
})

test('le lien pour choisir ou écrire un repas montre un chevron, comme Ma semaine', () => {
  const source = readFileSync(new URL('../src/components/ceSoir.tsx', import.meta.url), 'utf8')
  assert.match(source, /<span>Choisir ou écrire un repas<\/span><ChevronRight[^>]*aria-hidden="true"/)
})

test('le menu trois points et la fiche permettent de générer sans ajouter au menu', () => {
  const source = readFileSync(new URL('../src/components/ceSoir.tsx', import.meta.url), 'utf8')
  const fiche = readFileSync(new URL('../src/components/menus.tsx', import.meta.url), 'utf8')
  assert.match(source, /const peutGenerer = !plat && !passe && !erreur && idees.length > 0/)
  assert.match(source, /peutGenerer && \{ label: 'Générer une idée'.*go: demanderIdee/)
  assert.match(source, /idee=\{null\} generation=\{\{ disponible: peutGenerer/)
  assert.match(source, /onIdee=\{\(\) => \(fermer\(\), demanderIdee\(\)\)\}/)
  assert.match(fiche, /disabled=\{generation \? !generation.disponible : !idee\}/)
  assert.match(fiche, /generation \? 'Générer une idée'/)
})
