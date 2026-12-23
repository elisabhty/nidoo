import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { loadTs } from './loadTs.mjs'
import { fabriquer, FICHIER } from '../scripts/siri_cerveau.mjs'
const { lireSiri, devinerGenre, EMOJI_GENRE } = await loadTs('src/lib/siriCerveau.ts')

const le = '2026-12-23T15:30:00' // un mercredi
const local = (x) => new Date(x).toISOString()
const ev = (title, starts_at, o = {}) => ({ id: title, title, kind: 'activite', starts_at: local(starts_at), all_day: false, lieu: null, members: [], repete: null, ...o })
const ctx = {
  moi: 'e', membres: [{ id: 'e', nom: 'Elisa', compte: true }, { id: 'l', nom: 'Léa', compte: true }, { id: 't', nom: 'Tom', compte: false }], endroits: [], enfants: ['Tom'],
  evenements: [ev('Judo de Tom', '2026-12-16T14:00:00', { lieu: 'Gymnase', members: ['t'] }), ev('Kiné', '2026-12-29T15:00:00', { kind: 'rdv' })],
}
const lire = (genre, texte, quand, heure) => lireSiri({ genre, texte, quand, heure, le }, ctx)
const sans = (t) => t.replaceAll('\u00a0', ' ')

test('un rendez-vous dit d’une traite', () => {
  const r = lire('evenement', 'Dentiste de Léa mardi à 16 heures')
  assert.equal(r.manque, null)
  assert.deepEqual(r.lignes, [{ genre: 'evenement', titre: 'Dentiste de Léa', kind: 'rdv', starts_at: local('2026-12-29T16:00:00'), all_day: false, ends_on: null, repete: null, lieu: null, description: null, members: ['l'] }])
  assert.equal(sans(r.dit), 'C’est noté : dentiste de Léa, mardi 29 décembre à 16 h.')
})

test('ce qui manque se demande, une chose à la fois', () => {
  assert.equal(lire('evenement', 'rendez-vous').manque, 'quoi')
  assert.deepEqual([lire('evenement', 'Coiffeur').manque, lire('evenement', 'Coiffeur').question], ['quand', 'C’est quand ?'])
  assert.equal(lire('evenement', 'Coiffeur', 'samedi').manque, 'heure')
  assert.equal(lire('evenement', 'Coiffeur', 'samedi', 'dix heures et demie').lignes[0].starts_at, local('2026-12-26T10:30:00'))
  assert.equal(lire('evenement', 'Coiffeur', 'samedi', 'midi').lignes[0].starts_at, local('2026-12-26T12:00:00'))
  assert.equal(lire('evenement', 'Coiffeur', 'samedi', 'je ne sais pas').lignes[0].all_day, true)
  assert.match(lire('evenement', 'Coiffeur', 'n’importe quoi').question, /pas compris le jour/)
  assert.match(lire('evenement', 'Coiffeur', 'samedi', 'bleu').question, /pas compris l’heure/)
})

test('un anniversaire garde son prénom et revient chaque année ; des vacances durent', () => {
  const a = lire('evenement', 'l’anniversaire de Mamie le 3 mars').lignes[0]
  assert.deepEqual([a.titre, a.kind, a.repete, a.all_day, a.starts_at], ['Mamie', 'anniversaire', 'annee', true, local('2027-03-03T09:00:00')])
  assert.equal(lire('evenement', 'anniversaire de mariage le 4 juillet').lignes[0].kind, 'evenement')
  const v = lire('evenement', 'vacances à la mer du 12 au 19 juillet')
  assert.deepEqual([v.lignes[0].kind, v.lignes[0].ends_on, v.dit], ['vacances', '2027-07-19', 'C’est noté : vacances à la mer, du 12 au 19 juillet.'])
  assert.equal(lire('evenement', 'danse de Léa tous les mardis à 17 h 30').lignes[0].repete, 'semaine')
})

test('comme la dernière fois, déjà noté, en même temps', () => {
  const j = lire('evenement', 'Judo de Tom mercredi 30').lignes[0]
  assert.deepEqual([j.starts_at, j.lieu, j.members], [local('2026-12-30T14:00:00'), 'Gymnase', ['t']])
  const d = lire('evenement', 'Kiné mardi à 15 h')
  assert.deepEqual(d.lignes, [])
  assert.match(d.dit, /déjà dans l’agenda/)
  assert.match(lire('evenement', 'Coiffeur mardi à 15 h 15').dit, /il y a aussi « Kiné »/)
})

