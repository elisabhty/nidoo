import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { loadTs } from './loadTs.mjs'

const stock = new Map()
Object.assign(globalThis, {
  localStorage: { getItem: (k) => stock.get(k) ?? null, setItem: (k, v) => stock.set(k, v), removeItem: (k) => stock.delete(k) },
  window: { setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {} },
})


const { tournee, lireTournee } = await loadTs('src/lib/tournee.ts')
test('les quatre demandes restent lisibles dans les six langues et respectent les choix libres', () => {
  const langues = ['fr','en','es','pt','it','de']
  for (const depart of langues) for (const arrivee of langues) {
    const types = tournee(depart).types
    assert.equal(types.length, 4)
    types.forEach((t, i) => {
      const lu = lireTournee(t.question, arrivee)
      const attendu = tournee(arrivee).types[i]
      assert.equal(lu.question, attendu.question)
      assert.deepEqual(t.choix.map(lu.traduire), attendu.choix)
      assert.equal(lu.traduire('شاي بالنعناع'), 'شاي بالنعناع')
    })
    assert.equal(lireTournee('Sortie dimanche ?', arrivee), null)
  }
})

test('une réponse par proche, changement de choix et relecture depuis le fil', async () => {
  const dossier = await mkdtemp(join(tmpdir(), 'nidoo-tournee-'))
  try {
    await build({ entryPoints: ['src/lib/localBackend.ts'], outfile: join(dossier, 'b.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
    const { createLocalBackend } = await import(pathToFileURL(join(dossier, 'b.mjs')))
    let api = createLocalBackend()
    await api.start()
    const fid = await api.createFamily({ name: 'Test repas', houseType: 'maison', displayName: 'Moi', avatar: 'panda', color: 'lavande' })
    let state = await api.load(fid)
    const me = state.me.id
    const papa = state.members.find((m) => m.display_name === 'Papa')
    const jo = state.members.find((m) => m.display_name === 'Mamie Jo')

    const t = tournee('fr').types[1]
    await api.postMoment(fid, me, {body:t.question, pollOptions:t.choix})
    const m = (await api.load(fid)).moments.find(m => m.body === t.question)
    await api.votePoll(m, me, 0)
    await api.votePoll(m, papa.id, 0)
    await api.votePoll(m, jo.id, 1)
    await api.votePoll(m, me, 1)
    await assert.rejects(api.votePoll(m, me, 9))
    const votes = (await api.load(fid)).pollVotes.filter(v => v.moment_id === m.id)
    assert.equal(votes.length, 3)
    assert.deepEqual(t.choix.map((_,j) => votes.filter(v => v.option_index === j).length), [1,2,0])
  } finally {
    await rm(dossier, { recursive:true, force:true })
  }
})

test('les flèches parcourent les demandes sans mélange, même après une nouvelle publication ou suppression', async () => {
  const { pageTournee } = await loadTs('src/lib/tournee.ts')
  const a = { id: 'repas' }, b = { id: 'boissons' }, c = { id: 'gouter' }
  assert.deepEqual(pageTournee([b,a], null), { index: 0, actuelle: b, recente: null, ancienne: a })
  assert.deepEqual(pageTournee([b,a], 'repas'), { index: 1, actuelle: a, recente: b, ancienne: null })
  assert.deepEqual(pageTournee([c,b,a], 'boissons'), { index: 1, actuelle: b, recente: c, ancienne: a })
  assert.deepEqual(pageTournee([c,a], 'boissons'), { index: 0, actuelle: c, recente: null, ancienne: a })
  assert.deepEqual(pageTournee([], 'boissons'), { index: 0, actuelle: null, recente: null, ancienne: null })
})
