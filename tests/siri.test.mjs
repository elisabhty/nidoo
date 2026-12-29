import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { lireSiri } = await loadTs('src/lib/siriCerveau.ts', { sansReact: true })
const { aAjouter, contexteSiri, deRappel } = await loadTs('src/lib/ditASiri.ts', { sansReact: true })
const { rayonDe, iconeDe } = await loadTs('src/lib/courses.ts')
const dit = (id, ligne, famille = 'f') => ({ id, ligne: typeof ligne === 'string' ? ligne : JSON.stringify(ligne), famille })
const course = (titre) => ({ genre: 'course', titre })
const tache = (titre, o = {}) => ({ genre: 'tache', titre, echeance: null, repete: null, categorie: null, qui: [], ...o })
const evt = (titre, starts_at, kind = 'rdv') => ({ genre: 'evenement', titre, kind, starts_at, all_day: false, ends_on: null, repete: null, lieu: null, description: null, members: [] })
const ligne = (title, kind = 'course', done = false) => ({ title, kind, done })
const rien = { items: [], events: [] }

test('ce que Siri a gardé s’écrit une seule fois', () => {
  assert.deepEqual(aAjouter([dit('1', course('Mangue')), dit('2', course('Pommes · 2 kg')), dit('3', course('Mangues'))], 'f', rien), {
    ecrire: [{ ids: ['1', '3'], ligne: course('Mangue') }, { ids: ['2'], ligne: course('Pommes · 2 kg') }],
    regles: [],
  })
  const d = evt('Dentiste de Léa', '2026-12-29T14:00:00.000Z')
  assert.equal(aAjouter([dit('1', d), dit('2', { ...d, titre: 'dentiste Léa' })], 'f', rien).ecrire.length, 1)
})

test('déjà noté : réglé, rien à écrire ; déjà acheté : on le remet', () => {
  const vu = { items: [ligne('Mangues · 3'), ligne('Lait', 'course', true), ligne('Appeler Papi', 'tache')], events: [{ title: 'Dentiste', kind: 'rdv', starts_at: '2026-12-29T15:00:00.000Z' }] }
  assert.deepEqual(aAjouter([dit('1', course('Mangue')), dit('2', course('Lait')), dit('3', tache('Appeler papi')), dit('4', evt('Dentiste', '2026-12-29T15:00:00.000Z')), dit('5', evt('Dentiste', '2027-01-29T14:00:00.000Z'))], 'f', vu), {
    ecrire: [{ ids: ['2'], ligne: course('Lait') }, { ids: ['5'], ligne: evt('Dentiste', '2027-01-29T14:00:00.000Z') }],
    regles: ['1', '3', '4'],
  })
})

test('la liste « Courses » des Rappels d’Apple : ses articles, sans ce qui est déjà noté', () => {
  const prendre = (titre, vu = rien) => aAjouter(deRappel({ id: 'r', titre }, 'f'), 'f', vu).ecrire.map((e) => e.ligne.titre)
  assert.deepEqual(prendre('avocat'), ['Avocat'])
  assert.deepEqual(prendre('Lait et œufs'), ['Lait', 'Œufs'])
  assert.deepEqual(prendre('2 kg de pommes'), ['Pommes · 2 kg'])
  assert.deepEqual(prendre('avocats', { items: [ligne('Avocat')], events: [] }), [])
  assert.deepEqual(prendre('  '), [])
})

test('une autre maison attend la sienne ; une ligne illisible s’oublie', () => {
  assert.deepEqual(aAjouter([dit('1', tache('Appeler Papi et Mamie')), dit('2', course('Mangue'), 'g'), dit('3', 'abîmé'), dit('4', course('  '))], 'f', rien), {
    ecrire: [{ ids: ['1'], ligne: tache('Appeler Papi et Mamie') }],
    regles: ['3', '4'],
  })
})

test('ce que Siri sait de la maison : les prénoms, les lieux, un an d’agenda, et rien d’autre', () => {
  const membre = (id, display_name, user_id = id) => ({ id, display_name, user_id, avatar: 'x', telephone: '+33600000000', mood: 'triste', mood_note: 'secret' })
  const e = (id, starts_at) => ({ id, title: id, kind: 'rdv', starts_at, all_day: false, lieu: null, members: [], repete: null, description: 'privé' })
  const c = contexteSiri({ me: membre('e', 'Elisa'), members: [membre('e', 'Elisa'), membre('t', 'Tom', null)], endroits: [], events: [e('vieux', '2020-01-01T10:00:00Z'), e('proche', '2026-12-29T10:00:00Z')] }, new Date('2026-12-23').getTime())
  assert.deepEqual(c.membres, [{ id: 'e', nom: 'Elisa', compte: true }, { id: 't', nom: 'Tom', compte: false }])
  assert.deepEqual(c.evenements.map((x) => x.id), ['proche'])
  assert.ok(!/secret|privé|33600/.test(JSON.stringify(c)))
})

