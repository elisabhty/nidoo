// Ce que la visite de toute l'appli sur l'iPhone simulé a trouvé (26 déc. 2026), pour que ça ne revienne pas.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const { prefsSelonFamille, PREFS_DEFAUT } = await loadTs('src/lib/cuisine.ts', { sansReact: true })
const { ideesPourLaMaison, autrePlat } = await loadTs('src/lib/menus.ts', { sansReact: true })

test('repas : avant le questionnaire, Nidoo compte déjà les enfants de la maison', () => {
  // deux parents, un ado, un enfant, un tout-petit
  const p = prefsSelonFamille(PREFS_DEFAUT, [0, 0, 1, 2, 3])
  assert.deepEqual([p.adultes, p.enfants, p.petits], [3, 1, 1])
  // ce qui a été répondu reste
  assert.equal(prefsSelonFamille({ ...PREFS_DEFAUT, fait: true, enfants: 0 }, [0, 3]).enfants, 0)
  assert.equal(prefsSelonFamille(PREFS_DEFAUT, []), PREFS_DEFAUT)
})

test('repas : avec un tout-petit, jamais de poisson cru dans les idées', () => {
  const cru = /poke|tartare|ceviche|sushi|maki|carpaccio/i
  const famille = prefsSelonFamille(PREFS_DEFAUT, [0, 0, 3])
  const jours = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']
  for (const jour of jours) for (const repas of ['midi', 'soir']) {
    assert.equal(ideesPourLaMaison(jour, repas, famille).find((r) => cru.test(r.nom)), undefined)
    for (let k = 0; k < 40; k++) assert.doesNotMatch(autrePlat(jours, [], { id: '', family_id: 'f', jour, repas, recette: null, titre: 'x', ordre: 0, portions: null, batch: false, added_by: null }, ['equilibre'], famille)?.nom ?? '', cru)
  }
})

test('anniversaire : rien ne s’enregistre tant que son jour n’est pas choisi', () => {
  const s = lire('src/components/sheets.tsx')
  assert.match(s, /const sansJour = birthday && !jourChoisi/)
  assert.match(s, /!date \|\| sansJour \|\|/)
  assert.match(s, /Choisir le jour/)
})

test('la mascotte s’appelle Mochi, dans les stickers aussi', () => {
  assert.match(lire('src/lib/stickers.ts'), /key: 'panda', label: 'Mochi'/)
})

test('un achat se dit en français : « Friandises pour 8 étoiles ? »', () => {
  assert.doesNotMatch(lire('src/components/ui.tsx'), /title: `Acheter \$\{nom\}/)
  assert.doesNotMatch(lire('src/screens/Home.tsx'), /Retour à Maison/)
})

test('clavier : la bande au-dessus ne prend jamais la couleur d’un bouton', () => {
  const s = lire('src/lib/useKeyboardViewport.ts')
  const f = s.slice(s.indexOf('function fondDuBas'), s.indexOf('/** La zone qui défile autour'))
  assert.match(f, /n\.matches\('button, a, input, textarea'\)/)
  assert.match(f, /getBoundingClientRect\(\)\.width < large/)
})
