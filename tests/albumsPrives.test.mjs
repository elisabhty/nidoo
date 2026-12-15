import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { accesAlbum, accesEnvoye, quiVoitAlbum, souvenirsDeTous, peutQuitterAlbum, albumReserve } = await loadTs('src/lib/accesAlbums.ts', { sansReact: true })
const m = [{ id: 'moi', display_name: 'Elisa' }, { id: 'papa', display_name: 'Papa' }, { id: 'lea', display_name: 'Léa' }, { id: 'noe', display_name: 'Noé' }]
const fm = (f, ...ids) => ids.map((member_id) => ({ folder_id: f, member_id }))
const album = (x = {}) => ({ id: 'a', owner_id: 'moi', ...x })

test('un album d’avant, ou sans réglage, reste à toute la maison, même si sa vieille liste de membres est limitée', () => {
  assert.equal(albumReserve(album()), false)
  assert.deepEqual(accesAlbum(album(), fm('a', 'moi'), m), { visibilite: 'famille', visible_par: [] })
  assert.equal(quiVoitAlbum(album({ reserve: false }), fm('a', 'moi'), m, 'papa'), 'Toute la maison')
})

test('privé, ou vu par certains (Elisa, 15 déc.) : dit dans les mots de chacun', () => {
  const a = album({ reserve: true })
  assert.equal(accesAlbum(a, fm('a', 'moi'), m).visibilite, 'prive')
  assert.equal(quiVoitAlbum(a, fm('a', 'moi'), m, 'moi'), 'Rien que toi')
  assert.deepEqual(accesAlbum(a, fm('a', 'moi', 'lea'), m), { visibilite: 'selection', visible_par: ['lea'] })
  assert.equal(quiVoitAlbum(a, fm('a', 'moi', 'lea'), m, 'moi'), 'Toi et Léa')
  assert.equal(quiVoitAlbum(a, fm('a', 'moi', 'lea'), m, 'lea'), 'Toi et Elisa')
  // la seule personne choisie a quitté la maison : il redevient privé
  assert.equal(accesAlbum(a, fm('a', 'moi', 'parti'), m).visibilite, 'prive')
})

test('« certaines personnes » sans personne de choisi reste privé ; toute la maison les met toutes', () => {
  assert.deepEqual(accesEnvoye({ visibilite: 'selection', visible_par: [] }, m), { reserve: true, memberIds: [] })
  assert.deepEqual(accesEnvoye({ visibilite: 'selection', visible_par: ['lea', 'parti'] }, m), { reserve: true, memberIds: ['lea'] })
  assert.deepEqual(accesEnvoye({ visibilite: 'prive', visible_par: ['lea'] }, m), { reserve: true, memberIds: [] })
  assert.deepEqual(accesEnvoye({ visibilite: 'famille', visible_par: [] }, m), { reserve: false, memberIds: ['moi', 'papa', 'lea', 'noe'] })
})

test('les photos d’un album réservé ne partent jamais dans un jeu avec un proche', () => {
  const items = [{ id: 1, folder_id: 'a' }, { id: 2, folder_id: 'b' }]
  assert.deepEqual(souvenirsDeTous(items, [album({ reserve: true }), { id: 'b' }]).map((i) => i.id), [2])
})

test('quitter un album : seulement un album réservé où l’on est invité', () => {
  assert.equal(peutQuitterAlbum({ owner_id: 'papa', reserve: true }, 'moi'), true)
  assert.equal(peutQuitterAlbum({ owner_id: 'papa', reserve: false }, 'moi'), false)
  assert.equal(peutQuitterAlbum({ owner_id: 'moi', reserve: true }, 'moi'), false)
})
