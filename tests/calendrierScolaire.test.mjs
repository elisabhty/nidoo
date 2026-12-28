// Le calendrier scolaire de chaque enfant (Elisa, 28 déc., lot C) : son pays, sa région, son année ; jamais les vacances de la France pour une
// école d'ailleurs ; ce qu'on importe ne se répète pas ; un planning de garde validé ne bouge jamais tout seul.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const C = await loadTs('src/lib/calendrierScolaire.ts'), G = await loadTs('src/lib/garde.ts'), D = await loadTs('src/lib/gardeDates.ts')
const { lirePeriodes, lirePeriodesIcs } = await loadTs('src/lib/lirePeriodes.ts')
const AUJ = '2026-12-28'
const P = (nom, debut, fin, de = 'officiel', genre = 'vacances') => ({ nom, debut, fin, genre, de })
const fiche = (pays, region, periodes, x = {}) => ({ ...C.ficheVide(pays, region), periodes, ...x })
const court = (l) => l.map((p) => `${p.debut} ${p.fin} ${p.nom}`)

// ───── Les pays ─────
test('chaque pays a ses mots, ses régions et le début de son année', () => {
  const debut = (p, r) => C.debutDe(p, r)
  assert.deepEqual([debut('FR', 'C'), debut('BE', 'g:BE-FR'), debut('CA'), debut('US'), debut('MA'), debut('JP'), debut('AU'), debut('BR')], ['09-01', '09-01', '09-01', '08-01', '09-01', '04-01', '01-01', '02-01'])
  assert.deepEqual([debut('FR', 'Réunion'), debut('FR', 'Nouvelle Calédonie'), debut('GB', 'GB-SCT'), debut('GB', 'GB-ENG')], ['08-01', '02-01', '08-01', '09-01'])
  assert.deepEqual(C.regionsDe('BE').map((r) => r.nom), ['Communauté flamande', 'Communauté germanophone', 'Fédération Wallonie-Bruxelles'])
  assert.deepEqual(['CA', 'US', 'AU', 'MA', 'CH', 'DE'].map((p) => C.regionsDe(p).length), [13, 52, 8, 3, 27, 16])
  assert.ok(C.regionsDe('CA').some((r) => r.nom === 'Québec') && C.regionsDe('CA', 'en').some((r) => r.nom === 'Quebec'))
  assert.equal(C.regionsDe('FR').length, 15, 'les trois zones, la Corse et l’outre-mer')
  assert.equal(C.motRegion('US'), 'L’État')
  assert.equal(C.direAnnee(2026, '09-01'), '2026-2027'); assert.equal(C.direAnnee(2026, '04-01'), '2026-2027'); assert.equal(C.direAnnee(2027, '01-01'), '2027')
  // un pays d'outre-mer de la liste, c'est une école française dans sa région ; ailleurs, la semaine est celle du pays
  assert.deepEqual([C.ficheVide('RE').pays, C.ficheVide('RE').region, C.ficheVide('EG').jours, C.ficheVide('US').jours], ['FR', 'Réunion', '71234', '12345'])
})

test('jamais les vacances françaises pour un autre pays', async () => {
  for (const p of ['US', 'CA', 'MA', 'JP', 'AU', 'GB', 'SN']) { assert.equal(C.calendrierPublic(p), null); assert.deepEqual(await C.officielles(p, null), []) }
  assert.deepEqual(await C.officielles('BE', null), [], 'sans la communauté, on ne devine pas')
  // une maison d'avant avait une zone : elle ne compte que si la maison est en France
  assert.equal(C.ficheDe([], 'noe', 'C', 'FR').region, 'C')
  assert.equal(C.ficheDe([], 'noe', 'C', 'CA'), null)
  assert.equal(C.ficheDe([], 'noe', null, 'FR'), null)
  assert.equal(C.ficheDe([{ member_id: 'noe', pays: 'JP' }], 'noe', 'C', 'FR').pays, 'JP')
})

