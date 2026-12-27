// La feuille « Une petite attention » s'ouvre vite et sa pill « Changer » se voit
// (Elisa, 27 déc. : « c'est un peu lent à l'ouverture », « mettre un peu plus claire la pills »).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const planche = lire('src/components/planche.tsx')
const ui = lire('src/components/ui.tsx')
const css = lire('src/index.css')

test('ouverture rapide : montée raccourcie, pas de fondu en cascade des blocs', () => {
  assert.match(planche, /<Sheet title="À qui penses-tu \?" onClose=\{onClose\} rapide>/)
  assert.match(planche, /<Sheet title=\{titre\} onClose=\{onClose\} aCote=\{changer\} rapide>/)
  assert.match(ui, /feuille-rapide/)
  assert.match(css, /\.ios-sheet\.feuille-rapide \{ animation-duration: 0\.34s; \}/)
  assert.match(css, /\.feuille-rapide \.nidoo-sheet-scroll[^\n]*animation: none/)
})

test('le préchauffage de la scène attend la fin de l’ouverture', () => {
  assert.match(planche, /requestIdleCallback/)
  assert.match(planche, /setTimeout\(lancer, 650\)/)
})

test('les images Art se décodent sans bloquer la montée', () => {
  assert.match(ui, /decoding="async"/)
})

test('la pill « Changer » se voit : fond blanc, bordure, icône d’échange', () => {
  assert.match(planche, /border border-teinte\/35 bg-white px-3 py-1\.5 text-note font-extrabold/)
  assert.match(planche, /<ArrowLeftRight size=\{13\}/)
  assert.match(planche, /aria-label="Changer de destinataire"/)
})
