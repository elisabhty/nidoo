import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { estNoel, aDesCadeaux, aDesPhotos, listeDOffice, listePourEvenement, memeListe, aQuiLaListe, dateDeLEvenement, evenementsPourAlbum, aUnLieuEnvie, genresPourEvenement, lieuxPourEvenement, evenementAVenir, prevuLe } = await loadTs('src/lib/liensEvenements.ts')
const evt = (title, kind, starts = '2026-12-19T12:00:00', x = {}) => ({ id: title, family_id: 'f', title, kind, starts_at: starts, all_day: true, yearly: false, created_by: null, members: [], ...x })

test('Noël en famille ouvre la wishlist de Noël, pas le marché ni le spectacle (Elisa, 15 déc.)', () => {
  for (const e of [evt('Noël', 'evenement'), evt('Réveillon de noel', 'repas'), evt('Noël chez Mamie', 'repas')]) assert.equal(estNoel(e), true, e.title)
  for (const e of [evt('Marché de Noël', 'evenement'), evt('Spectacle de Noël', 'evenement'), evt('Goûter de Noël', 'repas'), evt('Vacances de Noël', 'vacances'), evt('Noël', 'rdv'), evt('Noëlle et Paul', 'repas')]) assert.equal(estNoel(e), false, e.title)
})

test('la liste d’office : l’anniversaire d’un proche de la maison, ou Noël pour moi', () => {
  assert.deepEqual(listeDOffice(evt('Léa', 'anniversaire'), { id: 'lea' }, 'moi'), { membre: 'lea', occasion: 'anniversaire' })
  assert.equal(listeDOffice(evt('Tonton', 'anniversaire'), undefined, 'moi'), null)
  assert.deepEqual(listeDOffice(evt('Noël', 'evenement'), undefined, 'moi'), { membre: 'moi', occasion: 'noel' })
  assert.equal(listeDOffice(evt('Crémaillère', 'evenement'), undefined, 'moi'), null)
})

test('une wishlist se propose pour une fête, pas pour le dentiste ; un album, pour tout sauf un rendez-vous', () => {
  for (const e of [evt('Crémaillère', 'evenement'), evt('Le mariage de Sofia', 'sortie'), evt('Baptême de Lina', 'repas'), evt('Fête des mères', 'repas')]) assert.equal(aDesCadeaux(e), true, e.title)
  for (const e of [evt('Dentiste', 'rdv'), evt('Judo', 'activite'), evt('Léa', 'anniversaire'), evt('Déjeuner', 'repas')]) assert.equal(aDesCadeaux(e), false, e.title)
  assert.equal(aDesPhotos(evt('Dentiste', 'rdv')), false)
  assert.equal(aDesPhotos(evt('Zoo', 'sortie')), true)
})

test('la liste créée porte le nom de l’événement ; celle du même nom est reconnue, même avec une autre image', () => {
  assert.equal(listePourEvenement(evt('Crémaillère', 'evenement')), 'autre:Crémaillère|c')
  // la base garde 46 caractères en tout
  assert.ok([...listePourEvenement(evt('A'.repeat(80), 'evenement'))].length <= 46)
  assert.equal(memeListe('autre:crémaillere|f', 'autre:Crémaillère|c'), true)
  assert.equal(memeListe('autre:Mariage', 'autre:Crémaillère|c'), false)
})

test('à qui la wishlist : au seul proche concerné s’il n’a pas de compte, sinon à moi ; un proche avec compte fait la sienne', () => {
  const m = [{ id: 'moi', user_id: 'u1' }, { id: 'marc', user_id: 'u2' }, { id: 'lina', user_id: null }]
  assert.equal(aQuiLaListe({ members: [] }, m, 'moi'), 'moi')
  assert.equal(aQuiLaListe({ members: ['lina'] }, m, 'moi'), 'lina')
  assert.equal(aQuiLaListe({ members: ['marc'] }, m, 'moi'), null)
  assert.equal(aQuiLaListe({ members: ['marc', 'lina'] }, m, 'moi'), 'moi')
  assert.equal(aQuiLaListe({ members: ['parti'] }, m, 'moi'), 'moi')
})

test('les événements proposés pour un album : son nom d’abord, les derniers passés, puis à venir ; jamais un rendez-vous', () => {
  const ref = new Date(2026, 11, 15, 18)
  const l = [
    evt('Zoo', 'sortie', '2026-10-03T10:00:00'), evt('Parc', 'sortie', '2026-11-03T10:00:00'), evt('Dentiste', 'rdv', '2026-12-17T10:00:00'),
    evt('Vacances à Biarritz', 'vacances', '2026-08-12T10:00:00', { ends_on: '2026-08-26' }), evt('Crémaillère', 'evenement'),
    evt('Elisa', 'anniversaire', '1990-01-17T12:00:00', { yearly: true, repete: 'annee' }),
    evt('Week-end', 'vacances', '2026-12-14T10:00:00', { ends_on: '2026-12-16' }),
  ]
  const r = evenementsPourAlbum(l, { name: 'Biarritz', event_id: null }, ref)
  assert.deepEqual(r.memeNom.map((x) => x.e.title), ['Vacances à Biarritz'])
  assert.deepEqual(r.passes.map((x) => x.e.title), ['Parc', 'Zoo'])
  assert.deepEqual(r.aVenir.map((x) => x.e.title), ['Week-end', 'Crémaillère', 'Elisa'])
  assert.equal(dateDeLEvenement(l[3], ref), 'Du 12 au 26 août')
})