test('la France : les élèves seulement, un pont d’un jour, la Guadeloupe et ses voisines', () => {
  const x = (description, start_date, end_date, population = '-') => ({ description, start_date, end_date, population })
  const l = C.lireFrance([
    x("Vacances d'Été", '2027-07-02T22:00:00+00:00', '2027-08-31T22:00:00+00:00', 'Enseignants'), x("Vacances d'Été", '2027-07-02T22:00:00+00:00', '2027-09-01T22:00:00+00:00', 'Élèves'),
    x("Pont de l'Ascension", '2027-05-06T22:00:00+00:00', '2027-05-06T22:00:00+00:00'), x("Début des Vacances d'Été", '2028-07-03T22:00:00+00:00', '2028-07-03T22:00:00+00:00'),
  ], 'B')
  assert.deepEqual(court(l), ['2027-05-07 2027-05-08 Pont de l’Ascension', '2027-07-03 2027-09-02 Vacances d’été'])
  assert.equal(l[0].genre, 'ferme')
  const g = [x('Abolition', '2027-05-26T22:00:00+00:00', '2027-05-27T22:00:00+00:00', 'Guadeloupe sauf Saint-Martin'), x('Abolition', '2027-05-27T22:00:00+00:00', '2027-05-28T22:00:00+00:00', 'Saint-Martin'), x('Mi-carême', '2027-03-03T23:00:00+00:00', '2027-03-04T23:00:00+00:00', 'Guadeloupe & Saint-Martin')]
  assert.deepEqual(['Guadeloupe', 'Saint-Martin', 'Saint-Barthélemy'].map((r) => C.lireFrance(g, r).map((p) => p.debut)), [['2027-03-04', '2027-05-27'], ['2027-03-04', '2027-05-28'], []])
  // Polynésie : le premier et le second degré, à un jour près : l'école est encore ouverte le premier
  assert.deepEqual(C.lireFrance([x('Grandes Vacances', '2027-07-01T22:00:00+00:00', '2027-08-23T22:00:00+00:00', 'Élèves du premier degré'), x('Grandes Vacances', '2027-07-02T22:00:00+00:00', '2027-08-23T22:00:00+00:00', 'Élèves du second degré')], 'Polynésie').map((p) => p.debut), ['2027-07-03'])
})

test('la Belgique, la Suisse, les Pays-Bas : chacun ses dates, et le dernier jour est compris', () => {
  const n = (t) => [{ language: 'FR', text: t }], v = (t, startDate, endDate, x) => ({ startDate, endDate, type: 'School', name: n(t), nationwide: false, ...x })
  const be = [v('Toussaint', '2026-10-19', '2026-11-01', { groups: [{ code: 'BE-FR' }] }), v('Toussaint', '2026-11-02', '2026-11-08', { groups: [{ code: 'BE-NL' }] }), v('Noël', '2026-12-21', '2027-01-03', { groups: [{ code: 'BE-FR' }, { code: 'BE-NL' }] })]
  const feries = [{ startDate: '2026-12-25', endDate: '2026-12-25', name: n('Noël'), nationwide: true }, { startDate: '2027-05-17', endDate: '2027-05-17', name: n('Pentecôte'), nationwide: true }, { startDate: '2027-05-01', endDate: '2027-05-01', name: n('Fête du travail'), nationwide: true }]
  assert.deepEqual(court(C.lireOuvert(be, feries, 'g:BE-FR', '12345')), ['2026-10-19 2026-11-02 Toussaint', '2026-12-21 2027-01-04 Noël', '2027-05-17 2027-05-18 Pentecôte'], 'le 25 décembre est déjà dans les vacances, le 1er mai est un samedi')
  assert.deepEqual(court(C.lireOuvert(be, [], 'g:BE-NL', '12345')), ['2026-11-02 2026-11-09 Toussaint', '2026-12-21 2027-01-04 Noël'])
  // un canton où deux sortes d'écoles n'ont pas les mêmes dates, et une commune à part
  const ch = [v('Été', '2027-07-19', '2027-08-21', { subdivisions: [{ code: 'CH-ZH' }], groups: [{ code: 'CH-ZH-VS' }] }), v('Été', '2027-07-12', '2027-08-21', { subdivisions: [{ code: 'CH-ZH' }], groups: [{ code: 'CH-ZH-MS' }] }), v('Noël', '2026-12-21', '2027-01-02', { subdivisions: [{ code: 'CH-ZH' }] }), v('Sport', '2027-02-08', '2027-02-20', { subdivisions: [{ code: 'CH-ZH-WT' }] })]
  assert.deepEqual(court(C.lireOuvert(ch, [], 'CH-ZH+CH-ZH-VS', '12345')), ['2026-12-21 2027-01-03 Noël', '2027-07-19 2027-08-22 Été'])
})

