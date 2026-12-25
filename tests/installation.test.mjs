import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const I = await loadTs('src/lib/installation.ts')
const P = await loadTs('src/lib/pays.ts')
const T = await loadTs('src/lib/telephone.ts')
const R = await loadTs('src/lib/rappelsRegles.ts')
const A = await loadTs('src/lib/agendaRegles.ts')

test('qui remplit l’emploi du temps dépend de l’âge', () => {
  assert.equal(I.aUnPlanning('bebe'), false)
  for (const n of ['maternelle', 'primaire']) {
    assert.equal(I.telephoneParDefaut(n), false, n)
    assert.equal(I.modeDeDepart(n), 'type', n)
  }
  for (const n of ['college', 'lycee']) {
    assert.equal(I.telephoneParDefaut(n), true, n)
    assert.equal(I.modeDeDepart(n), 'menu', n)
  }
  assert.equal(I.jeSuisEnCours(['travail']), false)
  assert.equal(I.jeSuisEnCours(['travail', 'reconversion']), true)
  assert.equal(I.jeSuisEnCours(['college']), true)
  assert.equal(I.jeSuisEnCours([]), false)
  assert.equal(I.jeSuisEnCours(['enfants', 'maison']), false)
})

test('« Chacun son rythme » propose ce qui sert, d’après les journées', () => {
  assert.equal(I.monEmploiDuTemps(['travail']).titre, 'Mes horaires de travail')
  assert.equal(I.monEmploiDuTemps(['etudes']).titre, 'Mon emploi du temps')
  assert.equal(I.monEmploiDuTemps(['reconversion']).titre, 'Mon emploi du temps')
  assert.equal(I.monEmploiDuTemps(['travail', 'etudes']).titre, 'Mes horaires et mes cours')
  assert.equal(I.monEmploiDuTemps(['travail', 'enfants']).titre, 'Mes horaires de travail')
  // à la retraite, à la maison, ou seulement les enfants : rien pour moi
  for (const j of [['retraite'], ['maison'], ['maison', 'enfants'], []]) assert.equal(I.monEmploiDuTemps(j), null, j.join('+'))
})

test('seules les pages utiles se montrent', () => {
  const tout = { role: 'cree', enfant: false, plannings: true, cuisineFaite: false }
  // « La maison s'éveille » finit toujours l'installation : la voix, le ciel, le signe
  assert.deepEqual(I.pagesDe(tout), ['famille', 'moi', 'plannings', 'allergies', 'gouts', 'contacts', 'debut', 'voix', 'position', 'notifs'])
  // celui qui rejoint ne refait pas la maison ; un enfant ne tient pas les contacts d'urgence
  assert.deepEqual(I.pagesDe({ ...tout, role: 'rejoint', enfant: true }), ['moi', 'plannings', 'debut', 'voix', 'position', 'notifs'])
  assert.deepEqual(I.pagesDe({ ...tout, plannings: false, cuisineFaite: true }), ['famille', 'moi', 'contacts', 'debut', 'voix', 'position', 'notifs'])
  // une appli qui sait parler à Siri le propose juste après la voix ; les autres n’en voient rien
  assert.deepEqual(I.EVEIL, I.pagesDe({ ...tout, siri: true }).slice(-4))
  assert.equal(I.pagesDe(tout).includes('siri'), false)
})

test('la page d’après, même si celle où l’on était a disparu', () => {
  const pages = ['famille', 'moi', 'contacts', 'voix', 'position']
  assert.equal(I.pageVoisine(pages, 'moi', 1), 'contacts')
  assert.equal(I.pageVoisine(pages, 'famille', -1), null)
  assert.equal(I.pageVoisine(pages, 'position', 1), null)
  // plus d'emploi du temps à remplir : la page où l'on était n'est plus dans la liste
  assert.equal(I.pageVoisine(pages, 'plannings', 1), 'contacts')
  assert.equal(I.pageVoisine(pages, 'plannings', -1), 'moi')
  // une installation commencée avant « La maison s'éveille » (les notifications venaient avant les contacts) se reprend
  assert.equal(I.pageVoisine(['moi', 'debut', 'voix', 'position', 'notifs'], 'contacts', 1), 'debut')
})

test('le pourcentage est vrai : le profil et la maison comptent déjà', () => {
  assert.equal(I.pourcentage('cree', 10, 0), 44)
  assert.equal(I.pourcentage('cree', 10, 10), 100)
  assert.equal(I.pourcentage('rejoint', 6, 0), 50)
  for (let k = 1; k <= 10; k++) assert.ok(I.pourcentage('cree', 10, k) > I.pourcentage('cree', 10, k - 1))
})

