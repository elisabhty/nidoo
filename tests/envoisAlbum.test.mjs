import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { ajouterALAlbum, reessayer, abandonner, envoisVers, caseDe, rangDe, ditEnvoi, ditAjoute } = await loadTs('src/lib/envoisAlbum.ts', { sansReact: true })
const { annoncer, taire, annonceDe, avecAnnonce } = await loadTs('src/lib/annoncesAlbum.ts', { sansReact: true })
const { descriptionPropre, DESCRIPTION_MAX } = await loadTs('src/lib/folders.ts')
const album = (id) => ({ id, root_id: id, family_id: 'f' })
const photo = (nom) => ({ kind: 'photo', apercu: nom, preparer: async () => ({ nom }) })
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms))

test('les photos partent une par une, dans l’ordre choisi, et gardent leur case et leur rang une fois arrivées', async () => {
  const envoyees = []
  let ensemble = 0, max = 0, relus = 0
  const api = { addFolderItem: async (f, auteur, i) => { max = Math.max(max, ++ensemble); await attendre(4); ensemble--; envoyees.push([f.id, auteur, i.blob.nom]); return `srv-${i.blob.nom}` } }
  ajouterALAlbum(album('a'), 'moi', [photo('1'), photo('2'), photo('3')], { api, reload: async () => { relus++ }, erreur: () => assert.fail('rien ne rate') })
  await attendre(60)
  assert.deepEqual(envoyees, [['a', 'moi', '1'], ['a', 'moi', '2'], ['a', 'moi', '3']])
  assert.equal(max, 1)
  assert.equal(relus, 1, 'la maison n’est relue qu’à la fin')
  assert.match(caseDe('srv-1'), /^envoi-/)
  // arrivées à la même heure sur le serveur, elles restent dans l’ordre où on les a choisies
  const rangs = ['1', '2', '3'].map((n) => rangDe({ id: `srv-${n}`, created_at: '2030-01-01T00:00:00Z' }))
  assert.deepEqual([...rangs].sort(), rangs)
  assert.equal(caseDe('autre'), 'autre')
  assert.equal(rangDe({ id: 'autre', created_at: 'x' }), 'x')
})

test('une photo qui ne part pas n’arrête pas les autres ; réessayée, elle part', async () => {
  const parties = []
  let casse = true
  const rates = []
  const api = { addFolderItem: async (_f, _a, i) => { if (i.blob.nom === 'b' && casse) throw new Error('RESEAU'); parties.push(i.blob.nom); return `s-${i.blob.nom}` } }
  const m = { api, reload: async () => undefined, erreur: (e, n) => rates.push([e.message, n]) }
  ajouterALAlbum(album('z'), 'moi', [photo('a'), photo('b'), photo('c')], m)
  await attendre(30)
  assert.deepEqual(parties, ['a', 'c'])
  assert.deepEqual(rates, [['RESEAU', 1]])
  casse = false
  const ratee = envoisVers('z').find((e) => e.etat === 'rate')
  assert.equal(envoisVers('z').filter((e) => e.etat === 'fait').length, 2)
  reessayer(ratee.id)
  await attendre(30)
  assert.deepEqual(parties, ['a', 'c', 'b'])
  // abandonnée, elle quitte l’album sans rien envoyer
  casse = true
  ajouterALAlbum(album('y'), 'moi', [photo('b')], m)
  await attendre(30)
  abandonner(envoisVers('y')[0].id)
  assert.deepEqual(envoisVers('y'), [])
})

test('ce que dit la ligne sous le nom de l’album', () => {
  assert.equal(ditEnvoi('photo', 1, 1), 'Ajout de la photo…')
  assert.equal(ditEnvoi('photo', 2, 5), 'Ajout des photos · 2 sur 5')
  assert.equal(ditEnvoi('audio', 1, 1), 'Ajout du vocal…')
  assert.equal(ditAjoute('photo', 1), '1 photo ajoutée')
  assert.equal(ditAjoute('photo', 3), '3 photos ajoutées')
  assert.equal(ditAjoute('video', 1), '1 vidéo ajoutée')
  annoncer('x', 'Nouvelle couverture…')
  assert.equal(annonceDe('x').fait, false)
  taire('x')
  assert.equal(annonceDe('x'), null)
})

test('une action rapide ne dit que « c’est fait » ; une qui échoue se tait', async () => {
  assert.equal(await avecAnnonce('y', { cours: 'On enregistre…', fait: 'Album renommé' }, async () => { assert.equal(annonceDe('y'), null); return true }), true)
  assert.deepEqual([annonceDe('y').texte, annonceDe('y').fait], ['Album renommé', true])
  await avecAnnonce('w', { cours: 'Nouvelle couverture…', fait: 'Couverture changée', aussitot: true }, async () => { assert.equal(annonceDe('w').texte, 'Nouvelle couverture…'); return false })
  assert.equal(annonceDe('w'), null)
})

test('la description : courte, propre, ou rien', () => {
  assert.equal(descriptionPropre('  Noël chez Mamie  '), 'Noël chez Mamie')
  assert.equal(descriptionPropre('   \n '), null)
  assert.equal(descriptionPropre('a\n\n\n\nb'), 'a\n\nb')
  assert.equal(descriptionPropre('é'.repeat(300)).length, DESCRIPTION_MAX)
})
