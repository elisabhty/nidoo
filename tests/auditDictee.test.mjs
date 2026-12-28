// L'audit du 28 déc. : ce qui se perdait en parlant (l'heure, le seizième article, une correction à la main).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const { ecrireEnParlant, suiteListe } = await loadTs('src/lib/ponctuation.ts')
const { jourDeLHeure } = await loadTs('src/lib/ajoutTache.ts')
const { lirePhrase, phraseComprise } = await loadTs('src/lib/phrase.ts')
const { premierMot, heureDe } = await loadTs('src/lib/premierMot.ts')
const { articlesEcrits } = await loadTs('src/lib/courses.ts')
const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

/** Un champ : l'appli y pose une valeur sans bruit, le clavier le dit. */
const champ = (value = '') => { const c = new EventTarget(); c.value = value; return Object.assign(c, { taper: (t) => { c.value = t; c.dispatchEvent(new Event('input')) } }) }

test('on parle : le champ se remplit, à la suite de ce qui était écrit', () => {
  const c = champ('On se relaie'), v = ecrireEnParlant(c)
  assert.equal(v.entendre('le lundi'), 'On se relaie le lundi')
  assert.equal(v.entendre('le lundi à 18 h'), 'On se relaie le lundi à 18 h')
  assert.equal(v.corrige, false)
})

test('on corrige pendant l’écoute : la correction reste, et la suite s’y ajoute', () => {
  const c = champ(), v = ecrireEnParlant(c)
  c.value = v.entendre('Dentiste')
  c.taper('Dentiste de Léa')
  assert.equal(v.entendre('Dentiste'), null, 'rien de neuf : on ne touche pas au champ')
  assert.equal(v.entendre('Dentiste ?'), null, 'une ponctuation n’est pas un mot')
  assert.equal(v.entendre('Dentiste demain'), 'Dentiste de Léa demain')
  c.taper('Dentiste de Léa mardi')
  assert.equal(v.entendre('Dentiste demain à 9 h'), 'Dentiste de Léa mardi à 9 h')
  assert.equal(v.corrige, true)
  assert.equal(v.texte, 'Dentiste de Léa mardi à 9 h')
})

test('tout effacé pendant l’écoute : seuls les mots d’après s’écrivent ; l’écoute finie, le champ est libre', () => {
  const c = champ(), v = ecrireEnParlant(c, suiteListe)
  c.value = v.entendre('Yaourt')
  c.taper('')
  assert.equal(v.entendre('Yaourt du lait'), 'du lait')
  v.fin()
  c.taper('Pain')
  assert.equal(v.texte, 'du lait')
})

test('dix-huit articles dictés d’un coup : dix-huit lignes', () => {
  const dits = 'du lait, des œufs, du beurre, du pain, des pommes, des poires, du riz, des pâtes, du sel, du sucre, de la farine, du thé, du café, du miel, du fromage, du jambon, des tomates, des carottes'
  assert.equal(articlesEcrits(dits, true).length, 18)
  assert.doesNotMatch(lire('src/screens/Organize.tsx'), /morceaux\.slice\(/, 'plus de limite silencieuse')
})

test('« Aller à la pharmacie demain à 18 h » : la tâche garde son heure, et la maison le redit', () => {
  const lundi = new Date(2026, 11, 28, 15)
  const p = lirePhrase('Aller à la pharmacie demain à 18 h', { membres: [], moi: 'm', repete: true, heures: 'dites' }, 'tache')
  assert.deepEqual([p.titre, p.heure], ['Aller à la pharmacie', '18:00'])
  assert.equal(phraseComprise({ ...p, jour: '2026-12-29' }, () => '', 'tache', lundi, true), 'Demain à 18h00')
  assert.equal(phraseComprise({ ...p, jour: '2026-12-29' }, () => '', 'tache', lundi), 'Demain', 'ailleurs, l’heure d’une tâche a déjà sa ligne')
  // une heure sans jour : aujourd'hui, ou demain si elle est passée
  assert.equal(jourDeLHeure('20:00', lundi), '2026-12-28')
  assert.equal(jourDeLHeure('08:00', lundi), '2026-12-29')
  // la première notification promet la bonne heure
  assert.deepEqual([heureDe('18:00'), heureDe('08:30')], ['18\u00a0h', '8\u00a0h\u00a030'])
  assert.equal(premierMot({ titre: 'Aller à la pharmacie', jour: '2026-12-29', heure: '18:00' }, lundi).texte, 'Je te rappellerai d’aller à la pharmacie demain à 18\u00a0h.')
  assert.match(premierMot({ titre: 'Aller à la pharmacie', jour: '2026-12-28', heure: '18:00' }, lundi).texte, /aujourd’hui à 18/)
  assert.match(premierMot({ titre: 'Aller à la pharmacie', jour: '2026-12-28', heure: '14:00' }, lundi).texte, /^Tu retrouveras/, 'l’heure est passée : rien n’est promis')
})

test('« Sortir le chien à 18 h » : un mot qui finit par « en » ne cache plus l’heure', () => {
  const heure = (t, genre = 'tache') => lirePhrase(t, { membres: [], moi: 'm', repete: true, heures: 'dites' }, genre).heure
  for (const t of ['Sortir le chien à 18 h', 'Appeler le gardien à 18 h', 'Voir le chirurgien à 18 h', 'Medikament geben à 18 h']) assert.equal(heure(t), '18:00', t)
  assert.equal(heure('Véto du chien à 18 h', 'evenement'), '18:00')
  // une durée n'est toujours pas une heure
  for (const t of ['Ranger la chambre en 2 h', 'Courir pendant 10 h', 'Laver le linge toutes les 8 h']) assert.equal(heure(t), null, t)
})

test('l’accueil vocal : on écrit la tâche d’abord, on fête ensuite', () => {
  const s = lire('src/screens/Eveil.tsx'), g = s.slice(s.indexOf('const garder = async'), s.indexOf('// ═════ 2. de loin'))
  const ordre = ['await run(', 'if (!ecrite) return warn()', "setVoix('envol')", 'success()', 'onDite({'].map((x) => g.indexOf(x))
  assert.ok(ordre.every((x) => x > 0) && ordre.every((x, i) => !i || x > ordre[i - 1]), ordre.join(' '))
  assert.match(g, /jour \? heure : null\)/)
})
