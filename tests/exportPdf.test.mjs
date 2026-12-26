// L'agenda d'un mois et les choses à faire, en PDF : ce qui s'écrit, et où
import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { loadTs } from './loadTs.mjs'
const { semainesDuMois } = await loadTs('src/lib/agendaPdf.ts'), { groupesTaches } = await loadTs('src/lib/tachesPdf.ts'), { couper } = await loadTs('src/lib/pdfBase.ts')
const evt = (id, d, o = {}) => ({ id, title: id, kind: 'autre', all_day: false, starts_at: d.toISOString(), members: [], ...o })
const tout = { all_day: true }

test('les semaines du mois, du lundi au dimanche ; les jours des autres mois restent vides', () => {
  const s = semainesDuMois([evt('loyer', new Date(2026, 0, 5), { ...tout, repete: 'mois' }), evt('fin', new Date(2026, 11, 31, 19, 30))], 2027, 0)
  assert.equal(s.length, 5)
  assert.deepEqual([s[0].cases[0].jour.getDate(), s[0].cases[0].ici, s[4].cases[6].jour.getDate()], [28, false, 31])
  assert.deepEqual(s[0].cases[3].faits, [], 'le réveillon est en décembre')
  assert.equal(s[1].cases[1].faits[0].titre, 'loyer')
  assert.equal(semainesDuMois([], 2027, 1).length, 4, 'février 2027 commence un lundi')
})
test('ce qui dure est un ruban par semaine, jamais deux sur la même ligne', () => {
  const s = semainesDuMois([
    evt('vacances', new Date(2026, 11, 19), { ...tout, ends_on: '2027-01-03' }),
    evt('ski', new Date(2027, 0, 18), { ...tout, ends_on: '2027-01-26' }),
    evt('mamie', new Date(2027, 0, 20, 17, 30), { ends_on: '2027-01-21' }),
    evt('travaux', new Date(2027, 0, 22), { ...tout, ends_on: '2027-01-24' }),
    evt('judo', new Date(2027, 0, 20, 18)),
  ], 2027, 0)
  const lire = (n) => s[n].rubans.map((r) => [r.fait.titre, r.de, r.a, r.ligne, r.suite, r.encore])
  assert.deepEqual(lire(0), [['vacances', 4, 6, 0, true, false]])
  assert.deepEqual(lire(3), [['ski', 0, 6, 0, false, true], ['mamie', 2, 3, 1, false, false], ['travaux', 4, 6, 1, false, false]])
  assert.deepEqual(lire(4), [['ski', 0, 1, 0, true, false]])
  assert.equal(s[3].rubans[1].fait.heure, '17 h 30')
  assert.deepEqual(s[3].cases[2].faits.map((f) => f.titre), ['judo'])
})
test('un quatrième événement long le même jour s’écrit jour par jour : rien ne disparaît', () => {
  const s = semainesDuMois(['a', 'b', 'c', 'd'].map((x) => evt(x, new Date(2027, 0, 5), { ...tout, ends_on: '2027-01-06' })), 2027, 0)
  assert.equal(s[1].rubans.length, 3)
  assert.deepEqual(s[1].cases.map((c) => c.faits.map((f) => f.titre).join()), ['', 'd', 'd', '', '', '', ''])
})
test('les choses à faire, par personne : à deux, chacun a la sienne ; la plus pressée d’abord', () => {
  const t = (title, assigned_to, echeance, aussi_a) => ({ id: title, title, assigned_to, echeance, aussi_a })
  const g = groupesTaches([t('ampoules', 'p'), t('sapin', 'm', '2027-01-06', ['p']), t('merci', null), t('poubelles', 'p', '2026-12-26'), t('partie', 'inconnu')], [{ id: 'm', display_name: 'Inès' }, { id: 'p', display_name: 'Papa' }], new Date(2026, 11, 26, 9))
  assert.deepEqual(g.map((x) => [x.nom, x.taches.map((y) => y.titre).join()]), [['Toute la maison', 'merci,partie'], ['Inès', 'sapin'], ['Papa', 'poubelles,sapin,ampoules']])
  assert.deepEqual(g[2].taches.map((x) => [x.quand, x.presse]), [['Aujourd’hui', true], ['Mercredi 6 janvier', false], ['', false]])
})
test('les lignes se coupent aux espaces et après un tiret, sans perdre une lettre', () => {
  const doc = { getTextWidth: (t) => t.length, splitTextToSize: (t, l) => t.match(new RegExp(`.{1,${l}}`, 'g')) }
  assert.deepEqual(couper(doc, '18\u00A0h  Réunion parents-professeurs', 22), ['18\u00A0h  Réunion parents-', 'professeurs'])
  assert.deepEqual(couper(doc, 'Anticonstitutionnellement parlant', 10), ['Anticonsti', 'tutionnell', 'ement', 'parlant'])
  assert.deepEqual(couper(doc, 'Papa', 10), ['Papa'])
  assert.deepEqual(couper(doc, 'Lundi - mardi', 7), ['Lundi -', 'mardi'])
})
