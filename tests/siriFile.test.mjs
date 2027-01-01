// Ce qui a été dit à Siri sans réseau, écrit à l'ouverture (src/lib/siri.ts, ditASiri.ts) : rien ne se perd, rien ne s'écrit deux
// fois (l'audit du 28 déc.).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { resolve } from 'node:path'
import { loadTs } from './loadTs.mjs'

// (15 h en temps universel, c'est déjà le lendemain à Tokyo)
if (/^(?:Asia|Australia|Pacific)/.test(process.env.TZ ?? '')) process.env.TZ = 'Europe/Paris'

const { aAjouter, contexteSiri, quantiteApres } = await loadTs('src/lib/ditASiri.ts', { sansReact: true })

// l'iPhone et son plugin, remplacés
const fauxPont = { name: 'pont', setup(b) {
  b.onResolve({ filter: /\/pont$/ }, () => ({ path: 'pont', namespace: 'faux' }))
  b.onResolve({ filter: /^virtual:/ }, (a) => ({ path: a.path, external: true }))
  b.onResolve({ filter: /^(react|@capacitor\/.*)$/ }, () => ({ path: 'vide', namespace: 'faux' }))
  b.onLoad({ filter: /^pont$/, namespace: 'faux' }, () => ({ contents: 'export const pont = globalThis.__pont; export const pontSait = () => true' }))
  b.onLoad({ filter: /^vide$/, namespace: 'faux' }, () => ({ contents: 'const x = () => ({}); export const Capacitor = { isNativePlatform: () => false, getPlatform: () => "web" }; export const registerPlugin = x, LocalNotifications = {}; export const useCallback = x, useEffect = x, useRef = x, useState = x, useSyncExternalStore = x, useMemo = x' }))
} }
const memoire = new Map()
globalThis.localStorage = { getItem: (k) => memoire.get(k) ?? null, setItem: (k, v) => memoire.set(k, String(v)), removeItem: (k) => memoire.delete(k) }
let file = []
globalThis.__pont = { siriAttente: async () => ({ liste: [...file] }), siriFait: async ({ ids }) => { file = file.filter((x) => !ids.includes(x.id)) } }
const r = await build({ entryPoints: [resolve('src/lib/siri.ts')], bundle: true, write: false, format: 'esm', target: 'es2022', platform: 'neutral', plugins: [fauxPont], define: { 'import.meta.env': '{}', __NIDOO_CERVEAU__: '"x"' }, logLevel: "error" })
const { ramasserSiri } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'))

const dit = (id, ligne, o = {}) => ({ id, ligne: JSON.stringify(ligne), famille: 'f', ...o })
const course = (titre) => ({ genre: 'course', titre })
const tache = (titre, o = {}) => ({ genre: 'tache', titre, echeance: null, heure: null, repete: null, categorie: null, qui: [], ...o })
const evt = (titre, starts_at, o = {}) => ({ genre: 'evenement', titre, kind: 'rdv', starts_at, all_day: false, ends_on: null, repete: null, lieu: null, description: null, members: [], ...o })
const maison = (o = {}) => ({ family: { id: 'f' }, me: { id: 'moi' }, items: [], events: [], moments: [], ...o })
const vide = { items: [], events: [] }

test('deux « Dentiste » le même jour, à deux heures : les deux se notent ; à la même heure, une fois', () => {
  const a = evt('Dentiste', '2026-12-30T08:00:00.000Z'), b = evt('Dentiste', '2026-12-30T15:00:00.000Z')
  assert.equal(aAjouter([dit('1', a), dit('2', b)], 'f', vide).ecrire.length, 2)
  const vu = { items: [], events: [{ title: 'Dentiste', kind: 'rdv', starts_at: a.starts_at }] }
  assert.deepEqual(aAjouter([dit('1', a), dit('2', b)], 'f', vu), { ecrire: [{ ids: ['2'], ligne: b }], regles: ['1'] })
  // noté pour toute la journée : c'est le même
  assert.equal(aAjouter([dit('2', b)], 'f', { items: [], events: [{ title: 'Dentiste', kind: 'rdv', starts_at: '2026-12-30T08:00:00.000Z', all_day: true }] }).ecrire.length, 0)
  // un anniversaire est noté à la naissance
  const fete = evt('Mamie', '2027-03-03T08:00:00.000Z', { kind: 'anniversaire', all_day: true })
  assert.equal(aAjouter([dit('3', fete)], 'f', { items: [], events: [{ title: 'Mamie', kind: 'anniversaire', starts_at: '1955-03-03T08:00:00.000Z', all_day: true }] }).ecrire.length, 0)
})

test('la même tâche un autre jour est une autre tâche', () => {
  const vu = { items: [{ kind: 'tache', title: 'Sortir les poubelles', done: false, echeance: '2026-12-29' }], events: [] }
  assert.equal(aAjouter([dit('1', tache('Sortir les poubelles', { echeance: '2026-12-30' }))], 'f', vu).ecrire.length, 1)
  assert.equal(aAjouter([dit('1', tache('Sortir les poubelles', { echeance: '2026-12-29' }))], 'f', vu).ecrire.length, 0)
  // la même, dite deux fois : l'iPhone lui donne deux identifiants, elle ne s'écrit qu'une fois
  assert.equal(aAjouter([dit('1', { ...tache('Appeler Papi'), id: 'a' }), dit('2', { ...tache('Appeler Papi'), id: 'b' })], 'f', vide).ecrire.length, 1)
})

