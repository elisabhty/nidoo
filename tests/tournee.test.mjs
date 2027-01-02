import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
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


const { tournee, lireTournee, lireIdee, ideeDeRecette, comptes, sansEmoji } = await loadTs('src/lib/tournee.ts')
const { LES_RECETTES } = await loadTs('src/lib/recettes.ts')
const LANGUES = ['fr', 'en', 'es', 'pt', 'it', 'de'], idees = (t) => t.groupes.flatMap((g) => g.l)
test('les quatre demandes restent lisibles dans les six langues et respectent les choix libres', () => {
  for (const depart of LANGUES) for (const arrivee of LANGUES) {
    const types = tournee(depart).types
    assert.equal(types.length, 4)
    types.forEach((t, i) => {
      const lu = lireTournee(t.question, arrivee), attendu = tournee(arrivee).types[i]
      assert.equal(lu.question, attendu.question)
      // chaque proposition, écrite dans une langue, se lit dans l'autre (un « Cappuccino » est le même partout)
      idees(t).forEach((x, j) => assert.equal(lu.lire(x.dit).nom, idees(attendu)[j].nom, `${depart} → ${arrivee} : ${x.dit}`))
      assert.equal(lu.lire('شاي بالنعناع').nom, 'شاي بالنعناع')
      assert.equal(lu.lire('Le gâteau de Mamie').nom, 'Le gâteau de Mamie')
    })
    assert.equal(lireTournee('Sortie dimanche ?', arrivee), null)
  }
})
test('les demandes publiées avant le 2 janvier se lisent toujours', () => {
  assert.equal(lireTournee('🌅 Petit-déjeuner · Qui veut quoi ?', 'en').nom, 'Breakfast')
  assert.equal(lireTournee('🌅 Pequeno-almoço · Quem quer o quê?', 'fr').nom, 'Petit-déjeuner')
  const en = (x) => lireIdee(x, 'en').nom
  assert.deepEqual(['☕ Café', '🍵 Thé', '🧃 Jus', '🍎 Pomme', '🍪 Cookie', '🍌 Banane', '🥐 Croissant', '🥣 Céréales', '🍳 Œufs', '🍕 Pizza', '🥗 Salade', '🍜 Nouilles'].map(en), ['Coffee', 'Tea', 'Juice', 'Apple', 'Cookie', 'Banana', 'Croissant', 'Cereal', 'Eggs', 'Pizza', 'Salad', 'Noodles'])
  assert.deepEqual(['🧃 Sumo', '🍪 Bolacha', '🥣 Cereais', '🍪 Keks'].map((x) => lireIdee(x, 'fr').nom), ['Jus', 'Cookie', 'Céréales', 'Cookie'])
})
test('le petit-déj a ses cafés, le goûter ses biscuits, et chaque proposition a son image', () => {
  const [repas, boissons, gouter, matin] = tournee('fr').types, noms = (t) => idees(t).map((x) => x.nom)
  for (const n of ['Cappuccino', 'Expresso', 'Café latte', 'Croissant', 'Tartines']) assert.ok(noms(matin).includes(n), n)
  for (const n of ['Cookie', 'Petit LU', 'Prince', 'Madeleine', 'Compote']) assert.ok(noms(gouter).includes(n), n)
  for (const n of ['Cappuccino', 'Chocolat chaud', 'Citronnade maison', 'Eau']) assert.ok(noms(boissons).includes(n), n)
  for (const l of LANGUES) for (const t of tournee(l).types) {
    assert.ok(existsSync(`public/${t.art.slice(2)}`), t.art)
    assert.equal(new Set(idees(t).map((x) => x.nom)).size, idees(t).length, `${l} ${t.nom} : pas deux fois la même`)
    for (const x of idees(t)) { assert.ok(x.nom && existsSync(`public/${x.image.slice(2)}`), `${l} ${x.nom}`); assert.ok(x.dit.length <= 80); assert.equal(sansEmoji(x.dit), x.nom) }
  }
  assert.ok(noms(repas).includes('Pizza'))
})
test('une recette se propose sous son nom, et se retrouve avec son image', () => {
  for (const r of LES_RECETTES) if (r.cat !== 'liste') {
    const i = ideeDeRecette(r)
    assert.ok(i.dit.length >= 3 && i.dit.length <= 80 && i.dit.endsWith(r.nom), r.nom)
    const lu = lireIdee(i.dit, 'fr')
    assert.equal(lu.nom, r.nom)
    assert.ok(lu.image, r.nom)
  }
  assert.deepEqual(lireIdee('Le gâteau de Mamie', 'fr'), { emoji: '', nom: 'Le gâteau de Mamie', image: null, dit: 'Le gâteau de Mamie' })
  assert.equal(lireIdee('🎉', 'fr').nom, '🎉')
})
test('ce qu’il y a à préparer, le plus demandé d’abord', () => {
  const v = (i) => ({ option_index: i })
  assert.deepEqual(comptes(['☕ Expresso', '☕ Cappuccino', '🥐 Croissant'], [v(1), v(0), v(1)], 'en').map((x) => [x.idee.nom, x.n]), [['Cappuccino', 2], ['Espresso', 1]])
  // un cappuccino et un croissant pour la même personne ; une liste vide ne demande plus rien, même si `option_index` reste
  const w = (...choix) => ({ option_index: choix[0] ?? 0, choix })
  assert.deepEqual(comptes(['☕ Expresso', '☕ Cappuccino', '🥐 Croissant'], [w(1, 2), v(1), w()], 'fr').map((x) => [x.idee.nom, x.n]), [['Cappuccino', 2], ['Croissant', 1]])
  // et pour qui (Elisa, 2 janv. : « voir qui a choisi quoi pour faire la préparation »)
  assert.deepEqual(comptes(['☕ Cappuccino', '🥐 Croissant'], [{ ...w(0, 1), member_id: 'moi' }, { ...w(0), member_id: 'papa' }], 'fr').map((x) => [x.idee.nom, x.qui]), [['Cappuccino', ['moi', 'papa']], ['Croissant', ['moi']]])
})

