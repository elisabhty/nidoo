import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { accesAgenda, accesCreation, evenementVisible, preparatifAutorise } = await loadTs('src/lib/accesAgenda.ts')
const { conflitsAgenda, conflitsHoraires } = await loadTs('src/lib/conflitsAgenda.ts')
const { datesSynchronisables, nouvelImport } = await loadTs('src/lib/agendaRegles.ts')
const { prochainASuivre } = await loadTs('src/lib/directRegles.ts')
const { peutModifierEvenement } = await loadTs('src/lib/droits.ts')
const membres = ['Alex', 'Léa', 'Tom', 'Sami', 'Lina', 'Zoé'].map((display_name, i) => ({ id: String(i), display_name }))
const prive = { visibilite: 'prive', visible_par: [] }
const selection = { visibilite: 'selection', visible_par: ['1', '2'] }
const date = new Date(2026, 11, 21, 14)
const rdv = { id: 'e', created_by: '0', title: 'Rendez-vous', kind: 'rdv', starts_at: date.toISOString(), members: ['5'] }
const lecteurs = e => membres.filter(m => evenementVisible(e, m.id)).map(m => m.id)
const demande = { debut: date, participants: ['5'], kind: 'rdv', repete: null }
const conflit = (events, modif = {}, cours = []) => conflitsAgenda({ ...demande, ...modif }, events, membres, '0', () => cours)
const plage = { member_id: '5', titre: 'Tennis', jour: 1, debut: '14:00', fin: '15:00', semaine: 'toutes', preparatifs: [] }

test('six comptes, un seul participant, trois audiences distinctes et sélection vide privée', () => {
  assert.equal(lecteurs(rdv).length, 6)
  assert.deepEqual(lecteurs({ ...rdv, ...prive }), ['0'])
  assert.deepEqual(lecteurs({ ...rdv, ...selection }), ['0', '1', '2'])
  assert.deepEqual(accesCreation({ ...selection, visible_par: ['0'] }, '0'), prive)
  assert.deepEqual(lecteurs({ ...rdv, ...prive, created_by: null }), [])
  const anniv = { ...rdv, kind: 'anniversaire', ...selection, members: ['1'] }
  assert.equal(peutModifierEvenement(anniv, membres, membres[1]), false)
  assert.equal(peutModifierEvenement(anniv, membres, membres[0]), true)
})

test('un préparatif créé par un invité inclut l’auteur mais ne peut pas élargir le partage', () => {
  const e = { ...rdv, ...selection }
  const t = { created_by: '1', ...accesAgenda(e, '1') }
  assert.deepEqual(lecteurs(t), lecteurs(e))
  assert.ok(preparatifAutorise(e, t))
  assert.ok(!preparatifAutorise(e, { ...t, assigned_to: '5' }))
  assert.ok(!preparatifAutorise(e, { ...t, aussi_a: ['2', '4'] }))
  assert.ok(!preparatifAutorise(e, { ...t, visibilite: 'famille' }))
})

test('agenda, les six personnes et les six contraintes apparaissent ensemble', () => {
  const liste = membres.map(m => ({ ...rdv, members: [m.id], title: m.display_name, id: m.id }))
  const tous = conflit(liste, { participants: [] })
  assert.equal(tous.details.length, 6)
  assert.match(tous.titre, /toi, Léa, Tom, Sami, Lina et Zoé/)
  assert.equal(conflit(liste).details.length, 1)
  assert.equal(conflit([rdv], { participants: ['0', '1'] }), null)
  assert.ok(conflit([{ ...rdv, members: [] }]))
  assert.ok(conflit([{ ...rdv, kind: 'activite' }]))
  // le judo de 14 h et le dentiste de 14 h 30, pour la même personne ; un dîner une demi-heure après ne dit rien
  const apres = new Date(+date + 30 * 60000).toISOString()
  assert.ok(conflit([{ ...rdv, kind: 'activite', starts_at: apres }]))
  assert.equal(conflit([{ ...rdv, kind: 'repas', starts_at: apres }]), null)
})

