import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const stock = new Map()
Object.assign(globalThis, {
  localStorage: { getItem: (k) => stock.get(k) ?? null, setItem: (k, v) => stock.set(k, v), removeItem: (k) => stock.delete(k) },
  window: { setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {} },
})

test('une humeur survit à la réouverture, expire à minuit et peut être repartagée puis effacée', async (t) => {
  const dossier = await mkdtemp(join(tmpdir(), 'nidoo-humeur-'))
  try {
    await build({ stdin: { contents: "export { createLocalBackend } from './src/lib/localBackend'; export { isToday } from './src/lib/util'", resolveDir: process.cwd() }, outfile: join(dossier, 'b.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
    const { createLocalBackend, isToday } = await import(pathToFileURL(join(dossier, 'b.mjs')))
    t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 30, 23, 58) })
    let api = createLocalBackend()
    await api.start()
    const fid = await api.createFamily({ name: 'Test humeur', houseType: 'maison', displayName: 'Moi', avatar: 'panda', color: 'lavande' })
    const { me, members } = await api.load(fid)
    const enfant = members.find((m) => !m.user_id)
    await api.setMood(me.id, 'serein', 'Calme')
    await api.setMood(enfant.id, 'heureux', null)
    api = createLocalBackend()
    await api.start()
    const relire = async () => {
      const etat = await api.load(fid)
      assert.deepEqual(etat.me, etat.members.find(m => m.id === me.id))
      assert.equal(etat.members.find(m => m.id === enfant.id).mood, 'heureux')
      return etat.me
    }
    const historique = () => api.mesHumeurs(me.id, '2026-12-01', '2027-01-01')
    assert.deepEqual(await historique(), [{ jour: '2026-12-30', humeur: 'serein', note: 'Calme' }])
    assert.equal((await api.load(fid)).journalHumeurs, undefined)
    assert.deepEqual(await api.mesHumeurs(enfant.id, '2026-12-01', '2027-01-01'), [])
    await assert.rejects(api.humeurPassee(enfant.id, '2026-12-29', 'serein', null))
    await assert.rejects(api.humeurPassee(me.id, '2026-12-31', 'serein', null))
    const avant = await relire()
    assert.equal(avant.mood, 'serein')
    assert.equal(avant.mood_note, 'Calme')
    assert.equal(isToday(avant.mood_at), true)
    t.mock.timers.tick(120000)
    assert.equal(isToday((await relire()).mood_at), false)
    await api.setMood(me.id, 'serein', 'Calme')
    assert.equal(isToday((await relire()).mood_at), true)
    await api.setMood(me.id, 'fatigue', 'Dodo')
    assert.equal((await historique()).length, 2)
    assert.equal((await historique()).find(x => x.jour === '2026-12-31').note, 'Dodo')
    await api.humeurPassee(me.id, '2026-12-30', 'heureux', 'Mon mot privé')
    assert.equal((await relire()).mood, 'fatigue')
    assert.equal((await relire()).mood_note, 'Dodo')
    await api.setMood(me.id, null, 'Dodo')
    const apres = await relire()
    assert.equal(apres.mood, null)
    assert.equal(apres.mood_note, null)
    assert.deepEqual(await historique(), [{ jour: '2026-12-30', humeur: 'heureux', note: 'Mon mot privé' }])
    await api.humeurPassee(me.id, '2026-12-30', null, null)
    await api.humeurPassee(me.id, '2026-11-30', 'bof', null)
    assert.deepEqual(await historique(), [])
    assert.equal((await api.mesHumeurs(me.id, '2026-11-01', '2026-12-01')).length, 1)
  } finally {
    await rm(dossier, { recursive: true, force: true })
  }
})
