// Plusieurs budgets (Elisa, 27 déc. : « genre budget vacances… on pourra créer des budgets ») : chacun son total, et l'image qui suit le nom.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { loadTs } from './loadTs.mjs'

const E = await loadTs('src/lib/enveloppes.ts'), B = await loadTs('src/lib/budget.ts')
const dep = (ou, total, jour, o = {}) => ({ id: ou, ou, total, jour, poste: 'autres', articles: [], prive: false, mensuel: false, par: 'moi', le: `${jour}T10:00:00Z`, ...o })
const env = (id, o = {}) => ({ id, nom: id, image: 'avion', montant: null, mensuel: false, par: 'moi', regle: true, voient: ['moi'], range: null, total: 0, acces: { visibilite: 'prive', visible_par: [] }, ...o })

test('un seul budget à la fois : rien des vacances dans la maison, rien de la maison dans les vacances', () => {
  const etat = { ouvert: true, voient: ['moi', 'papa'], budget: { repere: 60000, par: 'moi', regle: true, acces: { visibilite: 'selection', visible_par: ['papa'] } },
    autres: [env('ski', { montant: 180000 }), env('poche', { montant: 2000, mensuel: true })],
    depenses: [dep('Pain', 640, '2026-12-20'), dep('Chalet', 74000, '2026-08-02', { enveloppe: 'ski' }), dep('Surprise', 5000, '2026-12-01', { enveloppe: 'ski', prive: true }), dep('Musique', 999, '2026-12-05', { enveloppe: 'poche' }), dep('Cinéma', 800, '2026-11-05', { enveloppe: 'poche' })] }
  const maison = E.vuDans(etat, null), ski = E.vuDans(etat, 'ski')
  assert.deepEqual([maison.depenses.map((d) => d.ou), maison.budget.repere, maison.voient.length], [['Pain'], 60000, 2])
  assert.deepEqual([ski.depenses.map((d) => d.ou), ski.budget.repere, ski.voient], [['Chalet', 'Surprise'], 180000, ['moi']])
  assert.equal(B.totalDuMois(maison.depenses, '2026-12'), 640)
  // en tout : peu importe le mois ; au mois : celui-ci seulement ; jamais le privé
  assert.deepEqual([E.depenseDans(etat.depenses, etat.autres[0], '2026-12'), E.depenseDans(etat.depenses, etat.autres[1], '2026-12')], [74000, 999])
  // un budget qu'on ne voit plus : rien, plutôt que la maison à sa place
  assert.deepEqual([E.vuDans(etat, 'parti').budget, E.vuDans(etat, 'parti').depenses], [null, []])
})

test('l’image suit le nom, dans les six langues ; ce qui précise passe avant « vacances »', () => {
  const vus = { avion: ['Vacances', 'Voyage au Japon', 'Vacation', 'Vacaciones', 'Férias', 'Urlaub', 'Vacanze'], montagne: ['Vacances au ski', 'Ski trip', 'Montaña'], plage: ['Vacances d’été', 'Vacances à la mer', 'Beach holiday', 'Praia'], sapin: ['Noël', 'noel 2026', 'Christmas', 'Navidad', 'Natal', 'Weihnachten'],
    travaux: ['Travaux', 'Travaux salle de bain', 'Rénovation cuisine', 'Reformas'], voiture: ['Voiture', 'Permis de Léa', 'Car', 'Carro'], cartable: ['Rentrée', 'École', 'Back to school', 'Schule'], poussette: ['Bébé', 'Naissance', 'Baby'], gateau: ['Anniversaire de Noé', 'Birthday', 'Geburtstag'],
    alliances: ['Mariage', 'Wedding', 'Hochzeit'], patte: ['Chat', 'Chien', 'Croquettes', 'Hund'], tirelire: ['Argent de poche', 'Imprévus', 'Taschengeld'], valise: ['Week-end à Rome', 'Weekend'], vetements: ['Vêtements', 'Ropa'], telephone: ['Téléphone'], abonnements: ['Abonnements', 'Streaming'], beaute: ['Coiffeur', 'Cils'], logement: ['Loyer'], impots: ['Impôts'], livres: ['Livres'], carton: ['Déménagement', 'Umzug'] }
  for (const [k, l] of Object.entries(vus)) for (const n of l) assert.equal(E.imageDuNom(n), k, n)
  for (const n of ['', 'Projet secret', 'Pour plus tard']) assert.equal(E.imageDuNom(n), null, n)
})