test('la base reconnaît les mêmes demandes que l’appli (le widget y ajoute ou retire une réponse)', () => {
  const sql = readFileSync('supabase/migrations/20270102100000_plusieurs_reponses.sql', 'utf8'), f = sql.slice(sql.indexOf('create function private.qui_veut_quoi'), sql.indexOf('revoke all on function private.qui_veut_quoi'))
  const [titres, types] = [...f.matchAll(/array\[([^\]]+)\]/g)].map((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]))
  for (const l of LANGUES) for (const t of tournee(l).types) {
    const [type, titre] = t.question.split(' · ')
    assert.ok(titres.includes(titre) && types.includes(type), t.question)
  }
  for (const titre of titres) for (const type of types) assert.ok(lireTournee(`${type} · ${titre}`, 'fr'), `${type} · ${titre}`)
})

test('les réponses des proches, changement de choix et relecture depuis le fil', async () => {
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

    const t = tournee('fr').types[1], choix = idees(t).slice(0, 3).map((x) => x.dit)
    await api.postMoment(fid, me, {body:t.question, pollOptions:choix})
    const m = (await api.load(fid)).moments.find(m => m.body === t.question)
    await api.votePoll(m, me, 0)
    await api.votePoll(m, papa.id, 0)
    await api.votePoll(m, jo.id, 1)
    await api.votePoll(m, me, 1)
    await assert.rejects(api.votePoll(m, me, 9))
    const votes = (await api.load(fid)).pollVotes.filter(v => v.moment_id === m.id)
    assert.equal(votes.length, 3)
    assert.deepEqual(choix.map((_,j) => votes.filter(v => v.option_index === j).length), [1,2,0])

    // plusieurs réponses, une de moins, puis plus aucune
    const miennes = async () => { const v = (await api.load(fid)).pollVotes.filter(v => v.moment_id === m.id && v.member_id === me); assert.equal(v.length, 1); return v[0].choix }
    await api.votePoll(m, me, [0, 2]); assert.deepEqual(await miennes(), [0, 2])
    await api.votePoll(m, me, [2]); assert.deepEqual(await miennes(), [2])
    await api.votePoll(m, me, []); assert.deepEqual(await miennes(), [])
    await assert.rejects(api.votePoll(m, me, [0, 9]))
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
