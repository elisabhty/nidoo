import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

const { dort, prochaineFois, revientDit, rythmeTache, tachesAFaire, uneParSerie } = await loadTs('src/lib/tachesRepetees.ts')
const { lirePhrase, phraseComprise } = await loadTs('src/lib/phrase.ts')

test('la prochaine fois : après l’échéance et après aujourd’hui (Elisa, 22 déc. : « elle revient toute seule le lundi suivant »)', () => {
  const p = prochaineFois
  assert.equal(p('semaine', '2026-12-28', '2026-12-28', '2026-12-28'), '2027-01-04') // faite le jour même
  assert.equal(p('semaine', '2026-12-28', '2026-12-28', '2026-12-22'), '2027-01-04') // en avance
  assert.equal(p('semaine', '2026-11-30', '2026-11-30', '2026-12-22'), '2026-12-28') // trois semaines de retard : une seule fois
  assert.equal(p('2semaines', '2026-12-28', '2026-12-28', '2026-12-30'), '2027-01-11')
  assert.equal(p('jour', '2026-12-20', '2026-12-22', '2026-12-22'), '2026-12-23')
  // les heures d'été et d'hiver ne décalent rien
  assert.equal(p('semaine', '2027-03-22', '2027-03-22', '2027-03-22'), '2027-03-29')
  assert.equal(p('jour', '2027-10-30', '2027-10-31', '2027-10-31'), '2027-11-01')
})

test('« le 31 » tombe fin février, puis revient au 31', () => {
  assert.equal(prochaineFois('mois', '2027-01-31', '2027-01-31', '2027-01-31'), '2027-02-28')
  assert.equal(prochaineFois('mois', '2027-01-31', '2027-02-28', '2027-02-28'), '2027-03-31')
  assert.equal(prochaineFois('mois', '2026-09-05', '2026-09-05', '2026-12-22'), '2027-01-05')
  assert.equal(prochaineFois('annee', '2028-02-29', '2028-02-29', '2028-03-01'), '2029-02-28')
  assert.equal(prochaineFois('annee', '2028-02-29', '2031-02-28', '2031-03-01'), '2032-02-29')
})

const t = (x) => ({ id: 'a', kind: 'tache', title: 'Sortir les poubelles', done: false, repete: 'semaine', serie: null, echeance: '2026-12-28', ...x })

test('la suivante attend son jour, la toute première se voit tout de suite', () => {
  assert.equal(dort(t({}), '2026-12-22'), false)
  assert.equal(dort(t({ serie: 's' }), '2026-12-22'), true)
  assert.equal(dort(t({ serie: 's' }), '2026-12-28'), false) // le jour venu
  assert.equal(dort(t({ serie: 's' }), '2026-12-30'), false) // en retard
  assert.equal(dort(t({ serie: 's', repete: null }), '2026-12-22'), false) // « Jamais » : elle rentre dans la liste
  assert.equal(dort(t({ serie: 's', done: true }), '2026-12-22'), false)
  assert.deepEqual(tachesAFaire([t({ id: 'x' }), t({ id: 'y', serie: 's' }), t({ id: 'z', done: true }), t({ id: 'c', kind: 'course' })], '2026-12-22').map((x) => x.id), ['x'])
})

test('les préparatifs d’un événement comptent une tâche qui revient une seule fois', () => {
  const faite = t({ id: 's', done: true, echeance: '2026-12-21' })
  const suivante = t({ id: 'b', serie: 's' })
  assert.deepEqual(uneParSerie([faite, suivante], '2026-12-22').map((x) => x.id), ['s'])
  assert.deepEqual(uneParSerie([faite, suivante], '2026-12-28').map((x) => x.id), ['b'])
})