test('le résumé ne dit que ce qui a vraiment été réglé', () => {
  const rien = { proches: [], attendus: [], plannings: 0, repas: null, notifs: false, position: false, contact: null }
  assert.deepEqual(I.resumeInstallation(rien), ['Ton profil et ton personnage', 'Ta maison'])
  const N = '\u00a0'
  assert.deepEqual(
    I.resumeInstallation({ proches: ['Léa', 'Lou'], attendus: ['Tom'], plannings: 1, repas: { allergies: ['Arachides', 'Lait'], regimes: [], evites: 1 }, notifs: true, position: true, contact: 'Mamie Jo' }),
    ['Ton profil et ton personnage', `Ta famille${N}: toi, Léa et Lou`, 'Tom arrive bientôt', 'Un emploi du temps', 'Menus sans arachides ni lait', 'Tes rappels sont activés', 'Ta place sur la carte', `En cas d’urgence${N}: Mamie Jo`],
  )
  assert.ok(I.resumeInstallation({ ...rien, repas: { allergies: [], regimes: [], evites: 0 } }).includes(`Repas${N}: on mange de tout`))
  assert.ok(I.resumeInstallation({ ...rien, repas: { allergies: [], regimes: [], evites: 2 } }).includes('2 aliments évités'))
  assert.ok(I.resumeInstallation({ ...rien, dite: 'Appeler le dentiste' }).includes(`Ta première tâche${N}: Appeler le dentiste`))
  assert.ok(I.resumeInstallation({ ...rien, proches: ['a', 'b', 'c', 'd'] }).includes(`Ta famille${N}: 5 personnes`))
})

test('le pays : le fuseau, puis la langue, puis la France', () => {
  assert.equal(P.devinerPays('Europe/Paris', 'en-US').code, 'FR')
  assert.equal(P.devinerPays('Africa/Casablanca', 'fr-FR').code, 'MA')
  assert.equal(P.devinerPays('Indian/Mayotte', 'fr').code, 'RE')
  assert.equal(P.devinerPays('Etc/UTC', 'fr-BE').code, 'BE')
  assert.equal(P.devinerPays(undefined, undefined).code, 'FR')
  const dit = Object.fromEntries(T.PAYS.map((p) => [p.code, P.dansLePays(p)]))
  assert.equal(dit.FR, 'en France')
  assert.equal(dit.MA, 'au Maroc')
  assert.equal(dit.NL, 'aux Pays-Bas')
  assert.equal(dit.CI, 'en Côte d’Ivoire')
  assert.equal(dit.DZ, 'en Algérie')
  assert.equal(P.numerosFrancais(T.PAYS.find((p) => p.code === 'GP')), true)
  assert.equal(P.numerosFrancais(T.PAYS.find((p) => p.code === 'BE')), false)
})

test('le rappel des tâches : les miennes, à venir, une seule notification par jour', () => {
  const maintenant = new Date(2026, 11, 17, 10, 0)
  const t = (id, extra) => ({ id, family_id: 'f', kind: 'tache', title: id, done: false, done_by: null, assigned_to: null, created_by: 'moi', created_at: '', ...extra })
  const l = R.tachesARappeler([
    t('dentiste', { echeance: '2026-12-18' }),
    t('colis', { echeance: '2026-12-18', assigned_to: 'moi', created_by: 'lui' }),
    t('poubelles', { echeance: '2026-12-20', assigned_to: 'lui', aussi_a: ['moi'] }),
    t('a lui', { echeance: '2026-12-21', assigned_to: 'lui' }),
    t('a personne, ecrite par lui', { echeance: '2026-12-21', created_by: 'lui' }),
    t('faite', { echeance: '2026-12-22', done: true }),
    t('ce matin, 9 h est passé', { echeance: '2026-12-17' }),
    t('sans date', {}),
    t('du lait', { kind: 'course', echeance: '2026-12-22' }),
  ], 'moi', maintenant)
  assert.deepEqual(l.map((x) => [x.at.getDate(), x.at.getHours(), x.titre, x.texte]), [
    [18, 9, '2 choses à faire aujourd’hui', 'dentiste, colis'],
    [20, 9, 'poubelles', 'À faire aujourd’hui'],
  ])
  assert.ok(l.every((x) => x.id >= 9_000_000 && x.id < 9_900_000))
  assert.notEqual(l[0].id, l[1].id)
})

const h = (j, heure = 10) => new Date(2026, 11, j, heure).getTime()
const rdv = (cle, j, extra = {}) => ({ cle, titre: cle, debut: h(j), fin: h(j, 11), journee: false, ...extra })
const la = (id, titre, j) => ({ id, title: titre, starts_at: new Date(h(j)).toISOString() })

test('l’agenda du téléphone : on ajoute, on suit, on retire, on ne double pas', () => {
  const maintenant = h(17)
  // première lecture : « judo » est déjà dans Nidoo
  const un = A.comparer([rdv('dentiste', 20), rdv('Judo', 21), rdv('dentiste', 20)], {}, [la('e1', 'judo', 21)], maintenant)
  assert.deepEqual(un.ajouter.map((r) => r.cle), ['dentiste'])
  assert.equal(un.suite.Judo.id, 'e1')
  // ensuite : déplacé là-bas, supprimé là-bas, supprimé ici, passé
  const suivis = {
    dentiste: { id: 'e2', trace: A.trace(rdv('dentiste', 20)) },
    reunion: { id: 'e3', trace: A.trace(rdv('reunion', 22)) },
    coiffeur: { id: 'e4', trace: A.trace(rdv('coiffeur', 23)) },
    hier: { id: 'e5', trace: A.trace(rdv('hier', 16)) },
  }
  const deux = A.comparer([rdv('dentiste', 24), rdv('coiffeur', 23)], suivis, [la('e2', 'dentiste', 20), la('e3', 'reunion', 22), la('e5', 'hier', 16)], maintenant)
  assert.deepEqual(deux.ajouter, [])
  assert.deepEqual(deux.changer.map((c) => c.id), ['e2'])
  assert.deepEqual(deux.retirer, ['e3'])
  assert.equal(deux.suite.coiffeur.id, null, 'supprimé dans Nidoo : il ne revient pas')
  // rien n'a bougé : rien à faire
  const trois = A.comparer([rdv('dentiste', 20)], { dentiste: suivis.dentiste }, [la('e2', 'dentiste', 20)], maintenant)
  assert.deepEqual([trois.ajouter.length, trois.changer.length, trois.retirer.length], [0, 0, 0])
})

