// L'essai international du 1er janvier 2027 (Elisa : « fais une vérification des fonctionnalités avec des tests internationaux : widgets,
// listes, tâches, conflits… ») : ce qui cassait quand une famille écrit dans une autre langue, vit à plusieurs fuseaux, ou agit à
// plusieurs en même temps. La base : supabase/tests/essai_international_smoke.sql ; l'iPhone : ci/calendriers/essais.swift.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const C = await loadTs('src/lib/courses.ts'), O = await loadTs('src/lib/orthographe.ts'), N = await loadTs('src/lib/nettoyageCourses.ts'), T = await loadTs('src/lib/ajoutTache.ts')
const F = await loadTs('src/lib/fuseau.ts'), { Davance } = await loadTs('src/lib/davance.ts'), { seulementLeChange } = await loadTs('src/lib/evenementChange.ts'), P = await loadTs('src/lib/phrase.ts')
const { aAjouter } = await loadTs('src/lib/ditASiri.ts', { sansReact: true })
const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

const AILLEURS = ['حليب', 'خبز', 'بيض', 'Молоко', 'Хлеб', '牛奶', '鸡蛋', 'Γάλα', 'Ψωμί', 'חלב', 'לחם', '🍎', '🥖']
const ligne = (title, i, o = {}) => ({ id: `l${i}`, title, created_by: 'moi', ...o })

test('une liste en arabe, en russe, en chinois ou en émojis : chaque article reste', () => {
  for (const a of AILLEURS) for (const b of AILLEURS) assert.equal(C.memeArticle(a, b), a === b, `${a} et ${b}`)
  for (const a of AILLEURS) for (const b of AILLEURS) assert.equal(O.presqueMeme(a, b), a === b, `${a} et ${b}`)
  assert.deepEqual(N.rangerCourses(AILLEURS.map(ligne), 'moi'), [])
  // le même, écrit deux fois : une seule ligne
  assert.deepEqual(N.rangerCourses([ligne('حليب', 0), ligne('حليب · 2', 1)], 'moi').map(({ marque: _, ...x }) => x), [{ quoi: 'fusionner', id: 'l0', titre: 'حليب · 3', retirer: 'l1' }])
  // les voyelles de l'arabe, qu'on écrit ou pas ; une lettre de plus en russe n'est pas une faute de frappe
  assert.ok(C.memeArticle('حَلِيب', 'حليب'))
  assert.ok(!C.memeArticle('Малина', 'Калина'))
  // deux tâches du même jour, en arabe
  const t = (title) => ({ kind: 'tache', done: false, title, assigned_to: 'moi', aussi_a: [] })
  assert.equal(T.doublonTache([t('موعد الطبيب')], 'شراء هدية', 'moi'), undefined)
  assert.ok(T.doublonTache([t('موعد الطبيب')], 'موعد الطبيب', 'moi'))
  // ß, ø, ł : la même lettre pour tout le monde
  assert.ok(C.memeArticle('Weißbrot', 'Weissbrot'))
})

test('une famille bilingue : ce qui est écrit dans une autre langue n’est pas du français mal écrit', () => {
  for (const m of ['Jabón', 'Seife', 'Candles', 'Sausage', 'Galletas', 'Cerveza', 'Pañales', 'Morcilla', 'Cerveja', 'Succo', 'Chicken breast', 'Limette', 'Feige', 'Sandía', 'Maçã', 'Käse']) assert.equal(C.corrigerArticle(m), m)
  for (const [a, b] of [['Pesce', 'Pesche'], ['Seife', 'Bier'], ['Jamón', 'Jabón'], ['Tortillas', 'Morcilla']]) assert.ok(!C.memeArticle(a, b), `${a} et ${b}`)
  // et les fautes de français se corrigent toujours (Elisa, 3 déc.)
  for (const [faute, bon] of [['Fromage rapee', 'Fromage râpé'], ['Carrote', 'Carotte'], ['Mozarela', 'Mozzarella'], ['caffe', 'Café']]) assert.equal(C.corrigerArticle(faute), bon)
})

test('on ne corrige que ses propres lignes : le téléphone d’un proche ne traduit pas ce que j’écris', () => {
  assert.deepEqual(N.rangerCourses([ligne('Fromage rapee', 0, { created_by: 'papa' })], 'moi'), [])
  assert.equal(N.rangerCourses([ligne('Fromage rapee', 0)], 'moi')[0].titre, 'Fromage râpé')
})

