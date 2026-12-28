import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { lirePhrase, phraseComprise, memeEvenement, dernierPareil, evenementDont } = await loadTs('src/lib/phrase.ts')
const { ideesPreparatifs } = await loadTs('src/lib/preparatifs.ts')

// un lundi soir
const maintenant = new Date(2026, 11, 21, 18, 30)
const membres = [['e', 'Elisa'], ['p', 'Papa'], ['l', 'Léa'], ['m', 'Mamie Jo'], ['r', 'Rose']].map(([id, display_name]) => ({ id, display_name }))
const endroits = ['Maison', 'École', 'Chez Mamie Jo', 'Bureau de Papa'].map((nom, i) => ({ id: `x${i}`, nom }))
const lire = (t, genre = 'evenement', o = {}) => lirePhrase(t, { maintenant, membres, moi: 'e', endroits, ...o }, genre)
const court = (x) => Object.fromEntries(Object.entries({ titre: x.titre, jour: x.jour, heure: x.heure, fin: x.fin, repete: x.repete, qui: x.qui.join('+') || null, lieu: x.lieu?.nom ?? null }).filter(([, v]) => v))

const EVENEMENTS = {
  'Dentiste Léa demain 14h30': { titre: 'Dentiste Léa', jour: '2026-12-22', heure: '14:30', qui: 'l' },
  'Rendez-vous chez le dentiste pour Léa mardi 22 décembre à 14h30': { titre: 'Dentiste Léa', jour: '2026-12-22', heure: '14:30', qui: 'l' },
  'Rendez-vous chez Mamie Jo samedi à 15 h': { titre: 'RDV Mamie Jo', jour: '2026-12-26', heure: '15:00', lieu: 'Chez Mamie Jo' },
  'Rendez-vous à la mairie mardi à 10 h': { titre: 'RDV mairie', jour: '2026-12-22', heure: '10:00' },
  'Rendez-vous chez le médecin': { titre: 'Médecin' },
  'RDV Mamie Jo samedi à 15 h': { titre: 'RDV Mamie Jo', jour: '2026-12-26', heure: '15:00', lieu: 'Chez Mamie Jo' },
  'Judo Léa tous les mercredis à 17h30': { titre: 'Judo Léa', jour: '2026-12-23', heure: '17:30', repete: 'semaine', qui: 'l' },
  'Dîner chez Mamie Jo samedi soir': { titre: 'Dîner chez Mamie Jo', jour: '2026-12-26', heure: '19:00', lieu: 'Chez Mamie Jo' },
  'Cinéma avec Papa ce week-end à 20h': { titre: 'Cinéma avec Papa', jour: '2026-12-26', heure: '20:00', qui: 'e+p' },
  'Vacances à la mer du 12 au 18 juillet': { titre: 'Vacances à la mer', jour: '2027-07-12', fin: '2027-07-18' },
  'Ski du 28 décembre au 3 janvier': { titre: 'Ski', jour: '2026-12-28', fin: '2027-01-03' },
  'Noël chez Mamie Jo': { titre: 'Noël chez Mamie Jo', jour: '2026-12-25', lieu: 'Chez Mamie Jo' },
  'Marché de Noël samedi': { titre: 'Marché de Noël', jour: '2026-12-26' },
  'Spectacle de Noël': { titre: 'Spectacle de Noël' },
  'Médecin après-demain à 9 heures et demie': { titre: 'Médecin', jour: '2026-12-23', heure: '09:30' },
  'Réunion au bureau de Papa jeudi 10h': { titre: 'Réunion au bureau de Papa', jour: '2026-12-24', heure: '10:00', lieu: 'Bureau de Papa' },
  'Resto demain soir 8h': { titre: 'Resto', jour: '2026-12-22', heure: '20:00' },
  'Coiffeur lundi en huit 10h': { titre: 'Coiffeur', jour: '2027-01-04', heure: '10:00' },
  'Théâtre jeudi 31': { titre: 'Théâtre', jour: '2026-12-31' },
  'Garde une semaine sur deux': { titre: 'Garde', repete: '2semaines' },
  'Bal du samedi': { titre: 'Bal du samedi', jour: '2026-12-26' },
  // l'épreuve du 22 déc. : le moment d'une habitude, les jours mal tapés, « dans quinze jours », les fêtes mobiles
  'Danse Léa tous les samedis matin': { titre: 'Danse Léa', jour: '2026-12-26', heure: '09:00', repete: 'semaine', qui: 'l' },
  'Yoga chaque lundi soir à 19h30': { titre: 'Yoga', jour: '2026-12-21', heure: '19:30', repete: 'semaine' },
  'Dentiste demin 14h30': { titre: 'Dentiste', jour: '2026-12-22', heure: '14:30' },
  'Judo Léa mecredi 14h': { titre: 'Judo Léa', jour: '2026-12-23', heure: '14:00', qui: 'l' },
  'Dentiste dans 15 jours à 10h': { titre: 'Dentiste', jour: '2027-01-04', heure: '10:00' },
  'Fête des mères': { titre: 'Fête des mères', jour: '2027-05-30' },
  'Mardi gras à l’école': { titre: 'Mardi gras à l’école', jour: '2027-02-09', lieu: 'École' },
  // un anniversaire ne dit pas qui y participe
  'Anniversaire de Léa samedi 26 à 15h': { titre: 'Anniversaire de Léa', jour: '2026-12-26', heure: '15:00' },
}
for (const [t, attendu] of Object.entries(EVENEMENTS)) test(`événement : « ${t} »`, () => assert.deepEqual(court(lire(t)), attendu))