test('un resto ou une sortie à relier : pas pour un rendez-vous, l’école ni des vacances ; restos pour un repas', () => {
  assert.equal(aUnLieuEnvie({ kind: 'repas' }), true)
  assert.equal(aUnLieuEnvie({ kind: 'anniversaire' }), true)
  assert.equal(aUnLieuEnvie({ kind: 'rdv' }), false)
  assert.equal(aUnLieuEnvie({ kind: 'ecole' }), false)
  assert.equal(aUnLieuEnvie({ kind: 'vacances' }), false)
  assert.deepEqual(genresPourEvenement({ kind: 'repas' }), ['resto'])
  assert.deepEqual(genresPourEvenement({ kind: 'sortie' }), ['lieu'])
  assert.deepEqual(genresPourEvenement({ kind: 'evenement' }), ['resto', 'lieu'])
})

test('les adresses proposées : du bon genre, à tester d’abord, pas celles prévues pour un autre événement à venir', () => {
  const ref = new Date(2026, 11, 20, 18)
  const diner = { ...evt('Dîner', 'repas', '2026-12-27T20:00:00'), id: 'diner' }
  const passe = { ...evt('Avant', 'repas', '2026-11-02T20:00:00'), id: 'avant' }
  const autre = { ...evt('Ciné', 'sortie', '2026-12-23T20:00:00'), id: 'cine' }
  const l = [
    { id: 'a', genre: 'resto', titre: 'Pho', created_at: '2026-12-01', fait_at: null },
    { id: 'b', genre: 'resto', titre: 'Testé', created_at: '2026-12-10', fait_at: '2026-12-12' },
    { id: 'c', genre: 'resto', titre: 'Récent', created_at: '2026-12-15', fait_at: null },
    { id: 'd', genre: 'lieu', titre: 'Expo', created_at: '2026-12-15', fait_at: null },
    { id: 'e', genre: 'resto', titre: 'Pris', created_at: '2026-12-16', fait_at: null, event_id: 'cine' },
    { id: 'f', genre: 'resto', titre: 'Libéré', created_at: '2026-11-01', fait_at: null, event_id: 'avant' },
    { id: 'g', genre: 'resto', titre: 'Déjà là', created_at: '2026-12-18', fait_at: null, event_id: 'diner' },
  ]
  assert.deepEqual(lieuxPourEvenement(l, diner, [diner, passe, autre], ref).map((x) => x.id), ['c', 'a', 'f', 'b'])
})

test('« Prévu … » : un événement à venir ou en cours ; rien une fois passé', () => {
  const ref = new Date(2026, 11, 20, 18)
  assert.equal(prevuLe(evt('Dîner', 'repas', '2026-12-20T20:00:00'), ref), 'Prévu aujourd’hui')
  assert.equal(prevuLe(evt('Dîner', 'repas', '2026-12-21T12:00:00'), ref), 'Prévu demain')
  assert.match(prevuLe(evt('Dîner', 'repas', '2026-12-27T20:00:00'), ref), /^Prévu dim\.? 27 déc\.?$/)
  assert.match(prevuLe(evt('Brunch', 'repas', '2027-01-10T11:00:00'), ref), /2027/)
  assert.equal(prevuLe(evt('Hier', 'repas', '2026-12-19T20:00:00'), ref), null)
  assert.equal(prevuLe(undefined, ref), null)
  assert.ok(evenementAVenir(evt('Week-end', 'sortie', '2026-12-19T10:00:00', { ends_on: '2026-12-21' }), ref))
})

test('« Vous y êtes allés ? » : deux heures après le début, ou le soir pour une journée entière ; jamais pour ce qui revient', async () => {
  const { aConfirmer, jourPasse } = await loadTs('src/lib/liensEvenements.ts')
  const ev = (o) => ({ id: 'e', title: 'Sortie', kind: 'sortie', starts_at: new Date(2026, 11, 26, 15, 0).toISOString(), all_day: false, yearly: false, ...o })
  assert.equal(aConfirmer(ev(), new Date(2026, 11, 26, 16, 30)), null) // encore là-bas
  assert.equal(aConfirmer(ev(), new Date(2026, 11, 26, 17, 0))?.getHours(), 15)
  assert.ok(aConfirmer(ev(), new Date(2026, 11, 28, 9, 0)))
  const journee = ev({ all_day: true, starts_at: new Date(2026, 11, 26).toISOString() })
  assert.equal(aConfirmer(journee, new Date(2026, 11, 26, 12, 0)), null)
  assert.ok(aConfirmer(journee, new Date(2026, 11, 26, 18, 0)))
  assert.equal(aConfirmer(ev({ yearly: true }), new Date(2027, 0, 10)), null)
  assert.equal(aConfirmer(undefined), null)
  assert.equal(jourPasse(new Date(2026, 11, 26, 15), new Date(2026, 11, 26, 20)), 'aujourd’hui')
  assert.equal(jourPasse(new Date(2026, 11, 26, 15), new Date(2026, 11, 27, 9)), 'hier')
  assert.equal(jourPasse(new Date(2026, 11, 26, 15), new Date(2026, 11, 29, 9)), 'samedi 26 déc.')
})
