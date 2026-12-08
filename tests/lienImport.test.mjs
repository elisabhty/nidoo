import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { lienDans, nomDuSite, articlesPourCourses, souciDe } = await loadTs('src/lib/lienImport.ts')

test('un lien dans ce qu’on tape (Elisa, 9 déc. : « Depuis un lien »)', () => {
  assert.equal(lienDans('https://www.marmiton.org/recettes/recette_pate-a-crepes_12372.aspx'), 'https://www.marmiton.org/recettes/recette_pate-a-crepes_12372.aspx')
  assert.equal(lienDans('Regarde ça https://vm.tiktok.com/ZNabc123/ !'), 'https://vm.tiktok.com/ZNabc123/')
  assert.equal(lienDans('vm.tiktok.com/ZNabc123'), 'https://vm.tiktok.com/ZNabc123')
  assert.equal(lienDans('2 kg de pommes'), null)
  assert.equal(lienDans('lait, œufs'), null)
  assert.equal(nomDuSite('vm.tiktok.com'), 'TikTok')
  assert.equal(nomDuSite('youtu.be'), 'YouTube')
  assert.equal(nomDuSite('www.marmiton.org'), 'marmiton.org')
})

test('les ingrédients, comme dans la liste : quantités, doublons, cuillères', () => {
  // ce que donne Gemini
  let a = articlesPourCourses({ articles: [{ nom: 'Farine', qte: '125 g' }, { nom: 'Œufs', qte: '2' }, { nom: 'Huile d’olive', qte: '2 c. à soupe' }, { nom: 'Sel', qte: '1 pincée' }] })
  assert.deepEqual(a, [{ nom: 'Farine', qte: '125 g' }, { nom: 'Œufs', qte: '2' }, { nom: 'Huile d’olive', qte: '' }, { nom: 'Sel', qte: '' }])
  // les lignes brutes d'un site (sans IA)
  a = articlesPourCourses({ articles: [{ nom: '300 g de farine', qte: '' }, { nom: '3 cuillères à soupe de sucre', qte: '' }, { nom: '60 cl de lait', qte: '' }, { nom: 'une pincée de sel', qte: '' }] })
  assert.equal(a[0].nom, 'Farine')
  assert.equal(a[0].qte, '300 g')
  assert.equal(a[1].nom, 'Sucre')
  assert.equal(a[1].qte, '')
  assert.equal(a[2].nom, 'Lait')
  assert.equal(a[3].nom, 'Sel')
  // un doublon s'additionne
  a = articlesPourCourses({ articles: [{ nom: 'Beurre', qte: '50 g' }, { nom: 'beurre', qte: '25 g' }] })
  assert.equal(a.length, 1)
  assert.equal(a[0].qte, '75 g')
  assert.equal(souciDe(new Error('page')), 'page')
  assert.equal(souciDe(new Error('Failed to fetch')), 'reseau')
})
