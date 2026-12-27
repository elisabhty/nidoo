// Les sons des boutons (Elisa, 27 déc.) : huit prises ElevenLabs, un seul son par geste (le plus parlant), et le silence quand il faut.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { PRISES, SONS, RANG, attaque, cranDeSuite } = await loadTs('src/lib/touchesSons.ts')
const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('chaque son a sa prise, chaque prise sert, et tout reste léger', () => {
  const dossier = new URL('../public/sons/boutons/', import.meta.url)
  assert.deepEqual(readdirSync(dossier).sort(), PRISES.map((n) => `${n}.mp3`).sort())
  assert.deepEqual([...new Set(Object.values(SONS).map((x) => x.prise))].sort(), [...PRISES].sort())
  const poids = PRISES.map((n) => statSync(new URL(`${n}.mp3`, dossier)).size)
  assert.ok(poids.every((p) => p > 1000 && p < 16_000), String(poids))
})

test('le son part à l’attaque, pas après le silence que le MP3 ajoute au début', () => {
  const s = new Float32Array(5000)
  for (let i = 1200; i < 5000; i++) s[i] = Math.sin(i / 9) * Math.exp(-(i - 1200) / 900)
  const a = attaque(s)
  assert.ok(a > 1150 && a <= 1202, String(a))
  assert.equal(attaque(new Float32Array(10)), 0)
})

test('ce qui avance monte, ce qui revient descend, et les onglets montent de gauche à droite', () => {
  assert.ok(SONS.retour.hauteur < SONS.bouton.hauteur && SONS.retire.hauteur < SONS.choisi.hauteur && SONS.souriez.hauteur > SONS.compte.hauteur)
  for (let i = 2; i <= 5; i++) assert.ok(SONS[`onglet${i}`].hauteur > SONS[`onglet${i - 1}`].hauteur)
})

test('dans un même geste, le plus parlant l’emporte', () => {
  assert.ok(RANG.reussi > RANG.violet && RANG.violet > RANG.bouton && RANG.declic > RANG.pris)
  assert.deepEqual(Object.keys(RANG).sort(), Object.keys(SONS).sort())
})

test('les courses cochées d’affilée montent la gamme, sans jamais dépasser l’octave', () => {
  const c = Array.from({ length: 12 }, (_, i) => cranDeSuite(i))
  c.reduce((a, b) => (assert.ok(b >= a), b))
  assert.equal(c[0], 1); assert.equal(c[11], 2)
})

test('les boutons se taisent la nuit et quand on filme, et cèdent la place aux autres sons', () => {
  const h = lire('src/lib/haptic.ts'), s = lire('src/lib/sons.ts'), a = lire('src/components/appareil.tsx')
  assert.match(h, /const NUIT = '\.feuille-sombre'/)
  assert.match(h, /if \(el\.closest\(NUIT\) \|\|/)
  // …et ce que le bouton déclenche aussi : noter une couche ne joue pas « réussi » à 3 h
  assert.match(h, /SON\[nom\] && !chut &&/)
  assert.match(a, /sansBruit \? taireLesTouches\(\)/)
  assert.match(lire('src/lib/sonsNuit.ts'), /if \(l && !l\.pause\) rendreLesTouches \?\?= taireLesTouches\(\)/)
  assert.equal(s.match(/^ {2}laisserLaPlace\(\)$/gm).length, 6)
})

test('rien ne bouge quand l’iPhone demande moins d’animations', () => {
  assert.match(lire('src/lib/haptic.ts'), /if \(calme\(\) \|\|/)
  assert.match(lire('src/touches.css'), /prefers-reduced-motion: reduce/)
})

test('l’appareil photo : rien ne flashe ni ne glisse quand on garde ou qu’on reprend la photo', () => {
  const a = lire('src/components/appareil.tsx')
  assert.match(lire('src/index.css'), /\.appareil-eclair \{ opacity: 0;/)
  assert.match(a, /key="prise"/)
  assert.match(a, /key="visee"/)
  // deux touchers de suite sur « Utiliser la photo » : une seule photo
  assert.match(a, /if \(!photo \|\| depart\) return/)
})