test('aucune information sur les dates invisibles, aucun conflit avec soi-même, les anniversaires ou les journées entières', () => {
  const invisibles = [prive, selection].map(a => ({ ...rdv, ...a, created_by: '3', title: 'Secret' }))
  assert.equal(conflit([...invisibles, { ...rdv, all_day: true }, { ...rdv, kind: 'anniversaire' }]), null)
  assert.equal(conflit([rdv], { id: rdv.id }), null)
  assert.doesNotMatch(JSON.stringify(conflit([...invisibles, rdv])), /Secret/)
  assert.equal(prochainASuivre([{ ...rdv, ...prive, members: [] }], '0', [], new Date(+date - 3600000)), null)
})

test('rendez-vous à moins d’une heure même de part et d’autre de minuit, occurrences dans les quatre semaines', () => {
  const minuit = new Date(2026, 11, 22, 0, 15)
  const avant = minutes => ({ ...rdv, starts_at: new Date(+minuit - minutes * 60000).toISOString() })
  assert.ok(conflit([avant(59)], { debut: minuit }))
  assert.equal(conflit([avant(60)], { debut: minuit }), null)
  const apres = n => ({ ...rdv, starts_at: new Date(2026, 11, 21 + n, 14).toISOString() })
  assert.equal(conflit([apres(7)], { repete: '2semaines' }), null)
  assert.equal(conflit([apres(14)], { repete: 'semaine' }).jour.getDate(), 4)
  assert.ok(conflit([{ ...apres(-7), repete: 'semaine' }]))
  assert.equal(conflit([apres(28)], { repete: 'jour' }), null)
})

test('agenda et emploi du temps, début inclus, fin exclue, pas de conflit sur un cours annulé ou pour un autre membre', () => {
  assert.ok(conflit([], {}, [plage]))
  assert.equal(conflit([], { debut: new Date(+date + 3600000) }, [plage]), null)
  assert.equal(conflit([], {}, [{ ...plage, annule: true }, { ...plage, member_id: '0' }]), null)
})

test('saisie des horaires, semaine A/B, vacances, exception, modification et rendez-vous privés', () => {
  const d = { cours: [{ ...plage, semaine: 'A', id: 'c' }], seances: [], enfants: [{ member_id: '5', semaine_a: '2026-12-21' }] }
  const verifier = options => conflitsHoraires({ membre: membres[5], moi: '0', nouveaux: [plage], donnees: d, events: [], vacances: [], date, ...options })
  assert.ok(verifier({}))
  assert.equal(verifier({ ignorer: ['c'] }), null)
  assert.equal(verifier({ date: new Date(2026, 11, 28) }), null)
  assert.equal(verifier({ vacances: [{ debut: '2026-12-20', fin: '2026-12-30' }] }), null)
  assert.equal(verifier({ donnees: { ...d, exceptions: [{ jour: '2026-12-21', cours_id: 'c', annule: true }] } }), null)
  assert.equal(verifier({ ignorer: ['c'], events: [{ ...rdv, ...prive, created_by: '1' }] }), null)
  assert.ok(verifier({ ignorer: ['c'], events: [rdv] }))
  assert.equal(verifier({ nouveaux: [{ ...plage, debut: '13:00', fin: '14:00' }], events: [rdv] }), null)
})

test('la synchronisation ne rattache pas un import privé à la date familiale ou à celle d’un proche', () => {
  const importation = nouvelImport({ titre: 'Sport', debut: +date, fin: +date + 3600000, journee: false }, '0', prive)
  assert.deepEqual(importation.members, ['0'])
  assert.deepEqual(lecteurs({ ...rdv, ...importation }), ['0'])
  const liste = [rdv, { ...rdv, ...prive, id: 'p' }, { ...rdv, id: 'a', created_by: '1' }]
  assert.deepEqual(datesSynchronisables(liste, {}, '0', prive).map(e => e.id), ['p'])
  assert.deepEqual(datesSynchronisables(liste, { r: { id: 'e' } }, '0', prive).map(e => e.id), ['e', 'p'])
})
