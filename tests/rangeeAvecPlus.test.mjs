import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lire = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
test('les choix personnalisables restent sur une ligne et le + est en dehors de la zone qui défile', () => {
  const s = lire('src/components/rangee.tsx').split('export function RangeeAvecPlus')[1]
  assert.match(s, /overflow-x-auto/)
  assert.match(s, /aria-checked="true"/)
  assert.match(s, /el\.scrollLeft = droite - el\.clientWidth/)
  assert.match(s, /\{children\}\s*<\/div>\s*\{ajout && <button/)
  assert.match(s, /h-11 w-11 shrink-0/)
})
test('les formulaires de cadeau et de tâche ont le choix compact sans modifier la gestion des listes', () => {
  const envies = lire('src/components/Envies.tsx')
  assert.match(envies, /<ChoixOccasion compact valeur=\{destination\}/)
  assert.match(envies, /<ChoixOccasion valeur=\{occasion\}/)
  assert.match(envies, /<RangeeAvecPlus choisi=\{pour\}/)
  const taches = lire('src/components/categoriesTaches.tsx')
  assert.match(taches, /<RangeeAvecPlus choisi=\{valeur \?\? ''\}/)
  assert.match(taches, /nom: 'Nouvelle catégorie'/)
  assert.match(taches, /ferme: 'Ne pas créer de catégorie'/)
  assert.match(lire('src/components/ficheTache.tsx'), /<ChoixCategorie grand valeur=\{categorie\}/)
})
