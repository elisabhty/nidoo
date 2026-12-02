import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { regrouper, disposerCarte, signatureDisposition } = await loadTs('src/lib/dispositionCarte.ts')

// une tête seule : 50 px de large, « ● Papa · il y a 12 min » 150 px, « ● Papa » 60 px ; à plusieurs, une gélule
const mesure = (ids) => (ids.length > 1 ? { tete: 50 + (ids.length - 1) * 27, plein: 110, court: 110 } : { tete: 50, plein: 150, court: 60 })
const disposer = (tetes, o = {}) => disposerCarte(tetes, { mesure, ...o })
const etiquettes = (d) => Object.fromEntries(d.groupes.map((g) => [g.ids.join('+'), g.etiquette]))

test('la famille à la maison : les têtes au même endroit se réunissent, la première porte le repère (Elisa, 2 déc.)', () => {
  assert.deepEqual(regrouper([{ id: 'moi', x: 100, y: 100 }, { id: 'lea', x: 100, y: 100 }, { id: 'papa', x: 300, y: 100 }, { id: 'mamie', x: 110, y: 120 }]), [['moi', 'lea', 'mamie'], ['papa']])
  // côte à côte sans se toucher (une goutte fait 50 px) : chacune la sienne ; l'une au-dessus de l'autre aussi
  assert.deepEqual(regrouper([{ id: 'a', x: 100, y: 100 }, { id: 'b', x: 150, y: 100 }]), [['a'], ['b']])
  assert.deepEqual(regrouper([{ id: 'a', x: 100, y: 100 }, { id: 'b', x: 100, y: 150 }]), [['a'], ['b']])
  assert.deepEqual(regrouper([]), [])
})

test('en zoomant doucement, un repère ne clignote pas : réunies, elles ne se séparent qu’un peu plus loin', () => {
  const a = { id: 'a', x: 100, y: 100 }
  const b = (x) => ({ id: 'b', x, y: 100 })
  assert.deepEqual(regrouper([a, b(150)]), [['a'], ['b']])
  assert.deepEqual(regrouper([a, b(150)], [['a', 'b']]), [['a', 'b']])
  assert.deepEqual(regrouper([a, b(158)], [['a', 'b']]), [['a'], ['b']])
  // ensemble avant, mais chacun dans son groupe : aucune faveur
  assert.deepEqual(regrouper([a, b(150)], [['a'], ['b']]), [['a'], ['b']])
})

test('l’étiquette : sous la tête ; sinon au-dessus ; sinon le prénom seul ; sinon rien — jamais sur une autre tête', () => {
  // seule : dessous, en entier
  assert.deepEqual(etiquettes(disposer([{ id: 'papa', x: 200, y: 200 }])), { papa: 'bas' })
  // une tête juste en dessous de la sienne (elle cacherait son étiquette) : elle passe au-dessus
  assert.deepEqual(etiquettes(disposer([{ id: 'papa', x: 200, y: 200 }, { id: 'moi', x: 210, y: 262 }], { dernier: 'moi' })), { papa: 'haut', moi: 'bas' })
  // deux têtes sur la même ligne, à 100 px : leurs étiquettes entières se recouvriraient ; la seconde monte
  assert.deepEqual(etiquettes(disposer([{ id: 'a', x: 200, y: 200 }, { id: 'b', x: 300, y: 200 }])), { a: 'bas', b: 'haut' })
  // trois sur la même ligne : dessous, dessus, puis le prénom seul
  const trois = etiquettes(disposer([{ id: 'a', x: 200, y: 200 }, { id: 'b', x: 270, y: 200 }, { id: 'c', x: 340, y: 200 }]))
  assert.deepEqual(trois, { a: 'bas', b: 'haut', c: 'bas-court' })
})

