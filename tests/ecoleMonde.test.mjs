// Les emplois du temps du monde entier, côté appli (Elisa, 28 déc.).
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const C = await loadTs('src/lib/cours.ts')
const { icsDuTelephone } = await loadTs('src/lib/calendrierEcoleIcs.ts')
const { PLATEFORMES, plateformesDe, paysEcole, PAYS_ECOLE } = await loadTs('src/lib/plateformesEcole.ts')
const { lireCalendrier } = await loadTs('supabase/functions/sync-ical/ical.ts')
const { lireEmploi } = await loadTs('src/lib/lecture/emploi.ts')

const seance = (o) => ({ id: o.uid ?? 's', member_id: 'lea', uid: 'u', fin: o.debut, titre: 'Maths', salle: null, annule: false, motif: null, ...o })
const donnees = (seances, cours = []) => ({ cours, seances, enfants: [], prets: [], zone: null })
const cours = { id: 'c', family_id: 'f', member_id: 'lea', jour: 4, debut: '10:00', fin: '11:00', titre: 'Maths', salle: null, semaine: 'toutes', preparatifs: [] }

test('l’école est à son heure, d’où qu’on la regarde', () => {
  // 8 h 30 à Tokyo, un jeudi : la veille au soir à Paris et à New York
  const d = donnees([seance({ debut: '2027-01-13T23:30:00Z', fin: '2027-01-14T00:20:00Z', fuseau: 'Asia/Tokyo' })])
  const l = C.creneauxDuJour(d, 'lea', new Date(2027, 0, 14))
  assert.deepEqual(l.map((c) => [c.debut, c.fin]), [['08:30', '09:20']])
  assert.equal(C.creneauxDuJour(d, 'lea', new Date(2027, 0, 13)).length, 0)
  // sans fuseau (lue avant la migration) : comme avant
  assert.equal(C.creneauxDuJour(donnees([seance({ debut: new Date(2027, 0, 14, 8, 30).toISOString(), fin: new Date(2027, 0, 14, 9, 20).toISOString() })]), 'lea', new Date(2027, 0, 14))[0].debut, '08:30')
})

test('les journées entières ne sont pas des cours ; une école fermée vide la journée, sauf un examen', () => {
  const ferme = seance({ uid: 'f', titre: 'School closed', genre: 'ferme', journee: true, debut: '2027-01-14T12:00:00+00:00', fin: '2027-01-15T12:00:00+00:00' })
  const d = donnees([ferme], [cours])
  assert.equal(C.journeesDuJour(d, 'lea', new Date(2027, 0, 14)).length, 1)
  assert.equal(C.journeesDuJour(d, 'lea', new Date(2027, 0, 15)).length, 1)
  assert.equal(C.journeesDuJour(d, 'lea', new Date(2027, 0, 16)).length, 0)
  assert.equal(C.creneauxDuJour(d, 'lea', new Date(2027, 0, 14)).length, 0)
  assert.equal(C.creneauxDuJour(d, 'lea', new Date(2027, 0, 21)).length, 1)
  const examen = seance({ uid: 'x', titre: 'Final exam', genre: 'examen', debut: new Date(2027, 0, 14, 9).toISOString(), fin: new Date(2027, 0, 14, 11).toISOString() })
  assert.deepEqual(C.creneauxDuJour(donnees([ferme, examen], [cours]), 'lea', new Date(2027, 0, 14)).map((c) => c.titre), ['Final exam'])
  // une sortie n'empêche pas les cours
  assert.equal(C.creneauxDuJour(donnees([{ ...ferme, genre: 'sortie' }], [cours]), 'lea', new Date(2027, 0, 14)).length, 1)
  assert.equal(C.joursOccupes(donnees([{ ...ferme, debut: '2027-01-17T12:00:00Z', fin: '2027-01-17T12:00:00Z' }]), 'lea').size, 0)
})

test('une matière garde son image dans toutes les langues', () => {
  for (const [t, e] of [['수학', '📐'], ['数学', '📐'], ['رياضيات', '📐'], ['Mathe', '📐'], ['Matemáticas', '📐'], ['Science', '🔬'], ['体育', '👟'], ['P.E.', '👟'], ['Music', '🎵'], ['Geschichte', '🌍'], ['Kunst', '🎨'], ['国語', '📚'], ['Lunch', '🍽️'], ['Maths', '📐'], ['Piscine', '🏊']]) assert.equal(C.apparence(t).emoji, e, t)
  assert.equal(C.apparence('中間試験', 'examen').emoji, '📝')
})