// ───── La fiche d'un enfant ─────
test('une relecture du calendrier public ne touche ni aux dates du parent, ni à celles qu’il a retirées', () => {
  let f = fiche('FR', 'C', [P('Noël', '2026-12-19', '2027-01-04'), P('Hiver', '2027-02-06', '2027-02-22'), P('Printemps', '2027-04-03', '2027-04-19')])
  f = C.ecrire(f, null, f.periodes[1]) // l'école n'a pas ces vacances-là
  f = C.ecrire(f, { ...P('Printemps', '2027-04-02', '2027-04-19') }, f.periodes[1]) // elle libère les enfants un jour plus tôt
  f = C.ecrire(f, { nom: 'Travaux', debut: '2027-03-01', fin: '2027-03-03', genre: 'ferme' })
  const g = C.fusionner(f, [P('Hiver', '2027-02-06', '2027-02-22'), P('Printemps', '2027-04-03', '2027-04-19'), P('Été', '2027-07-03', '2027-09-02')], '2026-12-28T10:00:00Z')
  assert.deepEqual(court(g.periodes), ['2026-12-19 2027-01-04 Noël', '2027-03-01 2027-03-03 Travaux', '2027-04-02 2027-04-19 Printemps', '2027-07-03 2027-09-02 Été'])
  assert.deepEqual(g.periodes.map((p) => p.de), ['officiel', 'moi', 'moi', 'officiel'])
  assert.deepEqual(C.fusionner(g, [P('Hiver', '2027-02-06', '2027-02-22'), P('Printemps', '2027-04-03', '2027-04-19'), P('Été', '2027-07-03', '2027-09-02')], 'x').periodes, g.periodes, 'relire deux fois donne la même chose')
})
test('un import ne fait jamais de doublon, et une date corrigée remplace l’ancienne', () => {
  const f = fiche('US', 'US-CA', [P('Winter Break', '2026-12-21', '2027-01-04', 'import'), P('MLK Day', '2027-01-18', '2027-01-19', 'import', 'ferme')])
  const neuves = [P('Winter Break', '2026-12-21', '2027-01-04', 'import'), P('MLK Day', '2027-01-18', '2027-01-19', 'import', 'ferme'), P('Spring Break', '2027-03-15', '2027-03-20', 'import')]
  const un = C.ajouter(f, neuves)
  assert.deepEqual([un.ajoutees, un.deja, un.remplacees, un.fiche.periodes.length], [1, 2, 0, 3])
  const deux = C.ajouter(un.fiche, neuves)
  assert.deepEqual([deux.ajoutees, deux.deja, deux.fiche.periodes.length], [0, 3, 3])
  const trois = C.ajouter(un.fiche, [P('Spring Recess', '2027-03-22', '2027-03-27', 'import'), P('Winter Break', '2026-12-19', '2027-01-04', 'import')])
  assert.deepEqual([trois.ajoutees, trois.remplacees, trois.fiche.periodes.length], [1, 1, 4])
})
test('changer d’école ou de pays : les dates publiques d’avant s’en vont, celles du parent restent à relire', () => {
  const f = fiche('BE', 'g:BE-FR', [P('Noël', '2026-12-21', '2027-01-04'), P('Voyage', '2027-03-01', '2027-03-06', 'moi')], { etablissement: 'École du Parc', ecartes: ['2027-02-22'] })
  const g = C.changerEcole(f, 'JP', null)
  assert.deepEqual([g.pays, g.region, g.debut, g.etablissement, g.ecartes, court(g.periodes)], ['JP', null, '04-01', 'École du Parc', [], ['2027-03-01 2027-03-06 Voyage']])
  assert.equal(C.changerEcole(f, 'BE', 'g:BE-FR'), f)
})
test('la reprise tombe un vrai jour d’école', () => {
  const f = fiche('US', null, [P('Winter Break', '2026-12-21', '2027-01-02'), P('Work day', '2027-01-04', '2027-01-05', 'moi', 'ferme')])
  assert.equal(C.reprise(f, '2027-01-02'), '2027-01-05', 'ni un samedi, ni le lundi où l’école est encore fermée')
  assert.equal(C.reprise(fiche('EG', null, []), '2027-02-05'), '2027-02-07', 'du dimanche au jeudi')
})
test('des vacances qui se chevauchent, ou qui manquent, se disent', () => {
  assert.equal(C.chevauchements([P('Hiver', '2027-02-06', '2027-02-22'), P('Relâche', '2027-02-20', '2027-03-01'), P('Férié', '2027-02-10', '2027-02-11', 'moi', 'ferme')]).length, 1)
  assert.equal(C.chevauchements([P('Hiver', '2027-02-06', '2027-02-22'), P('Printemps', '2027-02-22', '2027-03-01')]).length, 0)
  assert.equal(C.trou(fiche('FR', 'C', [P('N', '2026-12-19', '2027-01-04'), P('H', '2027-02-06', '2027-02-22'), P('P', '2027-04-03', '2027-04-19'), P('É', '2027-07-03', '2027-09-02')]), AUJ), null)
  assert.deepEqual(C.trou(fiche('US', null, [P('Spring Break', '2027-03-15', '2027-03-20')]), AUJ), { du: '2027-03-20', au: null }, 'plus rien ensuite')
  assert.deepEqual(C.trou(fiche('CH', 'CH-VS', [P('N', '2026-12-24', '2027-01-11'), P('É', '2027-07-03', '2027-08-16')]), AUJ), { du: '2027-01-11', au: '2027-07-03' })
})