const swift = readFileSync('ios/App/App/SiriRaccourcis.swift', 'utf8')
const phrases = [...swift.matchAll(/phrases: \[([\s\S]*?)\]/g)].map((m) => m[1].split('\n').map((x) => x.trim()).filter((x) => x.startsWith('"')))
test('les phrases données à Apple : dix raccourcis au plus, le nom de l’appli partout, moins de 1 000 une fois dépliées', () => {
  assert.equal(phrases.length, 10)
  for (const l of phrases.flat()) assert.ok(l.includes('\\(.applicationName)'), l)
  assert.equal(new Set(phrases.flat()).size, phrases.flat().length)
  const liste = (nom) => swift.slice(swift.indexOf(`struct ${nom}`)).match(/static let enFrancais: \[String\] = """\n([\s\S]*?)"""/)[1].replaceAll('\\\n', '').split(',').map((x) => x.trim())
  const tous = liste('ArticleCourant'), rdv = liste('RendezVousCourant'), questions = liste('QuestionCourante')
  const gestes = [...swift.matchAll(/^ +\("[^\n]*?\),$/gm)].flatMap((m) => [...m[0].matchAll(/\("([^"]+)", "([^"]+)", "([^"]+)"\)/g)]).filter((m) => m[3].endsWith('?'))
  assert.equal(gestes.length, 6)
  for (const l of [tous, rdv, questions]) assert.equal(new Set(l).size, l.length)
  const depliees = (a, r, q) => phrases.flat().reduce((s, l) => s + (l.includes('$article') ? a : l.includes('$attention') ? 100 : l.includes('$chez') ? r : l.includes('$courante') ? q : 1), 0)
  const n = depliees(tous.length, rdv.length, questions.length + 4 + gestes.length)
  assert.ok(n < 1000, `${n} phrases`)
  // et dans les autres langues (langue-<langue>.json : « #articles », « #rdv »…)
  for (const l of ['en', 'es', 'pt', 'it', 'de']) {
    const d = readFileSync(`ios/App/Partage/langue-${l}.json`, 'utf8'), combien = (cle) => JSON.parse(`"${new RegExp(`"#${cle}":\\s*"([^"]*)"`).exec(d)[1]}"`).split('|').length
    const m = depliees(combien('articles'), combien('rdv'), combien('questions') + combien('gestes'))
    assert.ok(m > 300 && m < 1000, `${l} : ${m} phrases`)
  }
  // le nom de l'appli mal entendu (Elisa, 25 déc.), et la phrase conseillée : celle qui marche tout de suite, partout la même
  for (const f of ['src/components/siri.tsx', 'src/screens/EveilSiri.tsx']) assert.match(readFileSync(f, 'utf8').replace(/[*|]/g, ' ').replace(/\s+/g, ' '), /ajoute une mangue à ma liste de courses dans Nidoo/, f)
  const plist = readFileSync('ios/App/App/Info.plist', 'utf8'), noms = [...plist.matchAll(/<key>INAlternativeAppName<\/key>\s*<string>(.*?)<\/string>/g)].map((x) => x[1])
  assert.deepEqual(noms, ['Niloo', 'Nidou', 'Nido'])
  // chaque article a son rayon et son icône
  for (const t of tous) {
    const nom = t.replace(/^(?:des|du|de la|une?|de l’) ?/, '')
    assert.notEqual(rayonDe(nom).key, 'autres', nom)
    assert.ok(iconeDe(nom), nom)
  }
  // chaque question toute faite a sa réponse
  const chez = { moi: 'e', membres: [{ id: 'e', nom: 'Elisa', compte: true }], evenements: [], taches: [], courses: [], menus: [], derniers: [], lieux: [], envies: [] }
  for (const x of questions) {
    const r = lireSiri({ genre: 'auto', texte: x, le: '2026-12-23T15:30:00', peut: true, sonne: true, frais: 'oui' }, chez)
    assert.ok(r.reponse && r.dit && !/Je ne sais pas/.test(r.dit), `${x} : ${r.dit}`)
  }
  // « supprime un rendez-vous » → « le dentiste » : une correction, jamais une chose à noter
  for (const [, , verbe] of gestes) assert.ok(lireSiri({ genre: 'auto', texte: `${verbe} le dentiste à jeudi`, le: '2026-12-23T15:30:00', peut: true, frais: 'oui' }, chez).reponse, verbe)
  // et chaque rendez-vous se lit comme un rendez-vous : il ne manque que le jour
  const titresRdv = [
    'RDV médecin', 'RDV docteur', 'RDV dentiste', 'RDV orthodontiste', 'RDV pédiatre', 'RDV kiné', 'RDV ostéo', 'RDV orthophoniste',
    'RDV ophtalmo', 'RDV opticien', 'RDV dermato', 'RDV gynéco', 'RDV gynéco', 'RDV sage-femme', 'RDV cardiologue', 'RDV psy',
    'RDV psychologue', 'RDV podologue', 'RDV allergologue', 'RDV radiologue', 'RDV vétérinaire', 'RDV coiffeur', 'RDV coiffeuse',
    'RDV esthéticienne', 'RDV garagiste', 'RDV notaire', 'RDV avocat', 'RDV hôpital', 'RDV clinique', 'RDV laboratoire', 'RDV PMI',
    'RDV CPAM', 'RDV CAF', 'RDV mairie', 'RDV préfecture', 'RDV banque', 'RDV France Travail', 'RDV impôts',
    'RDV école', 'RDV crèche', 'RDV collège', 'RDV lycée', 'RDV garage', 'RDV maîtresse',
    'RDV maître', 'RDV professeur',
  ]
  assert.equal(rdv.length, titresRdv.length)
  rdv.forEach((x, i) => {
    const r = lireSiri({ genre: 'evenement', texte: `rendez-vous ${x}`, le: '2026-12-23T15:30:00' }, { moi: 'e', membres: [] })
    assert.deepEqual([r.manque, r.titre], ['quand', titresRdv[i]], x)
  })
})
