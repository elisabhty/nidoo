// La démo suit les mêmes règles que la base (supabase/migrations/20261211120000_cours_partage.sql, testées dans
// supabase/tests/cours_partage_smoke.sql) : l'emploi du temps d'un élève qui a son compte est à lui.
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

test('la démo : le planning de Léa (qui a son compte) est à elle, celui de Noé à la maison', async () => {
  const dossier = await mkdtemp(join(tmpdir(), 'nidoo-cours-'))
  try {
    await build({ entryPoints: ['src/lib/localBackend.ts'], outfile: join(dossier, 'b.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
    const { createLocalBackend } = await import(pathToFileURL(join(dossier, 'b.mjs')))
    let api = createLocalBackend()
    await api.start()
    const fid = await api.createFamily({ name: 'Test cours', houseType: 'maison', displayName: 'Moi', avatar: 'panda', color: 'lavande' })
    const state = await api.load(fid)
    const lea = state.members.find((m) => m.display_name === 'Léa')
    const noe = state.members.find((m) => m.display_name === 'Noé')
    const papa = state.members.find((m) => m.display_name === 'Papa')
    assert.ok(lea.user_id && noe.user_id === null)

    // Léa montre le sien à toute la maison : on le voit (Pronote), on coche le sac, on ne le change pas
    let d = await api.cours(fid)
    assert.ok(d.seances.some((s) => s.member_id === lea.id))
    assert.ok(d.cours.some((c) => c.member_id === noe.id))
    assert.equal(d.partage, null)
    const unCours = { member_id: lea.id, jour: 2, debut: '10:00', fin: '11:00', titre: 'Intrus', salle: null, semaine: 'toutes', preparatifs: [] }
    await assert.rejects(api.ajouterCours(fid, [unCours]), /proprietaire/)
    await assert.rejects(api.reglerSemaineA(fid, lea.id, '2026-12-14'), /proprietaire/)
    await assert.rejects(api.synchroniserCours(fid, lea.id, { oublier: true }), /proprietaire/)
    await api.cocherPret(fid, lea.id, '2026-12-14', 'Calculatrice', true)
    // celui de Noé, à la maison
    await api.ajouterCours(fid, [{ ...unCours, member_id: noe.id, titre: 'Piscine' }])
    const piscine = (await api.cours(fid)).cours.find((c) => c.titre === 'Piscine')
    await api.modifierCours(fid, piscine.id, { salle: 'Bassin' })
    await api.retirerCours(fid, [piscine.id])

    // le mien : privé au départ, puis montré à Papa seulement
    await api.ajouterCours(fid, [{ ...unCours, member_id: state.me.id, titre: 'Yoga' }])
    await api.reglerPartageCours(fid, { mode: 'selection', avec: [papa.id, state.me.id] })
    d = await api.cours(fid)
    assert.deepEqual(d.partage, { member_id: state.me.id, mode: 'selection', avec: [papa.id] })
    await assert.rejects(api.reglerPartageCours(fid, { mode: 'selection', avec: ['inconnu'] }), /maison/)
    await api.reglerPartageCours(fid, { mode: 'famille', avec: [papa.id] })
    assert.deepEqual((await api.cours(fid)).partage.avec, [])

    // Léa repasse en privé : plus rien d'elle, plus rien à cocher ni à relire
    const db = JSON.parse(stock.get('nidoo.demo.v2'))
    db.families[fid].coursDemo.partages = db.families[fid].coursDemo.partages.map((p) => (p.member_id === lea.id ? { ...p, mode: 'prive' } : p))
    stock.set('nidoo.demo.v2', JSON.stringify(db))
    api = createLocalBackend()
    await api.start()
    d = await api.cours(fid)
    assert.ok(!d.seances.some((s) => s.member_id === lea.id))
    assert.ok(!d.enfants.some((e) => e.member_id === lea.id))
    assert.ok(!d.prets.some((p) => p.member_id === lea.id))
    assert.ok(d.cours.some((c) => c.member_id === state.me.id))
    await assert.rejects(api.cocherPret(fid, lea.id, '2026-12-14', 'Calculatrice', false), /proprietaire/)
    await assert.rejects(api.synchroniserCours(fid, lea.id), /proprietaire/)
  } finally {
    await rm(dossier, { recursive: true, force: true })
  }
})