// ───── La lecture d'un document ─────
const lu = (t, o = {}) => lirePeriodes(t, { aujourdhui: AUJ, ...o }).filter((p) => p.sur).map((p) => `${p.debut} ${p.fin} ${p.nom}`)
test('un document d’école se lit dans sa langue', () => {
  assert.deepEqual(lu('Calendrier 2026-2027\nRentrée des élèves : 1er septembre 2026\nNoël : du samedi 19 décembre 2026 au lundi 4 janvier 2027 (reprise le matin)\nVacances d’hiver du 6 au 21 février\nRéunion parents-professeurs : 12 mars 2027'), ['2026-12-19 2027-01-04 Noël', '2027-02-06 2027-02-22 Vacances d’hiver'])
  assert.deepEqual(lu('Vacances | Fin des cours | Reprise des cours\nHiver | vendredi 5 février 2027 | lundi 22 février 2027'), ['2027-02-06 2027-02-22 Hiver'])
  assert.deepEqual(lu('2026-2027 DISTRICT CALENDAR\nNovember 23-27, 2026 Thanksgiving Break\nDecember 21 – January 1 Winter Break\nJanuary 18 MLK Day, schools closed\nJune 4 Last Day of School', { pays: 'US', debut: '08-01' }), ['2026-11-23 2026-11-28 Thanksgiving Break', '2026-12-21 2027-01-02 Winter Break', '2027-01-18 2027-01-19 MLK Day, schools closed'])
  assert.deepEqual(lu('Winter recess 12/21/2026 - 01/01/2027'), ['2026-12-21 2027-01-02 Winter recess'], 'le mois d’abord : le 21e mois n’existe pas')
  assert.deepEqual(lu('Weihnachtsferien 24.12.2026 bis 08.01.2027\nOsterferien vom 22. März bis 2. April 2027', { pays: 'DE' }), ['2026-12-24 2027-01-09 Weihnachtsferien', '2027-03-22 2027-04-03 Osterferien'])
  assert.deepEqual(lu('Vacaciones de Navidad: del 23 de diciembre de 2026 al 7 de enero de 2027\nFérias da Páscoa de 22 de março a 2 de abril de 2027'), ['2026-12-23 2027-01-08 Vacaciones de Navidad', '2027-03-22 2027-04-03 Férias da Páscoa'])
  assert.deepEqual(lu('冬休み 12月25日～1月7日\n春休み 2027年3月25日 - 2027年4月5日', { pays: 'JP', debut: '04-01' }), ['2026-12-25 2027-01-08 冬休み', '2027-03-25 2027-04-06 春休み'])
  assert.deepEqual(lu('عطلة منتصف السنة من 24 يناير الى 31 يناير 2027', { pays: 'MA' }), ['2027-01-24 2027-02-01 عطلة منتصف السنة'])
})
test('un calendrier qui ne donne que ses trimestres : les vacances sont entre les deux ; un trimestre n’en est pas une', () => {
  assert.deepEqual(lu('Term 1: 27 January to 1 April 2027\nTerm 2: 19 April - 25 June 2027', { pays: 'AU', debut: '01-01' }), ['2027-04-02 2027-04-19 Vacances'])
  assert.deepEqual(lu('Exposition du 3 au 28 mars 2027\nFête de l’école 12 juin'), [])
})
test('un fichier .ics : les journées sans école, sur toute l’année, sans les cours ni les sorties', async () => {
  const e = (s, a, b) => `BEGIN:VEVENT\r\nUID:${a}${s}\r\nDTSTART;VALUE=DATE:${a}\r\n${b ? `DTEND;VALUE=DATE:${b}\r\n` : ''}SUMMARY:${s}\r\nEND:VEVENT`
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', e('Winter Break', '20261221', '20270102'), e('Summer Break', '20270605', '20270816'), e('No School - MLK Day', '20270118'), e('Picture day', '20270320'), 'BEGIN:VEVENT', 'UID:c', 'DTSTART:20270111T080000Z', 'DTEND:20270111T090000Z', 'SUMMARY:Math', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const l = await lirePeriodesIcs(ics, new Date('2026-12-28T10:00:00Z'))
  assert.deepEqual(l.filter((p) => p.sur).map((p) => `${p.debut} ${p.fin} ${p.nom} ${p.genre}`), ['2026-12-21 2027-01-02 Winter Break vacances', '2027-01-18 2027-01-19 No School - MLK Day ferme', '2027-06-05 2027-08-16 Summer Break vacances'])
  assert.equal(l.find((p) => p.nom === 'Picture day').sur, false)
  await assert.rejects(() => lirePeriodesIcs('bonjour'), /pas-calendrier/)
})