const TACHES = {
  'J’ai besoin de sortir les poubelles': { titre: 'Sortir les poubelles', qui: 'e' },
  'Il faudrait nettoyer le four': { titre: 'Nettoyer le four' },
  'Peux-tu étendre le linge': { titre: 'Étendre le linge' },
  'Ajoute une tâche : vider le lave-vaisselle': { titre: 'Vider le lave-vaisselle' },
  'Prendre rendez-vous chez le dentiste': { titre: 'Prendre rendez-vous chez le dentiste' },
  'Appeler le dentiste demain': { titre: 'Appeler le dentiste', jour: '2026-12-22' },
  'Papa sort les poubelles mardi': { titre: 'Sortir les poubelles', jour: '2026-12-22', qui: 'p' },
  'Papa doit sortir les poubelles demain soir': { titre: 'Sortir les poubelles le soir', jour: '2026-12-22', qui: 'p' },
  'Papa et Léa doivent ranger la chambre': { titre: 'Ranger la chambre', qui: 'p+l' },
  'Papa imprime les billets': { titre: 'Imprimer les billets', qui: 'p' },
  'Léa emballe les cadeaux jeudi': { titre: 'Emballer les cadeaux', jour: '2026-12-24', qui: 'l' },
  'Léa : ranger ta chambre': { titre: 'Ranger ta chambre', qui: 'l' },
  'Laver la voiture (Papa)': { titre: 'Laver la voiture', qui: 'p' },
  'Rappelle-moi de payer la cantine avant vendredi': { titre: 'Payer la cantine', jour: '2026-12-25', qui: 'e' },
  'Il faut acheter du pain ce soir': { titre: 'Acheter du pain ce soir', jour: '2026-12-21' },
  'Payer les impôts le 15': { titre: 'Payer les impôts', jour: '2027-01-15' },
  'Papa, tu peux acheter du pain demain stp ?': { titre: 'Acheter du pain', jour: '2026-12-22', qui: 'p' },
  'Papa acheter le pain': { titre: 'Acheter le pain', qui: 'p' },
  '@Papa sortir les poubelles': { titre: 'Sortir les poubelles', qui: 'p' },
  'Papa et Léa rangent le garage samedi': { titre: 'Ranger le garage', jour: '2026-12-26', qui: 'p+l' },
  'Papa s’occupe des courses': { titre: 'S’occuper des courses', qui: 'p' },
  'J’appelle la mutuelle demain': { titre: 'Appeler la mutuelle', jour: '2026-12-22', qui: 'e' },
  'Léa doit pas oublier son sac': { titre: 'Ne pas oublier son sac', qui: 'l' },
  // réserver « pour samedi » se fait avant samedi : le nom garde son jour, et la tâche n'a pas cette date
  'Réserver le restaurant pour samedi': { titre: 'Réserver le restaurant pour samedi' },
  'Acheter le cadeau pour vendredi': { titre: 'Acheter le cadeau', jour: '2026-12-25' },
  'Repas de dimanche à préparer': { titre: 'Repas de dimanche à préparer', jour: '2026-12-27' },
}
for (const [t, attendu] of Object.entries(TACHES)) test(`tâche : « ${t} »`, () => assert.deepEqual(court(lire(t, 'tache')), attendu))

