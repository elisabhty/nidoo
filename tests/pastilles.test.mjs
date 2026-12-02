import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { lignesPrises, pastillesRepliees } = await loadTs('src/lib/pastilles.ts')

// une fiche de 353 px (un iPhone de 393 px, 20 px de marge), 6 px entre deux pastilles, « Voir plus » : 78 px
const fiche = (o) => ({ largeur: 353, ecart: 6, devant: [], pastilles: [], toujours: 0, bouton: 78, ...o })

test('des pastilles rangées à la suite, renvoyées à la ligne quand elles ne tiennent plus', () => {
  assert.equal(lignesPrises([], 353, 6), 0)
  assert.equal(lignesPrises([100], 353, 6), 1)
  assert.equal(lignesPrises([100, 100, 100], 353, 6), 1) // 312
  assert.equal(lignesPrises([100, 100, 100, 100], 353, 6), 2)
  // une pastille plus large que la rangée : sa ligne à elle, jamais zéro
  assert.equal(lignesPrises([400], 353, 6), 1)
  assert.equal(lignesPrises([100, 400, 100], 353, 6), 3)
  // au pixel près, dans le doute, à la ligne
  assert.equal(lignesPrises([173, 174], 353, 6), 2)
  assert.equal(lignesPrises([173, 173], 353, 6), 1)
})

test('une recette avec peu de pastilles : toutes, sans « Voir plus »', () => {
  // 40 min, Facile + 3 pastilles : deux lignes, rien à replier
  assert.equal(pastillesRepliees(fiche({ devant: [75, 70], pastilles: [97, 122, 105] })), 3)
  assert.equal(pastillesRepliees(fiche({ devant: [75, 70], pastilles: [] })), 0)
  // pas encore mesurée (la fiche n'est pas à l'écran) : on ne replie rien
  assert.equal(pastillesRepliees(fiche({ largeur: 0, devant: [75, 70], pastilles: [97, 122, 105, 112, 70, 150] })), 6)
})

test('trop de pastilles (Elisa, 2 déc.) : deux lignes, « Voir plus » au bout de la deuxième', () => {
  // le poulet grillé, quinoa et légumes : 40 min, Facile, Four 200 °C, puis 8 pastilles (4 lignes avant)
  const poulet = fiche({ devant: [75, 70, 105], pastilles: [97, 122, 105, 112, 70, 150, 92, 150] })
  assert.equal(lignesPrises([...poulet.devant, ...poulet.pastilles], 353, 6), 4)
  // la 1re ligne : les trois de devant ; la 2e : Sans porc, Rééquilibrage, et « Voir plus » (Sans gluten n'y tient plus)
  assert.equal(pastillesRepliees(poulet), 2)
  assert.equal(lignesPrises([...poulet.devant, ...poulet.pastilles.slice(0, 2), 78], 353, 6), 2)
  // sur un écran plus large, la première tient à côté du four, trois autres dessous avec « Voir plus »
  assert.equal(pastillesRepliees({ ...poulet, largeur: 470 }), 4)
  // trois lignes permises : cinq pastilles
  assert.equal(pastillesRepliees(poulet, 3), 5)
})

test('les filtres choisis se montrent toujours, quitte à prendre une ligne de plus', () => {
  // 50 min, Moyen, puis 4 filtres choisis (Sans gluten, Sans lactose, Léger, Riche en protéines) et 5 autres
  const pho = fiche({ devant: [75, 78], pastilles: [105, 112, 70, 150, 97, 92, 150, 122, 105], toujours: 4 })
  // les quatre choisis remplissent deux lignes : « Voir plus » passe à la troisième, que les autres complètent
  const n = pastillesRepliees(pho)
  assert.equal(n, 6)
  assert.equal(lignesPrises([...pho.devant, ...pho.pastilles.slice(0, n), 78], 353, 6), 3)
  // …et s'il n'en reste que trois, qui tiennent sur cette troisième ligne : toutes, sans « Voir plus »
  assert.equal(pastillesRepliees(fiche({ devant: [75, 78], pastilles: [105, 112, 70, 150, 97, 92, 150], toujours: 4 })), 7)
  // jamais moins que les filtres choisis, même très nombreux
  assert.equal(pastillesRepliees(fiche({ devant: [75, 78], pastilles: [150, 150, 150, 150, 150, 150, 150, 150], toujours: 6 })), 6)
  // un seul filtre choisi : il est devant, la fiche reste sur deux lignes
  const un = fiche({ devant: [75, 78], pastilles: [150, 97, 122, 105, 112, 70, 92], toujours: 1 })
  assert.equal(lignesPrises([...un.devant, ...un.pastilles.slice(0, pastillesRepliees(un)), 78], 353, 6), 2)
  assert.ok(pastillesRepliees(un) >= 1)
  // les choisis prennent une ligne de plus, et tout y tient sans bouton : rien à replier
  const juste = fiche({ devant: [75, 78], pastilles: [150, 150, 150, 150, 60], toujours: 4 })
  assert.equal(pastillesRepliees(juste), 5)
})
