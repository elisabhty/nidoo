// La liste de courses en PDF : les mêmes rayons que dans l'appli, dans le même ordre
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { rayonsPdf } = await loadTs('src/lib/coursesPdf.ts'), { RAYONS } = await loadTs('src/lib/courses.ts'), { COULEUR_RAYON } = await loadTs('src/lib/coursesCouleurs.ts')

test('chaque article une seule fois, dans son rayon, avec son icône et sa quantité', () => {
  const r = rayonsPdf(['Lait · 2', 'Carottes · 1000 g', 'Machin bidule', 'Pommes'])
  assert.deepEqual(r.map((x) => x.cle), ['fruits', 'cremerie', 'autres'])
  assert.deepEqual(r[0].articles.map((a) => [a.nom, a.qte]), [['Carottes', '1 kg'], ['Pommes', '']])
  assert.ok(r.every((x) => x.articles.every((a) => a.icone)))
  assert.deepEqual(rayonsPdf([]), [])
})
test('chaque rayon a sa couleur', () => { for (const r of RAYONS) assert.match(COULEUR_RAYON[r.key] ?? '', /^#/, r.key) })
