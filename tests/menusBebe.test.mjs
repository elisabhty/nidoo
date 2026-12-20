import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const M = await loadTs('src/lib/menus.ts', { sansReact: true })
const R = await loadTs('src/lib/recettes.ts', { sansReact: true })
const jour = '2099-01-05'
const repas = (id, recette, options = {}) => ({
  id, recette, jour, repas: 'soir', family_id: 'f', titre: null, ordre: 0, portions: null,
  batch: true, pret: false, conservation: null, added_by: null, ...options,
})
const bebe = repas('b', 'DV01')
const autre = repas('c', 'DV01', { jour: '2099-01-06', portions: 2 })
const famille = repas('f', 'Q03')

test('une purée et une compote ne retirent qu’un tout-petit, à ce repas uniquement', () => {
  const plats = [bebe, famille, repas('d', 'DV04')]
  assert.equal(M.nombreAuRepas(plats, famille, [0, 0, 3]), 2)
  assert.deepEqual(M.agesAuRepas(plats, famille, [0, 0, 2, 3, 3]), [0, 0, 2, 3])
  assert.equal(M.nombreAuRepas(plats, famille, [0, 0]), 2)
  assert.equal(M.nombreAuRepas(plats, autre, [0, 0, 3]), 3)
  assert.equal(M.nombreAuRepas(plats, { jour, repas: 'midi' }, [0, 0, 3]), 3)
  assert.equal(M.couvertsDu([bebe], 2), null)
  assert.equal(M.principalDe(plats).id, famille.id)
  assert.deepEqual(M.bilanDe(plats, 2), M.bilanDe([famille], 2))
})

test('portions indépendantes pour la saisie libre et le remplacement d’un plat', () => {
  const libre = repas('s', null, { titre: M.PREFIXE_BEBE + 'Ma purée' })
  assert.ok(M.estBebe(libre))
  assert.equal(M.nomBebe(libre), 'Ma purée')
  assert.equal(M.etatDuJour([{ ...libre, pret: true }], jour), 'fait')
  assert.equal(M.portionsDe(libre, 5), 1)
  assert.equal(M.portionsRemplacement({ ...famille, portions: 5 }, R.trouverRecette('DV01')), 1)
  assert.equal(M.portionsRemplacement(autre, R.trouverRecette('DV04')), 2)
  assert.equal(M.portionsRemplacement(autre, R.trouverRecette('Q03')), null)
  assert.deepEqual(M.coursesDeLaSemaine([libre], [0, 0]), [])
})

test('batch cooking, une seule préparation et des boîtes distinctes pour deux repas', () => {
  const session = M.sessionBatch([bebe, autre, famille], 2, jour)
  const puree = session.etapes.find(e => e.recette.id === 'DV01')
  assert.equal(puree.portions, 3)
  assert.deepEqual(puree.repas.map(m => M.portionsDe(m, 2)), [1, 2])
  assert.deepEqual(session.congeler.map(m => m.id), [autre.id])
  assert.deepEqual(M.sessionBatch([{ ...autre, conservation: 'frigo' }], 2, jour).congeler, [])
})

test('les courses additionnent les portions avant de calculer les conditionnements', () => {
  const besoin = (menus, nom, planning) => M.coursesDeLaSemaine(menus, [0, 0, 3], planning).find(l => l.nom === nom)?.besoin
  assert.equal(besoin([bebe], 'Carottes'), '1 pièce')
  assert.equal(besoin([bebe, autre], 'Carottes'), '3 pièces')
  assert.equal(besoin([famille], 'Pâtes', [famille, bebe]), '180 g')
  const oeuf = R.lignesDe(R.trouverRecette('DV08'), 1).lignes.find(l => l.nom === 'Œufs')
  assert.equal(oeuf.besoin, '0,25 pièce')
})

test('déplacer le plat de bébé laisse le dîner familial en place et inversement', () => {
  const cible = { ...famille, id: 'g', jour: autre.jour }
  const planning = [bebe, famille, autre, cible]
  const mouvements = m => M.trajets(planning, [m], cible, new Date(2099, 0, 4)).map(t => t.m.id)
  assert.deepEqual(mouvements(bebe), ['b'])
  assert.deepEqual(mouvements(famille), ['f', 'g'])
})

test('compléter la semaine ajoute le dîner familial même si bébé a déjà sa purée', () => {
  const ajouts = M.composer([jour], [bebe], { profils: [], creneaux: { soirSemaine: true }, batch: false, personnes: 2 }, () => 0.5)
  assert.equal(ajouts.length, 1)
  assert.equal(ajouts[0].repas, 'soir')
})