test('deux téléphones rangent la même liste en même temps : la quantité ne compte qu’une fois', async () => {
  const base = new Map([['l0', 'Lait'], ['l1', 'Lait · 2']])
  const api = { renommer: async (id, t) => { if (base.has(id)) base.set(id, t) }, retirer: async (id) => base.delete(id) }
  const vu = () => [...base].map(([id, title]) => ({ id, title, created_by: 'moi' }))
  const a = N.rangerCourses(vu(), 'moi'), b = N.rangerCourses(vu(), 'moi')
  await Promise.all([N.appliquerRangement(a, api), N.appliquerRangement(b, api)])
  assert.deepEqual([...base], [['l0', 'Lait · 3']])
  // un téléphone qui regarde entre les deux écritures ne recompte pas
  const c = new Map([['l0', 'Lait'], ['l1', 'Lait · 2']]), etapes = []
  await N.appliquerRangement(N.rangerCourses([...c].map(([id, title]) => ({ id, title })), 'moi'), { renommer: async (id, t) => { c.set(id, t); etapes.push([...c.values()]) }, retirer: async (id) => { const r = c.delete(id); etapes.push([...c.values()]); return r } })
  assert.ok(etapes.every((l) => l.length === 1))
})

test('« à 8 h », dit à 23 h 30 la veille du changement d’heure : demain, pas après-demain', () => {
  const avant = process.env.TZ
  for (const [zone, quand, demain] of [['Europe/Paris', '2027-03-27T23:30', '2027-03-28'], ['America/New_York', '2027-03-13T23:30', '2027-03-14'], ['Africa/Cairo', '2027-04-29T23:30', '2027-04-30'], ['Europe/Paris', '2027-10-30T23:30', '2027-10-31']]) {
    process.env.TZ = zone
    assert.equal(T.jourDeLHeure('08:00', new Date(quand)), demain, zone)
  }
  process.env.TZ = avant ?? ''
  if (avant === undefined) delete process.env.TZ
})

test('un anniversaire noté en Californie ou au Mexique reste au même jour à Manille, à Hanoï, à Tokyo', () => {
  const avant = process.env.TZ, villes = ['America/Los_Angeles', 'America/Vancouver', 'America/Chicago', 'America/Mexico_City', 'America/New_York', 'America/Sao_Paulo', 'Europe/Paris', 'Africa/Algiers', 'Asia/Kolkata', 'Asia/Ho_Chi_Minh', 'Asia/Manila', 'Asia/Shanghai', 'Asia/Tokyo', 'Australia/Sydney', 'Pacific/Noumea', 'Pacific/Auckland', 'Pacific/Tahiti']
  for (const jour of ['2027-01-15', '2027-07-15']) for (const la of villes) for (const ici of villes) {
    const iso = F.instantA(jour, '09:00', la).toISOString()
    process.env.TZ = ici
    const { a, m, j } = F.vraiJour(iso)
    assert.equal(`${a}-${String(m + 1).padStart(2, '0')}-${String(j).padStart(2, '0')}`, jour, `noté à ${la}, lu à ${ici}`)
  }
  if (avant === undefined) delete process.env.TZ
  else process.env.TZ = avant
})