test('ce qu’on en dit', () => {
  assert.equal(rythmeTache('semaine', '2026-12-28'), 'Tous les lundis')
  assert.equal(rythmeTache('2semaines', '2026-12-28'), 'Un lundi sur deux')
  assert.equal(rythmeTache('mois', '2027-01-01'), 'Tous les mois, le 1er')
  assert.equal(rythmeTache('annee', '2027-03-05'), 'Tous les ans, le 5 mars')
  assert.equal(revientDit(t({}), '2026-12-28'), 'revient lundi prochain')
  assert.equal(revientDit(t({}), '2026-12-30'), 'revient lundi')
  assert.equal(revientDit(t({}), '2026-12-22'), 'revient le 4 janvier')
  assert.equal(revientDit(t({ repete: 'jour', echeance: '2026-12-22' }), '2026-12-22'), 'revient demain')
  assert.equal(revientDit(t({ repete: 'mois', echeance: '2027-02-28', repete_origine: '2027-01-31' }), '2027-02-28'), 'revient le 31 mars')
  assert.equal(revientDit(t({ repete: null }), '2026-12-22'), null)
})

test('la phrase : « tous les lundis » devient le rythme, le nom reste court', () => {
  const maintenant = new Date(2026, 11, 22, 10)
  const ctx = { maintenant, membres: [{ id: 'p', display_name: 'Papa' }, { id: 'l', display_name: 'Léa' }], moi: 'e', repete: true }
  const lu = (x, c = ctx) => { const r = lirePhrase(x, c, 'tache'); return [r.titre, r.repete, r.jour, r.qui.join('+')] }
  const attendu = {
    'Sortir les poubelles tous les lundis': ['Sortir les poubelles', 'semaine', '2026-12-28', ''],
    'Papa doit sortir les poubelles tous les lundis': ['Sortir les poubelles', 'semaine', '2026-12-28', 'p'],
    'Tous les mardis arroser les plantes': ['Arroser les plantes', 'semaine', '2026-12-22', ''],
    'Sortir le chien tous les soirs': ['Sortir le chien le soir', 'jour', null, ''],
    'Donner le médicament chaque matin': ['Donner le médicament le matin', 'jour', null, ''],
    'Faire le lit tous les jours': ['Faire le lit', 'jour', null, ''],
    'Changer les draps toutes les deux semaines': ['Changer les draps', '2semaines', null, ''],
    'Nettoyer la litière un jeudi sur deux': ['Nettoyer la litière', '2semaines', '2026-12-24', ''],
    'Payer le loyer tous les 5 du mois': ['Payer le loyer', 'mois', '2027-01-05', ''],
    'Payer la cantine le 1er de chaque mois': ['Payer la cantine', 'mois', '2027-01-01', ''],
    'Faire le ménage tous les week-ends': ['Faire le ménage', 'semaine', '2026-12-26', ''],
    'Réviser la voiture chaque année': ['Réviser la voiture', 'annee', null, ''],
    // rien ne revient ici
    'Sortir les poubelles lundi': ['Sortir les poubelles', null, '2026-12-28', ''],
    'Acheter du pain ce soir': ['Acheter du pain ce soir', null, '2026-12-22', ''],
  }
  for (const [x, a] of Object.entries(attendu)) assert.deepEqual(lu(x), a, x)
  // tant que la base ne sait pas la faire revenir : le nom garde ses mots, comme avant
  assert.deepEqual(lu('Sortir les poubelles tous les lundis', { ...ctx, repete: false }), ['Sortir les poubelles tous les lundis', null, '2026-12-28', ''])
  assert.equal(phraseComprise(lirePhrase('Sortir les poubelles tous les lundis', ctx, 'tache'), () => '', 'tache', maintenant), 'Lundi 28 décembre · chaque semaine')
})

test('la base et l’appli parlent des mêmes rythmes', () => {
  const sql = readFileSync('supabase/migrations/20261222120000_taches_repetees.sql', 'utf8')
  assert.match(sql, /repete in \('jour', 'semaine', '2semaines', 'mois', 'annee'\)/)
  // un proche n'est pas prévenu à chaque retour, et le widget ne montre pas celles qui attendent
  assert.match(sql, /if new\.serie is not null then return null/)
  assert.match(sql, /not \(i\.serie is not null and i\.repete is not null and i\.echeance > /)
})
