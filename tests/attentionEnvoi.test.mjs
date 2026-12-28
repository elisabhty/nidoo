// Une attention part au toucher, et la page de dessin montre toutes ses couleurs (Elisa, 28 déc. : « ça met pas comme si ça
// chargeait […] c'est lent surtout », « on peut mettre toutes les couleurs dans une page […] s'il y a des trous, mettre des
// couleurs en plus »).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const planche = lire('src/components/planche.tsx'), envoi = lire('src/components/attentionEnvoi.tsx'), dessin = lire('src/lib/drawing.ts')
const css = lire('src/index.css'), store = lire('src/lib/store.tsx'), recues = lire('src/components/sheets.tsx')

const couleurs = dessin.slice(dessin.indexOf('export const COULEURS'), dessin.indexOf('export const PAPERS'))
const papiers = dessin.slice(dessin.indexOf('export const PAPERS'), dessin.indexOf('export const WIDTHS'))

test('toutes les couleurs sur une page : des rangées pleines de huit, sans défilement ni trou', () => {
  const c = [...couleurs.matchAll(/nom: '([^']+)', c: '(#[0-9A-F]{6})'/g)]
  assert.equal(c.length % 8, 0)
  assert.equal(c.length, 24)
  assert.equal(new Set(c.map((x) => x[1])).size, 24)
  assert.equal(new Set(c.map((x) => x[2])).size, 24)
  assert.equal([...papiers.matchAll(/bg: '#/g)].length, 8)
  assert.match(css, /\.palette-rang \{ display:grid; grid-template-columns:repeat\(8,minmax\(0,1fr\)\) \}/)
  const palette = planche.slice(planche.indexOf('palette-rang'), planche.indexOf('PAPERS.map'))
  assert.doesNotMatch(palette, /overflow-x-auto/)
})

test('la couleur de départ et celle d’un coloriage sont dans la palette (l’anneau se voit)', () => {
  assert.match(planche, /useState\(COULEURS\[0\]\.c\)/)
  const [, colo] = planche.match(/setTool\('remplir'\)\s+setColor\('(#[0-9A-F]{6})'\)/)
  assert.ok(couleurs.includes(colo))
})

test('la confirmation est là au toucher, avant le serveur, et n’attend pas que la maison se relise', () => {
  const partir = planche.slice(planche.indexOf('const partir = '), planche.indexOf('const envoyer = '))
  assert.ok(partir.indexOf("setDepart({ ...d, etat: 'part' })") < partir.indexOf('await run('))
  assert.match(partir, /relireApres: true/)
  assert.match(store, /if \(o\?\.relireApres\) void reload\(\)/)
  assert.match(envoi, /envoi-points/)
  assert.match(envoi, /role="status"/)
})

test('un envoi raté rend ce qu’on préparait ; feuille fermée, un seul bandeau propose de réessayer', () => {
  assert.match(planche, /attentionDrafts\.set\(draftKey, garde\)/)
  assert.match(planche, /'Ton attention n’est pas partie\.', 'err', \{ label: 'Réessayer'/)
  assert.match(planche, /erreur: \(texte\) => \(pourquoi = texte\)/)
  assert.match(store, /if \(o\?\.erreur\) o\.erreur\(errorText\(e\)\)/)
})

test('la feuille va droit à sa hauteur : la forme du dessin est réservée, la scène se prépare après', () => {
  assert.match(envoi, /aspectRatio: forme\(d\.dessin\.data\)/)
  assert.match(envoi, /setTimeout\(\(\) => setPosee\(true\), DUREE \+ 60\)/)
  assert.match(envoi, /scene && posee &&/)
})

test('« Merci » ferme l’attention reçue sans attendre le serveur', () => {
  const avancer = recues.slice(recues.indexOf('const avancer = async'), recues.indexOf('// une lettre se lit sur sa feuille'))
  const merci = avancer.slice(avancer.indexOf('if (!rendre)'), avancer.indexOf('setEnCours(true)'))
  assert.match(merci, /void run\(/)
  assert.doesNotMatch(merci, /await/)
  assert.match(merci, /onClose\?\.\(\)/)
})

test('après l’envoi, la page de la maison ne remonte pas toute seule', () => {
  const home = lire('src/screens/Home.tsx')
  const scene = home.slice(home.indexOf('Un câlin envoyé ou reçu se joue dans le jardin'), home.indexOf('setScene({ id: t.id'))
  assert.match(scene, /if \(r && t\.from_member === me\.id\) \{\s+if \(r\.bottom < 200 \|\| r\.top > window\.innerHeight - 200\) return\s+\} else if/)
})