// ───── Le planning de garde ─────
const RY = (x = {}) => ({ modele: 'semaine', cycle: G.cycleDe('semaine'), ref: '2026-12-07', heure: '16:30', lieu: 'ecole', ou: 'a', vacances: 'moitie', premiere: 'a', annee: 2026, ...x })
const ZONE_C = [P('Vacances de Noël', '2026-12-19', '2027-01-04'), P('Vacances d’hiver', '2027-02-06', '2027-02-22'), P('Vacances de printemps', '2027-04-03', '2027-04-19'), P('Pont', '2027-05-07', '2027-05-08', 'officiel', 'ferme'), P('Vacances d’été', '2027-07-03', '2027-09-02')]
test('le planning garde sa propre copie : l’école peut changer ses dates, pas les siennes', () => {
  const f = fiche('FR', 'C', ZONE_C), r = C.avecEcole(RY(), f, AUJ)
  assert.equal(C.changeLaGarde({ rythme: r, vacances: r.ecole.periodes, echanges: [] }, f, AUJ), null, 'rien n’a changé : rien à proposer')
  const g = { ...f, periodes: f.periodes.map((p) => (p.nom === 'Vacances de printemps' ? { ...p, debut: '2027-04-10', fin: '2027-04-26' } : p)) }
  const e = C.changeLaGarde({ rythme: r, vacances: r.ecole.periodes, echanges: [] }, g, AUJ)
  assert.deepEqual(e.noms, ['Vacances de printemps'])
  assert.ok(e.nuits.length > 0 && e.nuits.every((j) => j >= '2027-04-01' && j < '2027-04-27') && e.contenu.cycle === r.cycle)
  assert.deepEqual(r.ecole.periodes.find((p) => p.nom === 'Vacances de printemps'), { nom: 'Vacances de printemps', debut: '2027-04-03', fin: '2027-04-19' }, 'l’accepté n’a pas bougé')
  // un jour sans école loin d'un relais ne demande rien à personne
  assert.equal(C.changeLaGarde({ rythme: r, vacances: r.ecole.periodes, echanges: [] }, C.ecrire(f, { nom: 'Journée', debut: '2027-03-09', fin: '2027-03-10', genre: 'ferme' }), AUJ), null)
})
test('des vacances du lundi au vendredi commencent le vendredi soir ; quinze jours de travaux ne se partagent pas', () => {
  const e = C.ecolePour(fiche('BE', 'g:BE-FR', [P('Détente', '2027-02-22', '2027-03-06'), P('Travaux', '2027-03-15', '2027-03-30', 'moi', 'ferme')]), AUJ)
  assert.deepEqual(court(e.periodes), ['2027-02-20 2027-03-08 Détente', '2027-03-15 2027-03-24 Travaux', '2027-03-24 2027-03-30 Travaux'])
  const g = D.gardeAvec(RY({ ecole: e }), [])
  assert.equal(G.vacancesDuJour(g, '2027-03-20'), null); assert.equal(G.classe(g, '2027-03-26'), false)
  // un dimanche au jeudi : le week-end est le vendredi et le samedi
  assert.deepEqual(court(C.ecolePour(fiche('EG', null, [P('Break', '2027-01-24', '2027-02-05', 'moi')]), AUJ).periodes), ['2027-01-22 2027-02-07 Break'])
})