test('le calendrier du téléphone, écrit comme un fichier d’école, se relit à l’identique', () => {
  const maintenant = new Date(2027, 0, 14, 7), h = (j, x, m = 0) => new Date(2026, 8, j, x, m).getTime()
  const ics = icsDuTelephone([
    { cle: 'a', titre: 'Math; group 2, A', debut: h(7, 9), fin: h(7, 10), journee: false, lieu: 'Room 4', repete: 'semaine' },
    { cle: 'b', titre: 'Field trip', debut: new Date(2027, 0, 20).getTime(), fin: new Date(2027, 0, 20, 23, 59, 59).getTime(), journee: true },
    { cle: 'c', titre: 'Passé', debut: h(8, 9), fin: h(8, 10), journee: false },
  ], 'École de Léa', Intl.DateTimeFormat().resolvedOptions().timeZone, maintenant)
  const l = lireCalendrier(ics, new Date(2027, 0, 7), new Date(2027, 2, 11))
  const maths = l.filter((x) => x.uid === 'a')
  assert.equal(maths.length, 8)
  assert.deepEqual([maths[0].titre, maths[0].salle], ['Math; group 2, A', 'Room 4'])
  assert.ok(maths.every((x) => new Date(x.debut).getHours() === 9 && new Date(x.debut).getDay() === 1))
  const sortie = l.find((x) => x.uid === 'b')
  assert.deepEqual([sortie.genre, sortie.journee, sortie.debut.slice(0, 10), sortie.fin.slice(0, 10)], ['sortie', true, '2027-01-20', '2027-01-20'])
  assert.ok(!l.some((x) => x.uid === 'c'))
})

test('le répertoire : chaque pays a les siennes, et on ne promet que ce qui existe', () => {
  assert.equal(new Set(PLATEFORMES.map((p) => p.id)).size, PLATEFORMES.length)
  for (const p of PLATEFORMES) if (p.moyen !== 'document') assert.ok(p.etapes?.length, `${p.nom} : comment faire ?`)
  for (const c of PAYS_ECOLE) assert.ok(plateformesDe(c).ici.length, c)
  assert.deepEqual(plateformesDe('FR').ici.map((p) => p.id), ['pronote', 'ecoledirecte', 'skolengo'])
  assert.equal(plateformesDe('DE').ici[0].moyen, 'lien')
  assert.equal(paysEcole('MQ'), 'FR')
  assert.equal(plateformesDe('SN').ici.length, 0)
  assert.ok(plateformesDe('SN').partout.length > 4)
  assert.deepEqual(plateformesDe('FR', 'manage bac').ici.map((p) => p.id), ['managebac'])
  assert.deepEqual(plateformesDe('JP', 'untis').ici.map((p) => p.id), ['webuntis'])
})

const tableau = (jours, heures, matieres, droite = false) => {
  const m = [], L = 140, n = jours.length, X = (i) => (droite ? 20 + (n - 1 - i) * L : 160 + i * L)
  jours.forEach((t, i) => m.push({ t, x: X(i), y: 20, w: 80, h: 16 }))
  heures.forEach((t, r) => { m.push({ t, x: droite ? 20 + n * L : 10, y: 80 + r * 60, w: 120, h: 16 }); jours.forEach((_, i) => m.push({ t: matieres[(r + i) % matieres.length], x: X(i), y: 80 + r * 60, w: 90, h: 16 })) })
  return m
}
test('une feuille d’emploi du temps se lit dans la langue de l’école', () => {
  const E = ['8:30 - 9:30', '9:30 - 10:30', '14:00 - 15:00'], AM = ['8:30 AM - 9:30 AM', '9:30 AM - 10:30 AM', '2:00 PM - 3:00 PM'], sans = ['8:30 - 9:30', '9:30 - 10:30', '2:00 - 3:00']
  for (const [nom, j, h, m, d] of [
    ['anglais', ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], AM, ['Math', 'Science', 'History']], ['anglais, sans AM ni PM', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], sans, ['Math', 'Science', 'History']],
    ['espagnol', ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'], E, ['Mates', 'Lengua', 'Inglés']], ['portugais', ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'], E, ['Matemática', 'História', 'Inglês']],
    ['italien', ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì'], E, ['Matematica', 'Storia', 'Inglese']], ['allemand', ['Mo', 'Di', 'Mi', 'Do', 'Fr'], E, ['Mathe', 'Deutsch', 'Sport']],
    ['japonais', ['月', '火', '水', '木', '金'], E, ['数学', '国語', '英語']], ['coréen', ['월요일', '화요일', '수요일', '목요일', '금요일'], E, ['수학', '국어', '영어']],
  ]) {
    const l = lireEmploi(tableau(j, h, m, d))
    assert.equal(l.length, 15, nom)
    assert.deepEqual([...new Set(l.map((x) => x.debut))], ['08:30', '09:30', '14:00'], nom)
    assert.deepEqual([...new Set(l.map((x) => x.jour))], [1, 2, 3, 4, 5], nom)
  }
  // de droite à gauche, du dimanche au jeudi
  const l = lireEmploi(tableau(['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'], E, ['رياضيات', 'علوم', 'عربي'], true))
  assert.equal(l.length, 15)
  assert.deepEqual([...new Set(l.map((x) => x.jour))], [1, 2, 3, 4, 7])
  assert.equal(lireEmploi(tableau(['Monday', 'Tuesday', 'Wednesday'], ['8:30 - 9:30', '12:00 - 1:00'], ['Math', 'Lunch', 'Recess'])).every((x) => x.titre === 'Math'), true)
})
