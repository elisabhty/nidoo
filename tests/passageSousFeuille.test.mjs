// Du menu du soir aux courses (Elisa, 27 déc. : « ça flashe, regarde ailleurs pour corriger le même comportement ») : une feuille
// qui s'en va pendant qu'on change d'onglet laisse voir une page déjà prête, sans glissement, sans gris, sans liste qui s'ouvre vide.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

const M = await loadTs('src/lib/sousLaFeuille.ts')
const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

test('la fenêtre ouverte par-dessus l’onglet : une feuille, une page, même en train de partir ; pas celle d’un onglet caché', () => {
  const avant = globalThis.document
  const poser = (feuilles, pages) => {
    const el = (vue) => ({ getClientRects: () => (vue ? [{}] : []) })
    globalThis.document = { querySelectorAll: (q) => (q === '[data-nidoo-sheet]' ? feuilles : pages).map(el) }
  }
  try {
    poser([], [])
    assert.equal(M.fenetreOuverte(), null)
    poser([false], [false])
    assert.equal(M.fenetreOuverte(), null)
    poser([true], [])
    assert.equal(M.fenetreOuverte(), 'feuille')
    poser([], [true])
    assert.equal(M.fenetreOuverte(), 'page')
    // la feuille « Les courses de la semaine » ouverte sur la page des recettes : c'est elle qu'on voit descendre
    poser([true], [true])
    assert.equal(M.fenetreOuverte(), 'feuille')
  } finally {
    globalThis.document = avant
  }
})

test('changer ce qui est sous la feuille éclaircit son voile ; seul un changement d’onglet retient une page de glisser', () => {
  assert.equal(M.ongletQuitte() || M.dessousChange(), false)
  M.noterDessous()
  assert.equal(M.dessousChange(), true)
  assert.equal(M.ongletQuitte(), false)
  M.noterDepart()
  assert.equal(M.ongletQuitte(), true)
})

test('les articles envoyés dans la liste y sont tous d’un coup, avec leur quantité et leur image', () => {
  const s = lire('src/screens/Organize.tsx')
  assert.doesNotMatch(s, /planifier\(\(\) => ajouter\(/, 'un article ajouté après coup : la liste s’ouvre vide, puis saute')
  assert.match(s, /const ajouterLot = [\s\S]{0,420}enPlace: true/)
  assert.match(s, /<Quantite attente=\{attente\}/)
  assert.match(s, /<IconeArticle tout nom=\{art\.nom\}/)
  const app = lire('src/App.tsx'), css = lire('src/index.css')
  assert.match(app, /const entre = mode === 'pousse' && !fenetre/)
  assert.match(css, /\.nidoo-panes:is\([^)]*\[data-sens\^='fondu'\]\) > \[data-tab\]:not\(\[hidden\]\) \{ animation: none; \}/)
})