test('les quantités comptent, sans doubler ce qui est déjà parti', () => {
  assert.equal(quantiteApres('', '2'), '2')
  assert.equal(quantiteApres('2', '3'), '5')
  assert.equal(quantiteApres('500 g', '1 kg'), '1500 g')
  assert.equal(quantiteApres('2', ''), null)
  assert.equal(quantiteApres('2', '2'), null)
  const vu = { items: [{ id: 'i', kind: 'course', title: 'Lait', done: false }], events: [] }
  assert.deepEqual(aAjouter([dit('1', course('Laits · 2'))], 'f', vu), { ecrire: [{ ids: ['1'], ligne: course('Lait · 2'), item: 'i' }], regles: [] })
  assert.deepEqual(aAjouter([dit('1', course('Lait'))], 'f', vu), { ecrire: [], regles: ['1'] })
  assert.deepEqual(aAjouter([dit('1', course('Lait · 1 l')), dit('2', course('Lait · 2 l'))], 'f', vide).ecrire, [{ ids: ['1', '2'], ligne: course('Lait · 3 l') }])
})

test('Siri garde l’agenda le plus proche, et ce qui revient, même noté il y a longtemps', () => {
  const now = Date.parse('2026-12-28T12:00:00Z'), e = (id, starts_at, o = {}) => ({ id, title: id, kind: 'rdv', starts_at, all_day: false, lieu: null, members: [], repete: null, ...o })
  const events = [...Array.from({ length: 360 }, (_, i) => e(`j${i}`, new Date(now + (i + 1) * 864e5).toISOString())), e('Mamie', '1955-03-03T08:00:00Z', { kind: 'anniversaire', yearly: true }), e('judo', '2023-09-06T14:00:00Z', { repete: 'semaine' }), e('vieux', '2020-01-01T10:00:00Z')]
  const l = contexteSiri({ me: { id: 'e' }, members: [], endroits: [], events }, now).evenements.map((x) => x.id)
  assert.equal(l.length, 300)
  assert.ok(l.includes('j0') && l.includes('Mamie') && l.includes('judo') && !l.includes('vieux') && !l.includes('j359'))
})

test('une ligne refusée n’arrête pas les suivantes ; au troisième refus, on le dit et on l’enlève', async () => {
  file = [dit('1', course('Refusé')), dit('2', course('Pain'))]
  const ecrits = [], perdus = [], o = { perdu: (n) => perdus.push(n) }
  const api = { addItem: async (_f, _m, _k, t) => { if (t === 'Refusé') throw new Error('violates check constraint'); ecrits.push(t) } }
  assert.deepEqual(await ramasserSiri(api, maison(), o), ['Pain'])
  assert.deepEqual([ecrits, perdus, file.map((x) => x.id)], [['Pain'], [], ['1']])
  await ramasserSiri(api, maison(), o)
  assert.deepEqual([perdus, file.length], [[], 1])
  await ramasserSiri(api, maison(), o)
  assert.deepEqual([perdus, file.length], [['Refusé'], 0])
  // sans personne pour l'entendre (la présentation de Siri), rien n'est compté ni enlevé
  file = [dit('3', course('Refusé'))]
  for (let i = 0; i < 5; i++) await ramasserSiri(api, maison())
  assert.equal(file.length, 1)
})

test('sans réseau, tout reste dans l’iPhone', async () => {
  file = [dit('1', course('Lait')), dit('2', course('Pain'))]
  await assert.rejects(ramasserSiri({ addItem: async () => { throw new Error('Load failed') } }, maison(), { perdu: () => assert.fail() }))
  assert.equal(file.length, 2)
})

test('la maison est relue avant d’écrire : ce que le serveur a déjà reçu ne s’écrit pas deux fois', async () => {
  file = [dit('1', course('Mangue')), dit('2', { genre: 'mot', titre: 'Je rentre tard' }), dit('3', { genre: 'envie', titre: 'Casque', pour: null, occasion: 'noel', prix: '' })]
  const api = new Proxy({ envies: async () => ({ wishes: [{ owner_id: 'moi', title: 'casque', received: false }] }) }, { get: (o, k) => o[k] ?? (async () => assert.fail(`${String(k)} : déjà écrit`)) })
  const relue = maison({ items: [{ id: 'i', kind: 'course', title: 'Mangue', done: false }], moments: [{ member_id: 'moi', body: 'Je rentre tard', created_at: new Date().toISOString() }] })
  await ramasserSiri(api, maison(), { relire: async () => relue })
  assert.equal(file.length, 0)
})