test('sans réseau, deux tâches cochées coup sur coup : aucune ne reste cochée', () => {
  const d = new Davance(), coche = (id) => (s) => ({ ...s, faites: [...s.faites, id] })
  d.relu({ faites: [] }, 'maison')
  const a = d.montrer(coche('a')), b = d.montrer(coche('b'))
  assert.deepEqual(d.vu().faites, ['a', 'b'])
  assert.deepEqual(a.retirer().faites, ['b'])
  assert.deepEqual(b.retirer().faites, [])
  // écrite, mais pas encore relue : elle reste quand la suivante échoue ; relue, elle ne compte pas deux fois
  const c = d.montrer(coche('c')), e = d.montrer(coche('e'))
  c.ecrit()
  assert.deepEqual(e.retirer().faites, ['c'])
  assert.deepEqual(d.relu({ faites: ['c'] }, 'maison').faites, ['c'])
  // dans une autre maison, rien de ce qu'on faisait dans celle d'avant
  d.montrer(coche('x'))
  assert.deepEqual(d.relu({ faites: [] }, 'chez papa').faites, [])
  // (la règle est branchée : une écriture faite, sans pouvoir relire, n'est pas un échec)
  assert.match(lire('src/lib/store.tsx'), /C'est écrit\. Si la maison ne se relit pas/)
})

test('deux personnes changent la même tâche : chacun garde ce qu’il a fait', () => {
  const avant = { title: 'Courses', assigned_to: null, aussi_a: [], event_id: null, visibilite: 'famille', visible_par: [] }
  // je change le nom ; pendant ce temps, Papa se l'est confiée : je ne renvoie pas « personne »
  assert.deepEqual(T.seulementChange(avant, { title: 'Courses de samedi', assigned_to: null, aussi_a: [], event_id: null, visibilite: 'famille', visible_par: [] }), { title: 'Courses de samedi' })
  assert.deepEqual(T.seulementChange(avant, { title: 'Courses', assigned_to: 'papa', aussi_a: [] }), { assigned_to: 'papa', aussi_a: [] })
  assert.deepEqual(T.seulementChange(avant, { title: 'Courses', assigned_to: null, aussi_a: [], echeance: '2027-01-02' }), { echeance: '2027-01-02' })
  assert.deepEqual(T.seulementChange(avant, { title: 'Courses', assigned_to: null, visibilite: 'selection', visible_par: ['lea'] }), { visibilite: 'selection', visible_par: ['lea'] })
})

test('deux téléphones changent le même événement : seul ce qu’on a touché part, et le moment va ensemble', () => {
  const e = { id: 'e', title: 'Dentiste', kind: 'rdv', sticker: null, starts_at: '2027-01-05T09:00:00+00:00', all_day: false, yearly: false, weekly: false, repete: null, ends_on: null, fuseau: 'Europe/Paris', lieu: null, visio: null, description: null, members: ['lea'] }
  const fiche = { title: 'Dentiste', kind: 'rdv', sticker: null, starts_at: '2027-01-05T09:00:00.000Z', all_day: false, yearly: false, weekly: false, repete: null, ends_on: null, fuseau: 'Europe/Paris', lieu: null, visio: null, description: null, members: ['lea'] }
  assert.deepEqual(seulementLeChange(e, fiche), {})
  assert.deepEqual(seulementLeChange(e, { ...fiche, lieu: 'Cabinet' }), { lieu: 'Cabinet' })
  assert.deepEqual(Object.keys(seulementLeChange(e, { ...fiche, starts_at: '2027-01-05T10:00:00.000Z' })).sort(), ['all_day', 'ends_on', 'fuseau', 'repete', 'starts_at', 'weekly', 'yearly'])
  assert.deepEqual(seulementLeChange(e, { ...fiche, members: [] }), { members: [] })
})

test('Siri : deux enfants, la même tâche ou le même dentiste, les deux se notent', () => {
  const dit = (id, l) => ({ id, famille: 'f', ligne: JSON.stringify(l) })
  const tache = (qui) => ({ genre: 'tache', titre: 'Ranger sa chambre', echeance: null, heure: null, repete: null, categorie: null, qui })
  const vu = { items: [{ kind: 'tache', title: 'Ranger sa chambre', done: false, assigned_to: 'lea' }], events: [{ title: 'Dentiste', kind: 'rdv', starts_at: '2027-01-05T15:00:00Z', members: ['lea'] }] }
  assert.equal(aAjouter([dit('1', tache(['tom']))], 'f', vu).ecrire.length, 1)
  assert.equal(aAjouter([dit('1', tache(['lea']))], 'f', vu).ecrire.length, 0)
  assert.equal(aAjouter([dit('1', tache([]))], 'f', vu).ecrire.length, 0)
  const rdv = (members) => ({ genre: 'evenement', titre: 'Dentiste', kind: 'rdv', starts_at: '2027-01-05T15:00:00Z', all_day: false, ends_on: null, repete: null, lieu: null, description: null, members })
  assert.equal(aAjouter([dit('1', rdv(['tom']))], 'f', vu).ecrire.length, 1)
  assert.equal(aAjouter([dit('1', rdv(['lea'])), dit('2', rdv([]))], 'f', vu).ecrire.length, 0)
  assert.ok(P.avecLesMemes(['lea', 'tom'], ['tom']))
})

test('le mois en PDF s’ouvre le même jour que le calendrier : le dimanche aux États-Unis, le samedi en Égypte', async () => {
  const { semainesDuMois } = await loadTs('src/lib/agendaPdf.ts', { sansReact: true }).catch(() => ({}))
  if (!semainesDuMois) return assert.match(lire('src/lib/agendaPdf.ts'), /premierJour\(\)/)
  for (const ouvre of [1, 6, 7]) for (const s of semainesDuMois([], 2027, 0, [], ouvre)) assert.equal(s.cases[0].jour.getDay(), ouvre % 7)
})

test('aucun widget ne lit un jour du serveur avec le calendrier de l’iPhone (bouddhiste en Thaïlande : l’an 1484)', async () => {
  const { readdirSync } = await import('node:fs')
  for (const f of readdirSync(new URL('../ios/App/NidooWidgets/', import.meta.url)).filter((x) => x.endsWith('.swift'))) assert.doesNotMatch(lire(`ios/App/NidooWidgets/${f}`), /Calendar\.current/, f)
  assert.match(lire('ios/App/Partage/Langue.swift'), /static let nidoo: Calendar/)
})

test('un message à moitié connu reste dans ses mots', async () => {
  const { traducteur } = await loadTs('src/langues/moteur.ts'), { dictionnaire } = await import('../scripts/langues-dico.mjs')
  const m = 'Juste toi et moi pour organiser, je te laisse choisir les dates', d = new Set([m, ...m.split(', ')])
  const { '#noms': _, ...dico } = dictionnaire('en')
  const t = traducteur(dico, () => new Set(['Léa']), (x) => x, (x) => x, () => d)
  assert.equal(t.tr(m), m)
})