test('dans le doute, rien n’est deviné', () => {
  for (const t of ['Acheter un cadeau pour Papa', 'Demander à Papa de réparer le vélo', 'Faire 2h de ménage', 'Payer 1/2 du loyer', 'Acheter une robe rose', 'Vaccin du chat la semaine prochaine', 'Papa', 'Léa cahier de maths', 'Cadeau de mon mari', 'Soirée Jedi']) {
    assert.deepEqual(court(lire(t, 'tache')), { titre: t }, t)
  }
  for (const t of ['Dentiste', 'Vélo 2h', 'Sport une heure', 'Film 2h30 de bonheur', 'Foot lundi et jeudi', 'Foot tous les lundis et jeudis', 'Week-end à Lyon', 'Piscine 24h sur 24']) {
    assert.deepEqual(court(lire(t)), { titre: t }, t)
  }
})

test('l’heure d’une tâche reste dans son nom, le jour en sort', () => {
  assert.equal(lire('Appeler le médecin demain à 18h', 'tache').titre, 'Appeler le médecin à 18h')
})

test('un créneau : le début dans l’agenda, la fin à part', () => {
  const x = lire('Piscine de 14h à 16h dimanche')
  assert.deepEqual([x.titre, x.heure, x.jusqua, x.jour], ['Piscine', '14:00', '16:00', '2026-12-27'])
})

test('une seule fois, ou une habitude', () => {
  assert.equal(lire('Piscine samedi').habituel, false)
  assert.equal(lire('Piscine le samedi').habituel, true)
})

test('« ce soir » écrit tard : la prochaine heure', () => {
  assert.equal(lire('Apéro ce soir', 'evenement', { maintenant: new Date(2026, 11, 21, 21, 30) }).heure, '22:00')
})

test('un jour qui ne va pas avec sa date : la date l’emporte, et on le dit', () => {
  const x = lire('Kermesse samedi 20 juin')
  assert.deepEqual([x.jour, x.pasLe], ['2027-06-20', 'samedi'])
  assert.equal(phraseComprise(x, () => '', 'evenement', maintenant), 'Dimanche 20 juin 2027 (pas un samedi)')
  assert.equal(lire('Kermesse dimanche 20 juin').pasLe, undefined)
})

test('deux proches du même nom : on ne choisit pas', () => {
  const x = lire('Judo Léa demain', 'evenement', { membres: [...membres, { id: 'l2', display_name: 'Léa' }] })
  assert.deepEqual(x.qui, [])
})

test('ce qui a été compris se lit en une ligne', () => {
  const nom = (id) => membres.find((m) => m.id === id).display_name
  assert.equal(phraseComprise(lire('Dentiste Léa demain 14h30'), nom, 'evenement', maintenant), 'Demain à 14h30 · Léa')
  assert.equal(phraseComprise(lire('Mer du 12 au 18 juillet'), nom, 'evenement', maintenant), 'Du 12 au 18 juillet')
  assert.equal(phraseComprise(lire('Papa sort les poubelles mardi', 'tache'), nom, 'tache', maintenant), 'Demain · pour Papa')
})