test('un très gros calendrier : au-delà du plafond, rien de présent n’est retiré', () => {
  const lus = Array.from({ length: 260 }, (_, i) => rdv(`r${i}`, 18 + (i % 10)))
  const r = A.comparer(lus, { r250: { id: 'e250', trace: 'x' } }, [la('e250', 'r250', 20)], h(17))
  assert.deepEqual(r.retirer, [])
  assert.ok(r.ajouter.length <= 200)
})

test('un rendez-vous du téléphone devient un événement de Nidoo', () => {
  const e = A.versEvenement(rdv('x', 20, { titre: '  Vacances à la mer  ', journee: true, debut: new Date(2026, 11, 20).getTime(), fin: new Date(2026, 11, 23).getTime() }))
  assert.equal(e.title, 'Vacances à la mer')
  assert.equal(e.ends_on, '2026-12-22', 'la fin d’une journée entière est exclue')
  const a = A.versEvenement(rdv('y', 20, { titre: 'Anniversaire de Léa', repete: 'annee' }))
  assert.deepEqual([a.kind, a.yearly, a.repete, a.ends_on], ['anniversaire', true, 'annee', null])
  assert.equal(A.versEvenement(rdv('z', 20, { titre: '', repete: 'bizarre' })).title, 'Rendez-vous')
  assert.equal(A.versEvenement(rdv('z', 20, { titre: 'a'.repeat(200) })).title.length, 60)
})

test('on arrive, on entre : les questions attendent, sans se rouvrir toutes seules (l’audit du 25 déc.)', () => {
  const rang = { getItem: (k) => rang[k] ?? null, setItem: (k, v) => { rang[k] = v }, removeItem: (k) => { delete rang[k] } }
  const avant = globalThis.localStorage
  Object.defineProperty(globalThis, 'localStorage', { value: rang, configurable: true })
  try {
    I.preparerInstallation('f', 'cree', true)
    assert.equal(I.lireInstallation('f').pause, true)
    I.reprendreInstallation('f')
    assert.equal(I.lireInstallation('f').pause, undefined, 'reprise depuis l’accueil ou les réglages')
    I.preparerInstallation('g', 'rejoint')
    assert.equal(I.lireInstallation('g').pause, undefined)
  } finally { Object.defineProperty(globalThis, 'localStorage', { value: avant, configurable: true, writable: true }) }
  // une page de moins que prévu : la barre ne recule pas
  for (const role of ['cree', 'rejoint']) assert.ok(I.pourcentage(role, 5, 0) >= I.pourcentage(role, 6, 0))
})

test('« Chacun son rythme » : tous ceux qu’on vient d’ajouter, le bébé et le grand-parent aussi (Elisa, 23 déc.)', () => {
  const [ely, noe, kiki, papi] = ['ely', 'noe', 'kiki', 'papi'].map((id) => ({ id }))
  const o = { moi: 'ely', enfant: false, sesEnfants: false, enfants: [noe], sansTelephone: [kiki, noe, papi, ely] }
  const qui = (x) => I.prochesAOrganiser({ ...o, ...x }).map((m) => m.id)
  assert.deepEqual(qui({ role: 'cree' }), ['noe', 'kiki', 'papi'], 'les enfants d’abord, chacun une seule fois, et pas moi')
  assert.deepEqual(qui({ role: 'cree', enfants: [], sansTelephone: [kiki] }), ['kiki'], 'un bébé seul se voit aussi')
  assert.deepEqual(qui({ role: 'rejoint' }), [], 'une maison qu’on rejoint : rien, si on ne s’occupe pas des enfants')
  assert.deepEqual(qui({ role: 'rejoint', sesEnfants: true }), ['noe'])
  assert.deepEqual(qui({ role: 'cree', enfant: true }), [], 'un enfant ne remplit que le sien')
})

test('la flèche de la première question ne fait pas entrer dans la maison : seul « finir plus tard » le fait', async () => {
  const { readFileSync } = await import('node:fs')
  const code = readFileSync('src/screens/Installation.tsx', 'utf8')
  assert.equal(code.match(/suspendreInstallation\(/g).length, 1, 'on ne sort des questions que par le lien qui le dit')
  assert.match(code, /'Finir plus tard', go: plusTardTout/)
})