test('changer de maison pendant l’écriture : chaque ligne va dans la sienne', async () => {
  file = [dit('1', course('Lait')), dit('2', course('Pain'), { famille: 'g' })]
  const ou = [], api = { addItem: async (f, _m, _k, t) => { await new Promise((r) => setTimeout(r, 20)); ou.push(`${f}:${t}`) } }
  await Promise.all([ramasserSiri(api, maison()), ramasserSiri(api, maison({ family: { id: 'g' } }))])
  assert.deepEqual([ou, file.length], [['f:Lait', 'g:Pain'], 0])
})

test('un mot que cette version ne connaît pas n’est pas cru écrit', async () => {
  file = [dit('1', { genre: 'demain', titre: 'x' })]
  await ramasserSiri({}, maison())
  assert.equal(file.length, 1)
})

const { readFileSync } = await import('node:fs')
const swift = (f) => readFileSync(`ios/App/${f}`, 'utf8')
test('côté iPhone : rien ne se jette, et ce que Siri annonce est vraiment fait', () => {
  const file = swift('Partage/SiriListe.swift'), libre = swift('NidooSiri/IntentHandler.swift'), raccourcis = swift('App/SiriRaccourcis.swift')
  // la centième demande ne chasse plus la plus ancienne ; chacune a son entrée dans le trousseau
  assert.doesNotMatch(file, /suffix\(100\)/)
  assert.match(file, /Coffre\.ecrire\("\\\(cle\)\|\\\(a\.id\)", \$0\)/)
  // un refus du serveur n'est pas une panne de réseau, et ne se dit pas « c'est noté »
  assert.match(file, /if case \.refus\(Self\.cleInconnue\) = r \{ return Reponse\(attend: true, debranche: true\) \}/)
  assert.match(raccourcis, /if r\.debranche \{ return/)
  assert.equal(libre.match(/debranche/g).length, 3)
  // seulement ce qui est supprimé
  assert.match(libre, /r\.deletedTasks = faits\.isEmpty \? nil : faits/)
  // une recherche sans résultat n'affiche plus toute la liste
  assert.doesNotMatch(libre, /v\.isEmpty \? l : v/)
  // un câlin et du lait, dans la phrase libre, la note et les raccourcis
  assert.equal((libre.match(/GesteDit\.separer/g).length), 2)
  assert.match(raccourcis, /GesteDit\.separer\(texte/)
})

test('le cerveau appris à distance passe les mêmes épreuves que l’iPhone lui fait passer', async () => {
  const { runInNewContext } = await import('node:vm')
  const c = { Intl }
  runInNewContext(swift('Partage/cerveau.js'), c)
  const epreuves = [...swift('Partage/Cerveau.swift').matchAll(/\(#"(\{.*?\})"#, \[(.*?)\]\),/g)]
  assert.ok(epreuves.length >= 5)
  for (const [, demande, attendus] of epreuves) {
    const r = c.lire(demande, '{"moi":"","membres":[]}')
    for (const [, a] of attendus.matchAll(/#"(.*?)"#/g)) assert.ok(r.includes(a), `${demande} : ${a}`)
  }
})
test('une dépense, un petit mot, un câlin : écrits à l’ouverture, à la bonne personne, et chacun une fois', async () => {
  const faits = []
  const api = { noterDepense: async (f, d) => { faits.push(['depense', f, d.id, d.ou, d.total, d.poste]) }, sendThought: async (f, de, a, k, t) => { faits.push([k, a, t ?? '']) } }
  const cafe = { genre: 'depense', titre: 'Café', total: 300, poste: 'sorties', jour: '2026-12-28' }
  file = [dit('d1', cafe), dit('d2', cafe), dit('p1', { genre: 'petitmot', titre: 'Je rentre', pour: 'paul' }), dit('p2', { genre: 'petitmot', titre: 'Je rentre', pour: 'lea' }), dit('g1', { genre: 'geste', titre: 'Câlin', pour: 'lea', k: 'calin' })]
  await ramasserSiri(api, maison())
  // deux cafés au même prix : deux dépenses, chacune avec l'identifiant de sa demande (renvoyée, elle ne compte pas deux fois)
  assert.deepEqual(faits, [['depense', 'f', 'd1', 'Café', 300, 'sorties'], ['depense', 'f', 'd2', 'Café', 300, 'sorties'], ['mot', 'paul', 'Je rentre'], ['mot', 'lea', 'Je rentre'], ['calin', 'lea', '']])
  assert.equal(file.length, 0)
})
test('tout ce que Siri redemande est dans le résumé du raccourci : sinon iOS ne pose pas la question', () => {
  const swift = readFileSync('ios/App/App/SiriRaccourcis.swift', 'utf8')
  let vus = 0
  for (const bloc of swift.split(/\nstruct /).slice(1).filter((x) => /^\w+: AppIntent \{/.test(x))) {
    const nom = bloc.match(/^\w+/)[0], resume = bloc.match(/parameterSummary: some ParameterSummary \{(.*)\}/)?.[1] ?? ''
    for (const [, p] of bloc.matchAll(/\$(\w+)\.(?:requestValue|needsValueError)\(/g)) { vus++; assert.ok(resume.includes(`$${p}`), `${nom} : $${p}`) }
  }
  assert.ok(vus > 12, `${vus}`)
})
