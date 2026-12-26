// Qui voit une tâche (src/lib/accesTaches.ts) : les mêmes règles que la base (20261211130000_taches_acces.sql,
// testées dans supabase/tests/taches_acces_smoke.sql), et la démo qui les suit.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { loadTs } from './loadTs.mjs'

const { tacheVisible, peutModifierTache, peutReglerAcces, accesDit, aussiPour, indicationsAccesTache, accesDe, quiVoitTache } = await loadTs('src/lib/accesTaches.ts')

test('une tâche : toute la maison, privée, ou partagée avec certains ; la personne à qui on la confie la voit', () => {
  const t = (o) => ({ created_by: 'moi', assigned_to: null, ...o })
  // avant la migration (pas de colonne) : toute la maison
  assert.equal(accesDe(t({})), 'famille')
  assert.equal(tacheVisible(t({}), 'papa'), true)
  assert.equal(tacheVisible(t({ visibilite: 'prive' }), 'papa'), false)
  assert.equal(tacheVisible(t({ visibilite: 'prive' }), 'moi'), true)
  assert.equal(tacheVisible(t({ visibilite: 'prive', assigned_to: 'papa' }), 'papa'), true)
  assert.equal(tacheVisible(t({ visibilite: 'selection', visible_par: ['papa'] }), 'papa'), true)
  assert.equal(tacheVisible(t({ visibilite: 'selection', visible_par: ['papa'] }), 'lea'), false)
  // une liste oubliée sur une tâche privée ne donne rien
  assert.equal(tacheVisible(t({ visibilite: 'prive', visible_par: ['papa'] }), 'papa'), false)
  // régler : l'auteur ; renommer, retirer : tout le monde pour une tâche de la maison, sinon l'auteur
  assert.equal(peutReglerAcces(t({}), 'papa'), false)
  assert.equal(peutModifierTache(t({}), 'papa'), true)
  assert.equal(peutModifierTache(t({ visibilite: 'selection', visible_par: ['papa'] }), 'papa'), false)
  assert.equal(peutModifierTache(t({ visibilite: 'selection', visible_par: ['papa'] }), 'moi'), true)
  // l'auteur a quitté la maison : ceux qui la voient s'en occupent
  assert.equal(peutModifierTache(t({ created_by: null, visibilite: 'selection', visible_par: ['papa'] }), 'papa'), true)
  assert.equal(peutModifierTache(t({ created_by: null, visibilite: 'selection', visible_par: ['papa'] }), 'lea'), false)
  // les mots
  const nom = (id) => ({ papa: 'Papa', lea: 'Léa', jo: 'Mamie Jo' })[id]
  assert.equal(accesDit(t({}), nom), 'Toute la maison')
  assert.equal(accesDit(t({ visibilite: 'prive' }), nom), 'Privée')
  assert.equal(accesDit(t({ visibilite: 'selection', visible_par: ['papa', 'parti'] }), nom), 'Avec Papa')
  assert.equal(accesDit(t({ visibilite: 'selection', visible_par: ['papa', 'lea', 'jo'] }), nom), 'Avec 3 personnes')
  assert.equal(accesDit(t({ visibilite: 'selection', visible_par: [] }), nom), 'Privée')
  // confiée à quelqu'un qui ne la voyait pas : on le dit
  assert.equal(aussiPour({ visibilite: 'prive', visible_par: [] }, 'papa', 'moi'), 'papa')
  assert.equal(aussiPour({ visibilite: 'prive', visible_par: [] }, 'moi', 'moi'), null)
  assert.equal(aussiPour({ visibilite: 'selection', visible_par: ['papa'] }, 'papa', 'moi'), null)
  assert.equal(aussiPour({ visibilite: 'famille', visible_par: [] }, 'papa', 'moi'), null)
})

const stock = new Map()
Object.assign(globalThis, {
  localStorage: { getItem: (k) => stock.get(k) ?? null, setItem: (k, v) => stock.set(k, v), removeItem: (k) => stock.delete(k) },
  window: { setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {} },
})