test('comme la dernière fois : le même événement, à l’ordre et aux fautes près', () => {
  assert.ok(memeEvenement('Dentiste Léa', 'Rdv chez le dentiste de Léa'))
  assert.ok(memeEvenement('Dentite Léa', 'Dentiste de Léa'))
  assert.ok(!memeEvenement('Dentiste Léa', 'Dentiste Papa'))
  const events = [{ title: 'Judo de Léa', kind: 'activite', starts_at: '2026-11-04T16:30:00Z' }, { title: 'Judo Léa', kind: 'activite', starts_at: '2026-12-02T16:30:00Z' }]
  assert.equal(dernierPareil('Judo Léa', events), events[1])
  assert.equal(dernierPareil('Rdv', events), null)
})

test('une tâche retrouve l’événement dont elle parle', () => {
  const events = [{ id: '1', title: 'Mamie Jo', kind: 'anniversaire' }, { id: '2', title: 'Dîner tous ensemble', kind: 'repas' }, { id: '3', title: 'Mariage', kind: 'evenement' }]
  assert.equal(evenementDont('Acheter un cadeau pour Mamie Jo', events)?.id, '1')
  assert.equal(evenementDont('Appeler Mamie Jo', events), null)
  assert.equal(evenementDont('Choisir une robe pour le mariage', events)?.id, '3')
  assert.equal(evenementDont('Préparer le dîner', events), null)
})

test('des idées à préparer, sans celles déjà notées', () => {
  assert.deepEqual(ideesPreparatifs('Piscine Léa', 'activite'), ['Préparer le maillot et la serviette', 'Prendre le bonnet'])
  assert.ok(!ideesPreparatifs('Anniversaire de Léa', 'evenement', ['Acheter le cadeau']).includes('Acheter le cadeau'))
  assert.deepEqual(ideesPreparatifs('', 'evenement'), [])
})

test('chaque rendez-vous a ses idées à lui (Elisa, 21 déc. : « pas d’ordonnance chez un dentiste ; un médecin, oui »)', () => {
  const idees = (t, k = 'evenement') => ideesPreparatifs(t, k)
  const ordonnance = (t) => idees(t).some((x) => /ordonnance/.test(x))
  for (const t of ['Dentiste de Léa', 'Rendez-vous dentiste', 'Détartrage', 'Orthodontiste Noé', 'Ostéo', 'Vétérinaire Moka', 'Resto samedi']) assert.equal(ordonnance(t), false, t)
  for (const t of ['Médecin', 'Docteur Martin', 'Kiné Papa', 'Radio du genou', 'Prise de sang', 'Opticien']) assert.equal(ordonnance(t), true, t)
  assert.ok(idees('Dentiste de Léa').includes('Prendre la carte Vitale'))
  // une seule règle à la fois : au resto, personne ne fait les courses ; invités, on apporte le dessert
  assert.deepEqual(idees('Resto samedi'), ['Réserver une table'])
  assert.ok(idees('Dîner chez Papa').includes('Apporter le dessert'))
  assert.ok(!idees('Dîner chez Papa').includes('Faire les courses'))
  // un marché ou un spectacle de Noël n'est pas le réveillon
  assert.deepEqual(idees('Marché de Noël de la Villette'), [])
  // des vacances : les valises d'abord, puis ce qui va avec
  assert.equal(idees('Vacances à la mer', 'vacances')[0], 'Faire les valises')
  assert.ok(idees('Vacances à la mer', 'vacances').length > 1)
  for (const t of ['Dentiste de Léa', 'Médecin', 'Vacances au ski', 'Anniversaire de Léa']) assert.ok(idees(t).length <= 4, t)
})