test('chaque image existe ; une image inconnue montre la tirelire', () => {
  for (const { k } of E.imagesDeBudget) assert.ok(existsSync(new URL(`../public/art/${E.artDuBudget(k)}.webp`, import.meta.url)), k)
  assert.deepEqual([E.artDuBudget(null), E.artDuBudget('venue-plus-tard')], ['mochi/logement', 'mochi/epargne'])
  for (const m of ['2026-12-27', '2026-09-01', '2026-03-01']) for (const x of E.idees(m)) assert.ok(E.imagesDeBudget.some((i) => i.k === x.image) && x.nom.length <= E.NOM_MAX, x.nom)
  assert.deepEqual([E.idees('2026-12-27')[0].nom, E.idees('2026-08-27')[0].nom, E.idees('2026-03-27')[0].nom], ['Noël', 'Rentrée', 'Vacances'])
})

test('le même total dans un autre budget n’est pas « déjà noté » : l’électricité de la maison n’est pas le restaurant du ski', () => {
  const l = [dep('Électricité', 6200, '2026-12-15', { mensuel: true })]
  assert.ok(B.dejaNote({ id: 'x', total: 6200, jour: '2026-12-27' }, l))
  assert.ok(!B.dejaNote({ id: 'x', total: 6200, jour: '2026-12-27', enveloppe: 'ski' }, l))
  // le même jour, si : le ticket a pu être noté dans l'autre
  assert.ok(B.dejaNote({ id: 'x', total: 6200, jour: '2026-12-15', enveloppe: 'ski' }, l))
})

test('créer un budget : à l’écran tout de suite, et plus rien si le serveur refuse', async () => {
  const { creerBudget } = await loadTs('src/lib/budgetVivant.ts')
  globalThis.document ??= { addEventListener() {}, removeEventListener() {}, visibilityState: 'visible' }
  globalThis.window ??= globalThis
  let marche = true
  const base = { ouvert: false, voient: [], budget: null, depenses: [dep('Chalet', 74000, '2026-08-02', { enveloppe: 'ski' })], autres: [env('ski')] }, vus = []
  const oui = (f) => async (...a) => { if (!marche) throw new Error('réseau'); vus.push(a.slice(1)); f?.(...a) }
  const api = { budget: async () => structuredClone(base), noterDepense: oui((_, d) => base.depenses.push({ ...d, par: 'moi', le: '2026-12-27T10:00:00Z' })), garderEnveloppe: oui((_, x) => base.autres.push(env(x.id, { ...x, acces: x.acces ?? { visibilite: 'prive', visible_par: [] } }))), rangerEnveloppe: oui(), supprimerEnveloppe: oui(), ecouterBudget: () => () => {} }
  const b = creerBudget(api, 'f', 'moi'), stop = b.ecouter(() => {})
  await new Promise((ok) => setTimeout(ok, 5))
  const neuf = { id: 'noel', nom: 'Noël', image: 'sapin', montant: 30000, mensuel: false, acces: { visibilite: 'selection', visible_par: ['papa'] } }
  const p = b.garderEnveloppe(neuf)
  assert.deepEqual([b.lire().etat.autres.at(-1).nom, b.lire().etat.autres.at(-1).voient, b.lire().etat.autres.at(-1).regle], ['Noël', ['moi', 'papa'], true])
  assert.equal(await p, true)
  // sans la maison ouverte, une dépense dans un budget à part s'affiche quand même tout de suite
  const q = b.noter({ ...dep('Jouets', 3990, '2026-12-27'), enveloppe: 'noel' })
  assert.ok(b.lire().etat.depenses.some((d) => d.enveloppe === 'noel'))
  assert.equal(await q, true)
  await new Promise((ok) => setTimeout(ok, 5))
  marche = false
  assert.equal(await b.supprimerEnveloppe('ski'), false)
  assert.equal(await b.rangerEnveloppe('ski', true), false)
  await new Promise((ok) => setTimeout(ok, 5))
  assert.deepEqual([b.lire().etat.autres.map((x) => x.id), b.lire().etat.autres[0].range, b.lire().etat.depenses.some((d) => d.enveloppe === 'ski')], [['ski', 'noel'], null, true], 'refusé : tout revient')
  stop()
})