test('une tâche trouve son jour, sa personne et son rythme', () => {
  assert.deepEqual(lire('tache', 'Léa doit vider le lave-vaisselle demain').lignes[0], { genre: 'tache', titre: 'Vider le lave-vaisselle', echeance: '2026-12-24', repete: null, categorie: 'menage', qui: ['l'] })
  assert.equal(lire('tache', 'sortir les poubelles tous les lundis').lignes[0].repete, 'semaine')
  assert.equal(lire('tache', 'rappelle-moi d’acheter un cadeau pour Mamie').lignes[0].titre, 'Acheter un cadeau pour Mamie')
})

test('la wishlist : l’article, la liste, le prix, et celle d’un enfant', () => {
  assert.deepEqual(lire('envie', 'une robe rouge à 45 euros').lignes[0], { genre: 'envie', titre: 'Robe rouge', occasion: 'noel', prix: '45,00\u00a0€', pour: 'e' })
  assert.equal(lire('envie', 'je voudrais des boucles d’oreilles pour mon anniversaire').lignes[0].occasion, 'anniversaire')
  assert.deepEqual([lire('envie', 'un vélo pour Tom').lignes[0].pour, lire('envie', 'un vélo pour Tom').lignes[0].titre], ['t', 'Vélo'])
  // Léa a son téléphone : elle tient sa liste
  assert.equal(lire('envie', 'un vélo pour Léa').lignes[0].pour, 'e')
})

test('un resto ou une sortie, avec sa ville', () => {
  for (const [x, titre, sorte, adresse] of [['Le Petit Marché à Lyon', 'Le Petit Marché', 'resto', 'Lyon'], ['le resto Chez Marcel', 'Chez Marcel', 'resto', ''], ['aller au zoo de Beauval', 'Zoo de Beauval', 'lieu', ''], ['le musée des Confluences', 'Musée des Confluences', 'lieu', '']])
    assert.deepEqual(lire('lieu', x).lignes[0], { genre: 'lieu', titre, sorte, adresse }, x)
})

test('un repas va au bon jour, avec la recette de l’appli si elle existe', () => {
  const l = lire('repas', 'des lasagnes demain soir')
  assert.deepEqual([l.lignes[0].jour, l.lignes[0].repas, !!l.lignes[0].recette, l.dit], ['2026-12-24', 'soir', true, 'C’est au menu : lasagnes bolognaise, demain soir.'])
  assert.deepEqual([lire('repas', 'une raclette samedi midi').lignes[0].jour, lire('repas', 'une raclette samedi midi').lignes[0].repas], ['2026-12-26', 'midi'])
  assert.equal(lire('repas', 'gratin de courge au dîner de demain').lignes[0].titre, 'Gratin de courge')
})

test('« note dans Nidoo » : la phrase dit où elle va, et dans le doute on demande', () => {
  for (const [genre, l] of Object.entries({
    evenement: ['Dentiste de Léa mardi à 15 h', 'l’anniversaire de Mamie le 3 mars', 'piscine samedi', 'réunion demain à 14 h', 'vacances en Corse du 3 au 10 août'],
    course: ['une mangue', 'du lait et du pain', 'papier toilette', 'poivre et sel', 'il faut acheter du lait', 'beurre'],
    tache: ['appeler Papi', 'sortir le chien', 'mettre la table', 'Léa doit réviser', 'acheter un cadeau pour Mamie', 'il faut réserver le train'],
    envie: ['j’aimerais une montre', 'je voudrais un casque'],
    lieu: ['un resto japonais à tester'],
    repas: ['des lasagnes ce soir', 'on mange des crêpes dimanche'],
    mot: ['dis à la famille que je suis arrivée', 'écris à la famille : bonne nuit'],
  })) for (const x of l) assert.equal(devinerGenre(x, ctx, new Date(le)), genre, x)
  assert.equal(lire('auto', 'un casque').manque, 'genre')
  assert.equal(lire('auto', 'il faut acheter du lait').lignes[0].titre, 'Lait')
  assert.equal(lire('auto', 'dis à la famille que je suis arrivée').lignes[0].titre, 'Je suis arrivée')
  assert.equal(Object.keys(EMOJI_GENRE).length, 7)
})

test('le cerveau de l’iPhone est à jour, et tourne sans page (node scripts/siri_cerveau.mjs sinon)', async () => {
  const garde = readFileSync(FICHIER, 'utf8')
  assert.ok(garde === (await fabriquer()), 'ios/App/Partage/cerveau.js n’est plus à jour : node scripts/siri_cerveau.mjs')
  // un iPhone d'avant iOS 16.4 ne connaît pas « (?<= » : tout s'arrêterait
  assert.ok(!/\(\?<[=!]/.test(garde))
  const c = vm.createContext({})
  vm.runInContext(garde, c)
  assert.equal(JSON.parse(c.lire(JSON.stringify({ genre: 'evenement', texte: 'Dentiste mardi à 16 h', le }), JSON.stringify(ctx))).lignes[0].titre, 'Dentiste')
})
