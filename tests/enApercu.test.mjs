import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

// Elisa, 27 déc. : « En aperçu », plus classe que « À l'essai » dans la boutique
test('la boutique dit En aperçu, plus À l’essai, pour un article pas encore acheté', () => {
  for (const f of ['src/components/decor.tsx', 'src/components/boutiqueMode.tsx', 'src/components/centre.tsx']) {
    const s = lire(f)
    assert.ok(!s.includes('À l’essai'), `${f} : plus de À l’essai`)
    assert.ok(s.includes('aperçu'), `${f} : aperçu présent`)
  }
  assert.equal(lire('src/components/decor.tsx').split('En aperçu').length - 1, 2, 'décor : sous-titre et pastille')
})

// Elisa, 27 déc. : « Enlève la phrase chaque deco te fais monter d'un niveau »
test('la phrase du niveau a disparu du bas de la boutique, la mécanique reste', () => {
  const s = lire('src/components/decor.tsx')
  assert.ok(!s.includes('Chaque décoration installée'), 'plus de phrase niveau en bas de la boutique')
  assert.ok(!s.includes('Ta maison est au niveau'), 'plus de niveau affiché en bas de la boutique')
  assert.ok(lire('src/components/stars.tsx').includes('houseItems.length + 1'), 'niveau toujours expliqué dans Les étoiles')
})

test('les traductions suivent, équivalent court et élégant', () => {
  assert.ok(lire('src/langues/textes/complements.tsv').includes('En aperçu\tPreview\tVista previa\tPré-visualização\tAnteprima\tVorschau'))
  assert.ok(lire('src/langues/textes/appli.tsv').includes('Pas encore à {0}.'))
})

// Elisa, 27 déc. soir : « En aperçu même pour les vêtements personnage s'il y a écrit -> partout »
test('En aperçu partout : vêtements personnage, décor, compagnon, aria-labels et badges', () => {
  const fichiers = [
    'src/components/boutiqueMode.tsx',
    'src/components/decor.tsx',
    'src/components/centre.tsx',
    'src/components/compagnonBoutique.tsx',
    'src/components/compagnonVie.tsx',
  ]
  for (const f of fichiers) {
    const s = lire(f)
    // aucun libellé écrit ou lu de l'état aperçu avant achat ne dit plus essayer/essai
    for (const interdit of ['À l’essai', 'Tu essaies', 'essaie :', 'Ne plus essayer', 'Essayer', 'pour l’essayer', 'ce que j’essaie']) {
      assert.ok(!s.includes(interdit), `${f} : plus de « ${interdit} »`)
    }
    assert.ok(s.includes('aperçu'), `${f} : aperçu présent`)
  }
  // badges visibles là où il n'y en avait pas : animalerie (centre) et boutique du compagnon
  assert.ok(lire('src/components/centre.tsx').includes('alEssai && <span'), 'animalerie : badge En aperçu sur la carte')
  assert.ok(lire('src/components/compagnonBoutique.tsx').includes('essai === it.key ? <span'), 'compagnon : badge En aperçu sur la ligne')
  // cabine compagnon : en-tête En aperçu quand un article est en aperçu, comme les vêtements
  assert.ok(lire('src/components/centre.tsx').includes("{essaye ? 'En aperçu' : 'Cabine d’essayage'}"))
  // traductions des nouveaux libellés
  const appli = lire('src/langues/textes/appli.tsv')
  for (const cle of ['En aperçu : {0}', 'Retirer {0} de l’aperçu', 'Voir {0} en aperçu, {1}', 'Voir en aperçu', '{0} en aperçu : {1}', 'Pas encore à {0}.', 'Voir en aperçu : {0}', 'Retirer de l’aperçu', 'Voir en aperçu : {0}, {1} étoiles']) {
    assert.ok(appli.includes(cle + '\t'), `appli.tsv : ${cle}`)
  }
  const complements = lire('src/langues/textes/complements.tsv')
  assert.ok(complements.includes('Retirer l’aperçu\t'))
  assert.ok(complements.includes('Voir {0} en aperçu sur {1}\t'))
})