test('la base : l’appli d’avant ne voit que la maison, et la première dépense d’un budget à part n’ouvre pas la maison', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261227170000_plusieurs_budgets.sql', import.meta.url), 'utf8')
  assert.match(sql, /function public\.lire_budget\(p_family uuid, p_depuis date\)[\s\S]*?d\.enveloppe is null and d\.jour >= p_depuis/)
  assert.match(sql, /b\.family_id is null and p_enveloppe is null and not coalesce\(p_prive, false\)/)
  assert.match(sql, /p_enveloppe uuid default null/)
})

test('la démo suit les mêmes règles que la base (supabase/tests/enveloppes_smoke.sql)', async () => {
  const stock = new Map(), dossier = await mkdtemp(join(tmpdir(), 'nidoo-budgets-'))
  globalThis.localStorage = { getItem: (k) => stock.get(k) ?? null, setItem: (k, v) => stock.set(k, v), removeItem: (k) => stock.delete(k) }
  globalThis.window ??= globalThis
  try {
    await build({ entryPoints: ['src/lib/localBackend.ts'], outfile: join(dossier, 'b.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
    const { createLocalBackend } = await import(pathToFileURL(join(dossier, 'b.mjs')))
    const api = createLocalBackend()
    await api.start()
    const f = await api.createFamily({ name: 'Test', houseType: 'maison', displayName: 'Moi', avatar: 'panda', color: 'lavande' }), papa = (await api.load(f)).members.find((m) => m.display_name === 'Papa').id
    const avant = await api.budget(f, '2020-01-01'), maison = avant.depenses.filter((d) => !d.enveloppe).length
    assert.deepEqual([avant.autres.map((x) => x.nom), avant.autres[0].total], [['Vacances au ski'], 122240])
    await api.garderEnveloppe(f, { id: 'noel', nom: '  Noël ', image: 'sapin', montant: 30000, mensuel: false, acces: { visibilite: 'selection', visible_par: [papa, 'inconnu'] } })
    const d = { id: 'j', ou: 'Jouets', total: 3990, jour: new Date().toISOString().slice(0, 10), poste: 'cadeaux', articles: [], prive: false, mensuel: false, enveloppe: 'noel' }
    await api.noterDepense(f, d)
    let e = await api.budget(f, '2020-01-01'), noel = e.autres.at(-1)
    assert.deepEqual([noel.nom, noel.voient.length, noel.total, noel.acces.visible_par], ['Noël', 2, 3990, [papa]])
    assert.equal(e.depenses.filter((x) => !x.enveloppe).length, maison, 'la maison n’a pas bougé')
    await assert.rejects(api.noterDepense(f, { ...d, id: 'k', enveloppe: 'inconnu' }))
    await assert.rejects(api.garderEnveloppe(f, { id: 'vide', nom: '   ', image: 'sapin', montant: null, mensuel: false, acces: null }))
    // la remettre dans la maison, puis l'y reprendre
    await api.noterDepense(f, { ...d, enveloppe: null })
    assert.equal((await api.budget(f, '2020-01-01')).autres.at(-1).total, 0)
    await api.noterDepense(f, d)
    await api.rangerEnveloppe(f, 'noel', true)
    assert.ok((await api.budget(f, '2020-01-01')).autres.at(-1).range)
    await api.supprimerEnveloppe(f, 'noel')
    e = await api.budget(f, '2020-01-01')
    assert.deepEqual([e.autres.length, e.depenses.some((x) => x.id === 'j')], [1, false])
  } finally {
    await rm(dossier, { recursive: true, force: true })
  }
})
