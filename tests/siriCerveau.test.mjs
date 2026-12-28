import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { loadTs } from './loadTs.mjs'
import { fabriquer, FICHIER } from '../scripts/siri_cerveau.mjs'
const { lireSiri, devinerGenre, EMOJI_GENRE } = await loadTs('src/lib/siriCerveau.ts', { sansReact: true })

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
  assert.deepEqual(r.lignes, [{ genre: 'evenement', titre: 'Dentiste de Léa', kind: 'rdv', starts_at: local('2026-12-29T16:00:00'), all_day: false, ends_on: null, repete: null, lieu: null, description: null, members: ['l'], fuseau: Intl.DateTimeFormat().resolvedOptions().timeZone }])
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
  assert.deepEqual(lire('tache', 'Léa doit vider le lave-vaisselle demain').lignes[0], { genre: 'tache', titre: 'Vider le lave-vaisselle', echeance: '2026-12-24', heure: null, repete: null, categorie: 'menage', qui: ['l'] })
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

// Elisa, 26 déc. : « il pouvait relier les pâtes carbonara à une recette qui existait déjà », et « j'avais dit demain soir, il m'a mis le soir »
test('un plat dit à voix haute trouve sa recette, et le jour qui manque se demande', () => {
  for (const x of ['plat de pâtes carbonara', 'un plat de pâtes carbonara', 'des pâtes à la carbonara', 'un bon plat de pâtes à la carbonara', 'des tagliatelles carbonara', 'une assiette de carbonara']) {
    const l = lire('repas', `${x} demain soir`)
    assert.deepEqual([l.lignes[0]?.titre, l.lignes[0]?.recette, l.lignes[0]?.jour, l.lignes[0]?.repas], ['Carbonara', 'Q02', '2026-12-24', 'soir'], x)
    assert.equal(lire('auto', `${x} demain soir`).lignes[0]?.genre, 'repas', x)
    const q = lire('repas', x)
    assert.deepEqual([q.manque, q.question, q.lignes.length], ['quand', 'C’est pour quand ?', 0], x)
    assert.equal(lireSiri({ genre: 'repas', texte: x, quand: 'demain soir', le }, ctx).lignes[0]?.jour, '2026-12-24', x)
  }
  assert.equal(lire('repas', 'un plat de saumon demain').lignes[0].titre, 'Saumon')
  assert.equal(lire('repas', 'un plat de résistance demain').lignes[0].titre, 'Plat de résistance')
  assert.equal(lire('repas', 'des lasagnes ce soir').lignes[0].jour, '2026-12-23')
  assert.equal(lire('repas', 'des lasagnes au dîner').lignes[0].jour, '2026-12-23')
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

// Elisa, 23 déc., à son iPhone : la phrase entière était devenue le titre
test('on parle à Siri comme à quelqu’un : la demande s’en va, la chose reste', () => {
  const r = lire('auto', 'Est-ce que tu peux m’ajouter un rendez-vous chez le médecin demain à 14 h')
  assert.deepEqual([r.titre, r.emoji, sans(r.detail), r.court], ['Médecin', '🩺', 'Demain à 14 h', 'C’est noté dans l’agenda.'])
  assert.deepEqual([r.lignes[0].kind, r.lignes[0].starts_at], ['rdv', local('2026-12-24T14:00:00')])
  const choses = [
    ['evenement', 'un rendez-vous chez le médecin demain à 14 h', ['', ' dans l’agenda', ' à mon agenda', ' dans notre calendrier']], ['evenement', 'l’anniversaire de Mamie le 3 mars', ['', ' dans l’agenda de la famille']],
    ['evenement', 'dentiste de Léa mardi à 15 heures', ['', ' sur le calendrier familial']], ['course', 'une mangue', ['', ' dans les courses', ' à ma liste de courses', ' sur la liste', ' aux courses']], ['course', 'du lait et des œufs', ['', ' à la liste des courses']],
    ['envie', 'un casque', [' à ma wishlist', ' dans ma liste de cadeaux']], ['repas', 'des lasagnes samedi soir', ['', ' au menu', ' dans le menu de la semaine']], ['tache', 'une tâche pour sortir les poubelles demain', ['', ' dans les tâches']], ['lieu', 'le resto Chez Marcel', [' à mes restos', '']],
  ]
  const debuts = ['ajoute ', 'Ajoute-moi ', 'note ', 'mets ', 'Est-ce que tu peux m’ajouter ', 'est-ce que tu peux ajouter ', "est ce que tu peux me noter ", 'Tu peux m’ajouter ', 'tu peux mettre ', 'Peux-tu me rajouter ', 'pourrais-tu ajouter ', 'tu pourrais m’enregistrer ', 'j’aimerais que tu m’ajoutes ', 'je voudrais ajouter ', 'je veux ajouter ', 'est-ce que c’est possible d’ajouter ', 'est-ce que je peux ajouter ', 'Dis Siri, ajoute ', 'Salut, tu peux nous ajouter ', 'euh ajoute ', 's’il te plaît ajoute ', 'Alors est-ce que tu pourrais m’ajouter aussi ']
  const fins = ['', ' s’il te plaît', ' dans Nidoo', ' ?', ' merci', ' dans l’appli Nidoo stp']
  let n = 0
  for (const [genre, x, ou] of choses) {
    const seul = lire(genre, x)
    assert.equal(seul.manque, null, x)
    for (const d of debuts) for (const o of ou) for (const f of fins) {
      const dit = d + x + o + f
      assert.deepEqual(lire('auto', dit).lignes, seul.lignes, dit)
      if (!o) assert.deepEqual(lire(genre, dit).lignes, seul.lignes, `${genre} : ${dit}`)
      n++
    }
  }
  assert.ok(n > 2500, String(n))
})

// Elisa, 26 déc. : « rappelle-moi le dentiste demain à 14 h dans Nidoo ». Siri donne « Dentiste » et le moment à part.
test('le moment que Siri a compris décide où ça va', () => {
  const avec = (texte, quand) => lireSiri({ genre: 'auto', texte, quand, heure: 'toute la journée', le: '2026-12-26T09:00:00' }, { moi: 'e', membres: [{ id: 'e', nom: 'Elisa' }] }).lignes[0]
  for (const [x, quand, genre, titre] of [['Dentiste', 'le 27 décembre 2026 à 14 h', 'evenement', 'Dentiste'], ['J’ai dentiste', 'le 27 décembre 2026 à 14 h 30', 'evenement', 'Dentiste'], ['Dentiste', 'le 27 décembre 2026', 'evenement', 'Dentiste'], ['Lasagnes', 'le 26 décembre 2026', 'repas', 'Lasagnes bolognaise'], ['Sortir les poubelles', 'le 27 décembre 2026', 'tache', 'Sortir les poubelles']])
    assert.deepEqual([avec(x, quand)?.genre, avec(x, quand)?.titre], [genre, titre], `${x} ${quand}`)
  assert.equal(new Date(avec('Dentiste', 'le 27 décembre 2026 à 14 h 30').starts_at).getMinutes(), 30)
  // sans moment : ce qui s'achète reste une course
  for (const x of ['brosse à dents', 'dentifrice', 'lunettes de soleil', 'lasagnes', 'poubelles']) assert.notEqual(avec(x)?.genre, 'evenement', x)
  assert.equal(lireSiri({ genre: 'auto', texte: 'le coiffeur' }, { moi: 'e', membres: [] }).manque, 'quand')
  // « note pour la famille : je rentre tard » : Siri donne « famille je rentre tard »
  for (const [x, titre] of [['famille je rentre tard', 'Je rentre tard'], ['pour la famille : joyeux Noël', 'Joyeux Noël'], ['Dire à la famille que je rentre tard', 'Je rentre tard']]) assert.deepEqual([avec(x).genre, avec(x).titre], ['mot', titre], x)
  assert.notEqual(avec('famille Martin', 'le 27 décembre 2026 à 20 h').genre, 'mot')
})

test('ce qui ressemble à une demande et n’en est pas une', () => {
  for (const [x, genre, titre] of [['mettre la table', 'tache', 'Mettre la table'], ['noter les devoirs de Léa', 'tache', 'Noter les devoirs de Léa'], ['inscrire Tom au judo', 'tache', 'Inscrire Tom au judo'], ['réserver un restaurant samedi', 'tache', 'Réserver un restaurant'], ['garder les enfants samedi', 'tache', 'Garder les enfants'], ['rappeler Papi', 'tache', 'Rappeler Papi'], ['tu peux me rappeler de sortir le chien', 'tache', 'Sortir le chien'], ['dîner au restaurant samedi à 20 h', 'evenement', 'Dîner au restaurant'], ['je voudrais un calendrier de l’avent', 'envie', 'Calendrier de l’avent'], ['j’ai dentiste demain à 9 h', 'evenement', 'Dentiste'], ['Léa a danse mardi à 17 h', 'evenement', 'Danse de Léa'], ['on n’a plus de lait', 'course', 'Lait'], ['tu peux m’acheter du lait', 'course', 'Lait'], ['prendre rendez-vous chez le dentiste', 'tache', 'Prendre rendez-vous chez le dentiste'], ['est-ce que tu peux me prendre un rendez-vous chez le dentiste demain à 14 h', 'evenement', 'Dentiste'], ['ajoute moi rendez vous médecin demain 14h', 'evenement', 'Médecin'], ['que j’ai rendez-vous à la CPAM demain à 14 h', 'evenement', 'RDV CPAM'], ['un rendez-vous à la CPAM lundi à 9 h 30', 'evenement', 'RDV CPAM']])
    assert.deepEqual([lire('auto', x).lignes[0]?.genre, lire('auto', x).lignes[0]?.titre], [genre, titre], x)
  assert.deepEqual(lire('auto', 'il n’y a plus de pain ni de beurre').lignes.map((l) => l.titre), ['Pain', 'Beurre'])
  // un mot à la famille garde les siens
  assert.equal(lire('mot', 'Est-ce que tu peux passer au pain').lignes[0].titre, 'Est-ce que tu peux passer au pain')
  assert.equal(lire('auto', 'est-ce que tu peux dire à la famille que je rentre tard').lignes[0].titre, 'Je rentre tard')
  assert.equal(lire('course', 'ajoute un rendez-vous chez le médecin demain à 14 h').lignes[0].genre, 'evenement')
  assert.deepEqual([lire('auto', 'Est-ce que tu peux m’ajouter un rendez-vous').question, lire('auto', 'ajoute').question], ['Quel rendez-vous ?', 'Je t’écoute.'])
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

test('les rendez-vous ont un titre court, sans modifier la date, le lieu ou les participants', () => {
  const maison = { ...ctx, endroits: [{ id: 'm', nom: 'Chez Mamie' }] }
  const r = lireSiri({ genre: 'evenement', texte: 'Rendez-vous chez Mamie mardi à 16h', le }, maison).lignes[0]
  assert.equal(r.titre, 'RDV Mamie')
  assert.equal(r.lieu, 'Chez Mamie')
  assert.deepEqual(r.members, [])
  assert.equal(r.starts_at, local('2026-12-29T16:00:00'))
  const med = lire('evenement', 'Rendez-vous chez le médecin pour Léa mardi à 16h').lignes[0]
  assert.equal(med.titre, 'Médecin Léa')
  assert.deepEqual(med.members, ['l'])
  assert.equal(lire('auto', 'Prendre rendez-vous chez le dentiste').lignes[0].genre, 'tache')
})