test('la tête choisie garde son étiquette entière, les autres s’arrangent ; la mienne passe en dernier', () => {
  const tetes = [{ id: 'moi', x: 200, y: 200 }, { id: 'lea', x: 300, y: 200 }]
  assert.deepEqual(etiquettes(disposer(tetes, { dernier: 'moi' })), { moi: 'haut', lea: 'bas' })
  assert.deepEqual(etiquettes(disposer(tetes, { dernier: 'moi', premier: 'moi' })), { moi: 'bas', lea: 'haut' })
})

test('une étiquette ne sort pas de la carte, et ne se glisse pas sous ses boutons', () => {
  const cadre = { w: 360, h: 392 }
  // tout près du bord gauche : entière, elle serait coupée ; le prénom seul tient
  assert.deepEqual(etiquettes(disposer([{ id: 'mamie', x: 40, y: 200 }], { cadre })), { mamie: 'bas-court' })
  // tout en bas : elle passe au-dessus
  assert.deepEqual(etiquettes(disposer([{ id: 'lea', x: 180, y: 385 }], { cadre })), { lea: 'haut' })
  // sous la colonne de boutons, en haut à droite : au-dessus elle serait sous un bouton, elle reste dessous
  const boutons = { x0: 300, y0: 0, x1: 360, y1: 190 }
  assert.deepEqual(etiquettes(disposer([{ id: 'papa', x: 250, y: 150 }], { cadre, obstacles: [boutons] })), { papa: 'bas-court' })
  // aucune place nulle part : la tête reste, sans étiquette
  assert.deepEqual(etiquettes(disposer([{ id: 'x', x: 180, y: 200 }], { cadre: { w: 360, h: 392 }, obstacles: [{ x0: 0, y0: 0, x1: 360, y1: 392 }] })), { x: 'aucune' })
})

test('une gélule de trois têtes est plus large qu’une tête : elle avale la voisine qu’elle recouvrirait', () => {
  const trois = [{ id: 'moi', x: 100, y: 200 }, { id: 'mamie', x: 104, y: 204 }, { id: 'papa', x: 96, y: 198 }]
  // à 65 px : deux têtes seules ne se toucheraient pas, mais la gélule (104 px de large) la recouvre
  assert.deepEqual(disposer([...trois, { id: 'lea', x: 165, y: 200 }]).groupes.map((g) => g.ids), [['moi', 'mamie', 'papa', 'lea']])
  // à 85 px : chacune la sienne
  assert.deepEqual(disposer([...trois, { id: 'lea', x: 185, y: 200 }]).groupes.map((g) => g.ids), [['moi', 'mamie', 'papa'], ['lea']])
  // deux gélules qui se recouvriraient n'en font qu'une
  const deux = disposer([{ id: 'a', x: 100, y: 200 }, { id: 'b', x: 100, y: 200 }, { id: 'c', x: 160, y: 200 }, { id: 'd', x: 160, y: 200 }])
  assert.deepEqual(deux.groupes.map((g) => g.ids), [['a', 'b', 'c', 'd']])
})

test('réunies, elles n’ont qu’une étiquette ; le nom d’un de nos lieux se tait s’il tombait sur une tête ou une étiquette', () => {
  const d = disposer(
    [{ id: 'moi', x: 100, y: 200 }, { id: 'mamie', x: 110, y: 210 }, { id: 'lea', x: 300, y: 200 }],
    { lieux: [{ id: 'ecole', x: 300, y: 190, largeur: 80 }, { id: 'gare', x: 200, y: 320, largeur: 80 }, { id: 'parc', x: 230, y: 322, largeur: 80 }] },
  )
  assert.deepEqual(d.groupes, [{ ids: ['moi', 'mamie'], etiquette: 'bas' }, { ids: ['lea'], etiquette: 'bas' }])
  // l'école est sous la tête de Léa ; le parc tomberait sur le nom de la gare
  assert.deepEqual(d.lieuxCaches, ['ecole', 'parc'])
  assert.equal(signatureDisposition(d), 'moi+mamie:bas|lea:bas#ecole,parc')
})