test('une tâche partagée avec certains montre leurs têtes, une seule fois chacune', () => {
  const m = ['moi', 'papa', 'lea', 'jo'].map((id) => ({ id }))
  const ids = (o) => quiVoitTache({ created_by: 'moi', assigned_to: null, ...o }, m).map((x) => x.id)
  assert.deepEqual(ids({ visibilite: 'selection', visible_par: ['papa', 'lea'] }), ['moi', 'papa', 'lea'])
  assert.deepEqual(ids({ visibilite: 'selection', assigned_to: 'papa', aussi_a: ['lea'], visible_par: ['papa', 'parti'] }), ['moi', 'papa', 'lea'])
  // une liste oubliée sur une tâche privée ne donne rien
  assert.deepEqual(ids({ visibilite: 'prive', visible_par: ['papa'] }), ['moi'])
})

test('la démo : les tâches privées des autres n’arrivent pas ; une tâche partagée se coche, se prend, ne se renomme pas', async () => {
  const dossier = await mkdtemp(join(tmpdir(), 'nidoo-taches-'))
  try {
    await build({ entryPoints: ['src/lib/localBackend.ts'], outfile: join(dossier, 'b.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
    const { createLocalBackend } = await import(pathToFileURL(join(dossier, 'b.mjs')))
    let api = createLocalBackend()
    await api.start()
    const fid = await api.createFamily({ name: 'Test tâches', houseType: 'maison', displayName: 'Moi', avatar: 'panda', color: 'lavande' })
    let state = await api.load(fid)
    const me = state.me.id
    const papa = state.members.find((m) => m.display_name === 'Papa')
    const jo = state.members.find((m) => m.display_name === 'Mamie Jo')
    const gateau = state.items.find((i) => i.title === 'Commander le gâteau de Mamie Jo')
    assert.equal(gateau.visibilite, 'selection')
    assert.equal(state.items.find((i) => i.title === 'Trouver le cadeau de Papa').visibilite, 'prive')

    // une tâche privée de Papa : je ne la vois pas, je ne la coche pas
    const db = JSON.parse(stock.get('nidoo.demo.v2'))
    db.families[fid].items.push({ id: 'secret', family_id: fid, kind: 'tache', title: 'Secret de Papa', done: false, done_by: null, assigned_to: null, created_by: papa.id, created_at: new Date().toISOString(), visibilite: 'prive', visible_par: [] })
    stock.set('nidoo.demo.v2', JSON.stringify(db))
    api = createLocalBackend()
    await api.start()
    state = await api.load(fid)
    assert.ok(!state.items.some((i) => i.id === 'secret'))
    await assert.rejects(api.toggleItem({ id: 'secret', family_id: fid, kind: 'tache', done: false }, me), /plus disponible/)

    // celle que Papa partage avec moi : je la coche, je la prends ; pas de nouveau nom, pas de retrait, pas de réglage
    await api.toggleItem(gateau, me)
    await api.updateTask(gateau.id, { title: gateau.title, assigned_to: me })
    assert.equal((await api.load(fid)).items.find((i) => i.id === gateau.id).assigned_to, me)
    await assert.rejects(api.updateTask(gateau.id, { title: 'Autre chose', assigned_to: me }), /peut la modifier/)
    await assert.rejects(api.updateTask(gateau.id, { title: gateau.title, assigned_to: me, visibilite: 'famille', visible_par: [] }), /choisit qui la voit/)
    await api.deleteItem(gateau.id)
    assert.ok((await api.load(fid)).items.some((i) => i.id === gateau.id))

    // les miennes : privée, puis partagée avec Mamie Jo, puis à toute la maison
    await api.addItem(fid, me, 'tache', 'Prendre rendez-vous', null, null, { visibilite: 'selection', visible_par: [jo.id, me] })
    let t = (await api.load(fid)).items.find((i) => i.title === 'Prendre rendez-vous')
    assert.deepEqual([t.visibilite, t.visible_par], ['selection', [jo.id]])
    await api.updateTask(t.id, { title: t.title, assigned_to: null, visibilite: 'famille', visible_par: [jo.id] })
    t = (await api.load(fid)).items.find((i) => i.id === t.id)
    assert.deepEqual([t.visibilite, t.visible_par], ['famille', []])
    await assert.rejects(api.addItem(fid, me, 'tache', 'Ailleurs', null, null, { visibilite: 'selection', visible_par: ['inconnu'] }), /plus dans la maison/)
    // une course reste à toute la maison
    await api.addItem(fid, me, 'course', 'Lait', null, null, { visibilite: 'prive', visible_par: [] })
    assert.equal((await api.load(fid)).items.find((i) => i.title === 'Lait').visibilite, 'famille')
  } finally {
    await rm(dossier, { recursive: true, force: true })
  }
})

test('maison de six : le sélecteur indique aussi les accès liés aux personnes désignées', () => {
  const ids = ['Moi', 'Léa', 'Tom', 'Jo', 'Max', 'Anne']
  const membres = ids.map(id => ({ id, display_name: id }))
  const prive = { visibilite: 'prive', visible_par: [] }
  const indications = (acces, pour) => indicationsAccesTache(acces, membres, 'Moi', pour)
  assert.deepEqual(indications(prive, ['Moi']), { prive: 'Moi uniquement', aussi: [] })
  assert.deepEqual(indications(prive, ['Moi', 'Tom']), { prive: 'Moi et Tom', aussi: ['Tom'] })
  assert.deepEqual(indications(prive, ids), { prive: 'Moi et 5 proches', aussi: ids.slice(1) })
  const acces = { visibilite: 'selection', visible_par: ['Léa', 'Jo'] }
  const pour = ['Léa', 'Tom', 'Max']
  assert.deepEqual(indications(acces, pour).aussi, ['Tom', 'Max'])
  const tache = { ...acces, created_by: 'Moi', assigned_to: pour[0], aussi_a: pour.slice(1) }
  assert.deepEqual(ids.filter(id => tacheVisible(tache, id)), ['Moi', 'Léa', 'Tom', 'Jo', 'Max'])
  assert.deepEqual(indications({ visibilite: 'famille', visible_par: [] }, pour).aussi, [])
})

test('la démo : « Annuler » une tâche cochée rend son étoile ; recochée, une seule étoile (Elisa, 20 déc.)', async () => {
  const dossier = await mkdtemp(join(tmpdir(), 'nidoo-etoile-'))
  try {
    await build({ entryPoints: ['src/lib/localBackend.ts'], outfile: join(dossier, 'b.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
    const { createLocalBackend } = await import(pathToFileURL(join(dossier, 'b.mjs')))
    // une démo neuve (une seule maison gratuite)
    stock.clear()
    const api = createLocalBackend()
    await api.start()
    const fid = await api.createFamily({ name: 'Test étoiles', houseType: 'maison', displayName: 'Moi', avatar: 'panda', color: 'lavande' })
    let state = await api.load(fid)
    const me = state.me.id
    await api.addItem(fid, me, 'tache', 'Vider le lave-vaisselle', null, null)
    state = await api.load(fid)
    const t = state.items.find((i) => i.title === 'Vider le lave-vaisselle')
    const avant = state.family.stars
    await api.toggleItem(t, me)
    assert.equal((await api.load(fid)).family.stars, avant + 1)
    await api.toggleItem({ ...t, done: true }, me)
    assert.equal((await api.load(fid)).family.stars, avant)
    await api.toggleItem({ ...t, done: false }, me)
    assert.equal((await api.load(fid)).family.stars, avant + 1)
  } finally {
    await rm(dossier, { recursive: true, force: true })
  }
})

test('la démo : l’auteur change qui voit un événement ; les préparatifs suivent ou se détachent (Elisa, 20 déc.)', async () => {
  const dossier = await mkdtemp(join(tmpdir(), 'nidoo-acces-evt-'))
  try {
    await build({ entryPoints: ['src/lib/localBackend.ts'], outfile: join(dossier, 'b.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
    const { createLocalBackend } = await import(pathToFileURL(join(dossier, 'b.mjs')))
    stock.clear()
    const api = createLocalBackend()
    await api.start()
    const fid = await api.createFamily({ name: 'Test accès', houseType: 'maison', displayName: 'Moi', avatar: 'panda', color: 'lavande' })
    let state = await api.load(fid)
    const me = state.me.id
    const papa = state.members.find((m) => m.display_name === 'Papa')
    const id = await api.addEvent(fid, me, { title: 'Surprise', kind: 'evenement', starts_at: new Date(Date.now() + 864e5).toISOString(), all_day: true, yearly: false, visibilite: 'famille', visible_par: [] })
    await api.addItem(fid, me, 'tache', 'Acheter les bougies', null, id)
    const db = JSON.parse(stock.get('nidoo.demo.v2'))
    db.families[fid].items.push({ id: 'de-papa', family_id: fid, kind: 'tache', title: 'Gonfler les ballons', done: false, done_by: null, assigned_to: papa.id, created_by: papa.id, created_at: new Date().toISOString(), visibilite: 'famille', visible_par: [], event_id: id })
    stock.set('nidoo.demo.v2', JSON.stringify(db))
    const api2 = createLocalBackend()
    await api2.start()
    let r = await api2.reglerAccesEvenement(id, { visibilite: 'prive', visible_par: [] })
    assert.deepEqual(r, { preparatifs_detaches: 1, liens_retires: 0 })
    state = await api2.load(fid)
    assert.equal(state.events.find((e) => e.id === id).visibilite, 'prive')
    assert.equal(state.items.find((i) => i.title === 'Acheter les bougies').visibilite, 'prive')
    r = await api2.reglerAccesEvenement(id, { visibilite: 'selection', visible_par: [papa.id] })
    state = await api2.load(fid)
    const t = state.items.find((i) => i.title === 'Acheter les bougies')
    assert.deepEqual([t.visibilite, t.visible_par], ['selection', [papa.id]])
    await api2.reglerAccesEvenement(id, { visibilite: 'famille', visible_par: [] })
    state = await api2.load(fid)
    assert.equal(state.items.find((i) => i.title === 'Acheter les bougies').visibilite, 'famille')
  } finally {
    await rm(dossier, { recursive: true, force: true })
  }
})

test('l’heure d’une tâche : gardée avec son jour, partie avec lui, et celle qui revient la garde (Elisa, 26 déc.)', async () => {
  const dossier = await mkdtemp(join(tmpdir(), 'nidoo-heure-'))
  try {
    await build({ entryPoints: ['src/lib/localBackend.ts'], outfile: join(dossier, 'b.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
    const { createLocalBackend } = await import(pathToFileURL(join(dossier, 'b.mjs')))
    stock.clear()
    const api = createLocalBackend()
    const fid = await api.createFamily({ name: 'Martin', houseType: 'maison', displayName: 'Elisa', avatar: 'renarde', color: 'lavande', compagnon: null })
    const me = (await api.load(fid)).me.id
    const la = async (t, fait = false) => (await api.load(fid)).items.find((i) => i.title === t && i.done === fait)
    await api.addItem(fid, me, 'tache', 'Sortir le linge', null, null, undefined, '2099-01-05', null, null, '18:00', 'choisi')
    assert.deepEqual([(await la('Sortir le linge')).heure, (await la('Sortir le linge')).id], ['18:00', 'choisi'])
    // dite à Siri sans jour : pas d'heure toute seule
    await api.addItem(fid, me, 'tache', 'Sans jour', null, null, undefined, null, null, null, '18:00')
    assert.equal((await la('Sans jour')).heure, null)
    await api.updateTask('choisi', { title: 'Sortir le linge', assigned_to: null, heure: '07:15' })
    assert.equal((await la('Sortir le linge')).heure, '07:15')
    // changer autre chose n'y touche pas ; enlever le jour l'enlève
    await api.updateTask('choisi', { title: 'Sortir le linge', assigned_to: null })
    assert.equal((await la('Sortir le linge')).heure, '07:15')
    await api.updateTask('choisi', { title: 'Sortir le linge', assigned_to: null, echeance: null })
    assert.equal((await la('Sortir le linge')).heure, null)
    // celle qui revient garde son heure
    await api.addItem(fid, me, 'tache', 'Donner le médicament', null, null, undefined, new Date().toISOString().slice(0, 10), null, 'jour', '20:00')
    await api.toggleItem(await la('Donner le médicament'), me)
    assert.equal((await la('Donner le médicament')).heure, '20:00')
  } finally {
    await rm(dossier, { recursive: true, force: true })
  }
})
