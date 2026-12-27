// Ce que les gens disent vraiment à Siri (Elisa, 26 déc. : « regarde les points de friction », puis « prends en compte et améliore
// notre système ») : poser une question, changer d'avis, demander un rappel à une heure, tout dire d'un coup. Avant, « C'est quand
// le dentiste ? » et « Supprime le dentiste » partaient dans les courses.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { lireSiri } = await loadTs('src/lib/siriCerveau.ts', { sansReact: true })
const { intentionDe } = await loadTs('src/lib/siriDemande.ts', { sansReact: true })
const R = await loadTs('src/lib/rappelsRegles.ts')

const le = '2026-12-26T22:00:00' // un samedi soir
const iso = (x) => new Date(x).toISOString()
const ev = (id, title, starts_at, o = {}) => ({ id, title, kind: 'rdv', starts_at: iso(starts_at), all_day: false, lieu: null, members: [], repete: null, fuseau: null, par: 'e', modifiable: true, ...o })
const ctx = {
  moi: 'e', personnes: 4, endroits: [], enfants: ['Tom'],
  membres: [{ id: 'e', nom: 'Elisa', compte: true }, { id: 'p', nom: 'Papa', compte: true }, { id: 'l', nom: 'Léa', compte: true }, { id: 't', nom: 'Tom', compte: false }],
  evenements: [ev('1', 'Dentiste de Léa', '2026-12-29T14:00:00', { lieu: '12 rue de Paris', members: ['l'] }), ev('2', 'Judo de Tom', '2026-12-16T14:00:00', { repete: 'semaine', kind: 'activite', members: ['t'] }), ev('3', 'Mamie', '2020-03-03T09:00:00', { kind: 'anniversaire', all_day: true, repete: 'annee' }),
    ev('4', 'Déjeuner chez Papi', '2026-12-27T12:30:00', { kind: 'repas' }), ev('5', 'Réunion parents', '2027-01-07T18:30:00', { par: 'p', modifiable: false }), ev('6', 'Coiffeur', '2026-12-30T10:00:00'), ev('7', 'Coiffeur', '2027-01-14T16:00:00'), ev('8', 'Vacances à la mer', '2027-02-13T09:00:00', { all_day: true, ends_on: '2027-02-20', kind: 'vacances' })],
  taches: [{ id: 't1', titre: 'Sortir les poubelles', echeance: '2026-12-27', heure: '18:00', qui: [] }, { id: 't2', titre: 'Appeler la mutuelle', echeance: null, heure: null, qui: [] }, { id: 't3', titre: 'Récupérer Tom à l’école', echeance: '2026-12-29', heure: '16:30', qui: ['p'] }, { id: 't4', titre: 'Payer la cantine', echeance: '2026-12-24', heure: null, qui: ['e'] }],
  courses: [{ id: 'c1', titre: 'Lait · 2' }, { id: 'c2', titre: 'Œufs · 12' }, { id: 'c3', titre: 'Pommes de terre' }, { id: 'c4', titre: 'Lait de coco' }],
  menus: [{ id: 'm1', jour: '2026-12-26', repas: 'soir', nom: 'Carbonara' }, { id: 'm3', jour: '2026-12-27', repas: 'midi', nom: 'Quiche lorraine' }, { id: 'm2', jour: '2026-12-27', repas: 'soir', nom: 'Lasagnes bolognaise' }, { id: 'm5', jour: '2026-12-27', repas: 'soir', nom: 'Purée', bebe: true }],
  derniers: [{ sorte: 'evenement', id: '6', titre: 'Coiffeur', le: iso('2026-12-26T21:58:00') }, { sorte: 'course', id: 'c3', titre: 'Pommes de terre', le: iso('2026-12-26T21:50:00') }],
}
const sans = (t) => (t ?? '').replaceAll('\u00a0', ' ')
const parler = (texte, o = {}, c = ctx) => lireSiri({ genre: 'auto', texte, le, peut: true, frais: 'oui', sonne: true, ...o }, c)
const dit = (texte, o) => { const r = parler(texte, o); return sans(r.manque ? `? ${r.question}` : r.dit) }
const change = (texte, o) => { const r = parler(texte, o); return [sans(r.confirmer), (r.changements ?? []).map((c) => [c.action, c.id, c.starts_at ? new Date(c.starts_at).toLocaleString('sv').slice(0, 16) : c.echeance, c.heure].filter(Boolean).join(' ')).join(' + ')] }
const tous = (l, f) => { for (const [x, v] of l) assert.deepEqual(f(x), v, x) }

test('Siri répond : l’agenda, le jour dit, et ce qui est à faire', () => tous([
  ['Qu’est-ce que j’ai demain', 'Demain : déjeuner chez Papi à 12 h 30. À faire : sortir les poubelles à 18 h.'],
  ['Qu’est-ce qu’on a demain dans Nidoo', 'Demain : déjeuner chez Papi à 12 h 30. À faire : sortir les poubelles à 18 h.'],
  ['Est-ce que tu peux me dire ce qu’on a demain', 'Demain : déjeuner chez Papi à 12 h 30. À faire : sortir les poubelles à 18 h.'],
  ['Mon programme de demain', 'Demain : déjeuner chez Papi à 12 h 30. À faire : sortir les poubelles à 18 h.'],
  ['Qu’est-ce que Léa a mardi', 'Mardi 29 décembre pour Léa : dentiste de Léa à 14 h.'],
  ['Est-ce que je suis libre jeudi', 'Oui : rien de prévu jeudi 31 décembre.'],
  ['Montre-moi l’agenda', 'Rien de prévu aujourd’hui. Ensuite, demain : déjeuner chez Papi à 12 h 30.'],
  ['C’est quoi mon prochain rendez-vous', 'Le prochain, c’est déjeuner chez Papi, demain à 12 h 30.'],
], dit))

test('Siri répond : c’est quand, à quelle heure, où, qui', () => tous([
  ['C’est quand le dentiste', 'Dentiste de Léa, c’est mardi 29 décembre à 14 h.'],
  ['À quelle heure est le judo de Tom', 'Judo de Tom, c’est mercredi 30 décembre à 14 h.'],
  ['C’est quand l’anniversaire de Mamie', 'L’anniversaire de Mamie, c’est mercredi 3 mars, dans 67 jours.'],
  ['Dans combien de jours sont les vacances', 'Vacances à la mer, c’est samedi 13 février, dans 49 jours.'],
  ['Dis-moi quand est le coiffeur', 'Coiffeur, c’est mercredi 30 décembre à 10 h. Il y en a un autre jeudi 14 janvier.'],
  ['Où est le dentiste', 'Dentiste de Léa, c’est à cette adresse : 12 rue de Paris.'],
  ['Qui va chercher Tom mardi', 'Récupérer Tom à l’école mardi 29 décembre : c’est Papa.'],
  ['C’est quand la réunion des voisins', 'Je ne trouve pas « réunion des voisins » dans l’agenda.'],
], dit))

test('Siri répond : le menu, les courses, les tâches', () => tous([
  ['Qu’est-ce qu’on mange ce soir', 'Ce soir : carbonara.'],
  ['On mange quoi demain', 'Demain : quiche lorraine à midi et lasagnes bolognaise le soir.'],
  ['Qu’est-ce qu’on mange lundi soir', 'Rien au menu après-demain soir.'],
  ['Qu’est-ce qu’il y a sur la liste de courses', 'Il reste 4 articles à acheter : 2 lait, 12 œufs, pommes de terre et lait de coco.'],
  ['Est-ce qu’il y a du lait sur la liste', 'Oui, « Lait » est sur la liste.'],
  ['Est-ce qu’il faut du beurre', 'Non, « beurre » n’est pas sur la liste.'],
  ['Qu’est-ce que je dois faire aujourd’hui', 'En retard : payer la cantine.'],
  ['Quelles sont mes tâches', 'À faire : sortir les poubelles demain à 18 h et appeler la mutuelle. En retard : payer la cantine.'],
  ['Quel temps fait-il', 'Je ne sais pas encore répondre à ça. Demande-moi ce qui est prévu, le menu, les courses ou les tâches.'],
], dit))

test('Siri supprime, seulement après un oui, et seulement ce qui est à moi', () => {
  tous([
    ['Supprime le dentiste', ['Supprimer « Dentiste de Léa », mardi 29 décembre à 14 h ?', 'supprimer 1']],
    ['Annule le dentiste de mardi', ['Supprimer « Dentiste de Léa », mardi 29 décembre à 14 h ?', 'supprimer 1']],
    ['Est-ce que tu peux annuler le coiffeur du 14 janvier', ['Supprimer « Coiffeur », jeudi 14 janvier à 16 h ?', 'supprimer 7']],
    ['Supprime le judo de Tom', ['Supprimer « Judo de Tom », toutes ses dates ?', 'supprimer 2']],
    ['Enlève le lait de la liste de courses', ['Enlever « Lait » des courses ?', 'supprimer c1']],
    ['Enlève les œufs des courses', ['Enlever « Œufs » des courses ?', 'supprimer c2']],
    ['Supprime les poubelles des tâches', ['Supprimer la tâche « Sortir les poubelles » ?', 'supprimer t1']],
    ['Enlève les lasagnes du menu', ['Enlever « Lasagnes bolognaise » du menu, demain ?', 'supprimer m2']],
    ['Supprime les poubelles', ['Supprimer la tâche « Sortir les poubelles » ?', 'supprimer t1']],
    ['Annule', ['Enlever « Coiffeur », ajouté à l’instant ?', 'supprimer 6']],
    ['Non enlève ce que je viens d’ajouter', ['Enlever « Coiffeur », ajouté à l’instant ?', 'supprimer 6']],
  ], change)
  // rien ne se supprime jamais sans confirmation
  for (const x of ['Supprime le dentiste', 'Enlève le lait', 'Retire les œufs', 'Efface les poubelles', 'Annule']) { const r = parler(x); assert.ok(r.changements.length && r.confirmer, x) }
  assert.equal(dit('Supprime la réunion parents'), '« Réunion parents » a été noté par Papa : demande-lui de le changer.')
  assert.equal(dit('Supprime le concert'), 'Je ne trouve pas « concert » dans Nidoo.')
  assert.equal(dit('Vide la liste de courses'), 'Pour vider une liste, ouvre Nidoo : ici, je supprime une chose à la fois.')
  assert.equal(dit('Annule le coiffeur'), '? Il y en a plusieurs : mercredi 30 décembre à 10 h et jeudi 14 janvier à 16 h. C’est lequel ?')
  for (const [quand, id] of [['mercredi', '6'], ['le 14 janvier', '7'], ['le premier', '6'], ['le dernier', '7'], ['celui de janvier', '7'], ['celui de 10 h', '6']]) assert.equal(parler('Annule le coiffeur', { quand }).changements[0].id, id, quand)
})

test('Siri déplace : le jour, l’heure, un peu plus tard, et « en fait mardi »', () => {
  tous([
    ['Déplace le dentiste à jeudi', ['', 'deplacer 1 2026-12-31 14:00']],
    ['Mets le dentiste à jeudi', ['', 'deplacer 1 2026-12-31 14:00']],
    ['Déplace le dentiste de mardi à jeudi 15 h', ['', 'deplacer 1 2026-12-31 15:00']],
    ['Change l’heure du dentiste à 16 h', ['', 'deplacer 1 2026-12-29 16:00']],
    ['Décale le dentiste d’une heure', ['', 'deplacer 1 2026-12-29 15:00']],
    ['Avance le dentiste d’une demi-heure', ['', 'deplacer 1 2026-12-29 13:30']],
    ['Reporte le dentiste à la semaine prochaine', ['', 'deplacer 1 2027-01-05 14:00']],
    ['Repousse le dentiste de deux jours', ['', 'deplacer 1 2026-12-31 14:00']],
    ['Reporte les poubelles à lundi', ['', 'deplacer t1 2026-12-28 18:00']],
    ['En fait mardi', ['', 'deplacer 6 2026-12-29 10:00']],
    ['Non, plutôt à 15 h', ['', 'deplacer 6 2026-12-30 15:00']],
  ], change)
  assert.equal(parler('Décale les vacances d’une semaine').changements[0].ends_on, '2027-02-27')
  assert.match(dit('Déplace le judo à jeudi'), /revient régulièrement : change-le dans Nidoo/)
  assert.match(dit('Déplace la réunion parents à jeudi'), /noté par Papa/)
  assert.equal(dit('En fait mardi', {}).startsWith('C’est déplacé : coiffeur'), true)
  assert.equal(sans(parler('En fait mardi', {}, { ...ctx, derniers: [] }).dit), 'Il n’y a rien à corriger : je n’ai rien ajouté ces dernières minutes.')
})

test('Siri coche ce qui est fait', () => {
  tous([
    ['J’ai acheté le lait et les œufs', ['', 'cocher c1 + cocher c2']], ['Coche le lait', ['', 'cocher c1']], ['J’ai sorti les poubelles', ['', 'cocher t1']], ['Les poubelles sont sorties', ['', 'cocher t1']],
    ['C’est fait pour les poubelles', ['', 'cocher t1']], ['J’ai payé la cantine', ['', 'cocher t4']], ['Marque appeler la mutuelle comme fait', ['', 'cocher t2']],
  ], change)
  assert.equal(dit('J’ai pris le pain'), '« pain » n’est pas sur la liste de courses.')
})

test('ce qui ressemble à une correction reste une chose à noter', () => {
  for (const [x, v] of [['J’ai dentiste mardi à 15 h', 'evenement Dentiste'], ['J’ai pris rendez-vous chez le kiné mardi à 15 h', 'evenement Rendez-vous chez le kiné'], ['Annuler l’abonnement Netflix', 'tache Annuler l’abonnement Netflix'], ['Retirer un colis à la poste demain', 'tache Retirer un colis à la poste'],
    ['Penser à annuler le dentiste', 'tache Annuler le dentiste'], ['Rappelle-moi de déplacer le rendez-vous de Tom', 'tache Déplacer le rendez-vous de Tom'], ['Marquer les vêtements de Tom', 'tache Marquer les vêtements de Tom'], ['Terminer l’exposé lundi', 'tache Terminer l’exposé'],
    ['Changer les draps', 'tache Changer les draps'], ['On a invité Mamie samedi à midi', 'evenement Invité Mamie'], ['Quiche lorraine demain soir', 'repas Quiche lorraine'], ['Ajoute du lait', 'course Lait']]) {
    const r = parler(x)
    assert.equal(r.manque ? r.question : `${r.lignes[0]?.genre} ${r.lignes[0]?.titre}`, v, x)
  }
  // un mot à la famille garde ses mots
  assert.equal(parler('Dis à la famille qu’est-ce qu’on mange ce soir').lignes[0].genre, 'mot')
  assert.equal(intentionDe('Lasagnes samedi soir'), null)
})

test('l’iPhone relit d’abord la maison ; sans réseau il répond de mémoire et ne change rien ; une appli d’avant ne note plus de bêtises', () => {
  for (const x of ['C’est quand le dentiste', 'Supprime le dentiste', 'J’ai acheté le lait']) {
    const r = parler(x, { frais: undefined })
    assert.deepEqual([r.besoin, r.manque, r.lignes.length], [true, null, 0], x)
    const avant = parler(x, { frais: undefined, peut: undefined })
    assert.deepEqual([avant.manque, avant.lignes.length], ['quoi', 0], x)
  }
  assert.match(dit('C’est quand le dentiste', { frais: 'non' }), /14 h\. Je n’ai pas de réseau : c’est ce que je savais/)
  assert.equal(sans(parler('Qu’est-ce qu’on mange ce soir', { frais: 'non' }, { ...ctx, menus: undefined }).dit), 'Je n’arrive pas à lire le menu sans réseau.')
  for (const x of ['Supprime le dentiste', 'J’ai acheté le lait', 'Déplace le dentiste à jeudi']) { const r = parler(x, { frais: 'non' }); assert.ok(!r.changements && !r.lignes.length && /rien n’a changé/.test(r.dit), x) }
})

test('« rappelle-moi à 18 h » sonne à 18 h', () => {
  const lu = (x, o) => { const r = parler(x, o), l = r.lignes[0]; return [l.titre, l.echeance, l.heure, r.rappels ? new Date(r.rappels[0].a).toLocaleString('sv').slice(0, 16) : null] }
  tous([
    ['Rappelle-moi à 18 h de sortir les poubelles', ['Sortir les poubelles', '2026-12-27', '18:00', '2026-12-27 18:00']],
    ['Rappelle-moi dans 20 minutes d’éteindre le four', ['Éteindre le four', '2026-12-26', '22:20', '2026-12-26 22:20']],
    ['Rappelle-moi dans deux heures de sortir le linge', ['Sortir le linge', '2026-12-27', '00:00', '2026-12-27 00:00']],
    ['Rappelle-moi dans une demi-heure de sortir le gâteau', ['Sortir le gâteau', '2026-12-26', '22:30', '2026-12-26 22:30']],
    ['Rappelle-moi de donner le médicament à Tom à 20 h', ['Donner le médicament à Tom', '2026-12-27', '20:00', '2026-12-27 20:00']],
    ['Rappelle-moi demain soir de sortir les poubelles', ['Sortir les poubelles', '2026-12-27', '19:00', '2026-12-27 19:00']],
    ['Appeler la banque mercredi à 8 h', ['Appeler la banque', '2026-12-30', '08:00', '2026-12-30 08:00']],
    ['Papa doit récupérer Tom à 16 h 30', ['Récupérer Tom', '2026-12-27', '16:30', null]],
    ['Appeler le médecin avant 18 h', ['Appeler le médecin avant 18 h', null, null, null]],
    ['Sortir les poubelles demain', ['Sortir les poubelles', '2026-12-27', null, null]],
  ], lu)
  assert.equal(dit('Rappelle-moi à 18 h de sortir les poubelles'), 'C’est noté : sortir les poubelles, demain à 18 h. Je te préviens à ce moment-là.')
  // l'iPhone ne sonnera pas : Siri le dit au lieu de promettre
  assert.match(dit('Rappelle-moi à 18 h de sortir les poubelles', { sonne: false }), /notifications de Nidoo sont coupées/)
  assert.match(sans(parler('Rappelle-moi à 18 h de sortir les poubelles', {}, { ...ctx, rappels: false }).dit), /rappels de tâches sont coupés dans Nidoo/)
  // déplacée, elle sonne à sa nouvelle heure ; celle de quelqu'un d'autre ne sonne pas ici
  assert.equal(new Date(parler('Reporte les poubelles à lundi').changements[0].rappel).toLocaleString('sv').slice(0, 16), '2026-12-28 18:00')
  assert.equal(parler('Déplace récupérer Tom à 17 h').changements[0].rappel, null)
  // ce que Siri donne à part, comme l'extension
  assert.deepEqual(lireSiri({ genre: 'tache', texte: 'Éteindre le four', quand: 'le 26 décembre 2026 à 22 h 40', le, sonne: true }, ctx).lignes[0].heure, '22:40')
  // rappels coupés dans les réglages, ou une appli d'avant : rien n'est promis
  assert.ok(!parler('Rappelle-moi à 18 h de sortir les poubelles', {}, { ...ctx, rappels: false }).rappels)
  assert.ok(!/préviens/.test(dit('Rappelle-moi à 18 h de sortir les poubelles', { sonne: undefined })))
})

test('à voix haute, sans virgules, et deux choses d’un coup', () => {
  const l = (x) => parler(x).lignes.map((y) => `${y.genre} ${y.titre}`).join(' + ')
  tous([
    ['Ajoute du pain de l’huile d’olive du lait et des œufs', 'course Pain + course Huile d’olive + course Lait + course Œufs'], ['Pain beurre confiture', 'course Pain + course Beurre + course Confiture'],
    ['Ajoute de la soupe aux champignons', 'course Soupe aux champignons'], ['Ajoute du jus de tomate', 'course Jus de tomate'], ['Ajoute de la confiture de fraises des bois', 'course Confiture de fraises des bois'],
    ['Ajoute du lait et kiné mardi à 15 h', 'course Lait + evenement Kiné'], ['Ajoute du lait dans les courses et rappelle-moi d’appeler Mamie demain', 'course Lait + tache Appeler Mamie'], ['Rappelle-moi de prendre le pain en rentrant', 'tache Prendre le pain en rentrant'],
    ['Café et croissants avec Mamie dimanche à 10 h', 'evenement Café et croissants avec Mamie'], ['Rappelle-moi quand j’arrive à la maison de sortir le linge', 'tache Sortir le linge quand j’arrive à la maison'],
  ], l)
  assert.equal(sans(parler('Ajoute du lait et kiné mardi à 15 h').dit), 'C’est noté : lait. Et aussi : kiné, mardi 29 décembre à 15 h.')
  assert.deepEqual(parler('Ajoute du lait et rappelle-moi d’appeler Mamie demain à 10 h').rappels.map((x) => x.ligne), [1])
  assert.deepEqual(parler('Rappelle-nous à Papa et moi de nourrir le chat').lignes[0].qui.sort(), ['e', 'p'])
  assert.match(parler('Rappelle-moi quand j’arrive à la maison de sortir le linge').dit, /pas encore te le rappeler selon l’endroit/)
})

test('le téléphone sonne à l’heure de la tâche, une seule fois', () => {
  const t = (id, o) => ({ id, kind: 'tache', title: id, done: false, created_by: 'moi', assigned_to: null, ...o })
  const l = R.tachesARappeler([t('Poubelles', { echeance: '2026-12-27', heure: '18:00' }), t('Cantine', { echeance: '2026-12-27' }), t('Linge', { echeance: '2026-12-27' }), t('Passée', { echeance: '2026-12-26', heure: '08:00' }), t('Papa', { echeance: '2026-12-27', heure: '10:00', assigned_to: 'papa' })], 'moi', new Date(2026, 11, 26, 22), 'maison')
  assert.deepEqual(l.map((x) => [x.titre, x.texte, x.at.toLocaleString('sv')]), [['2 tâches à faire aujourd’hui', 'Cantine, Linge', '2026-12-27 09:00:00'], ['Poubelles', 'C’est l’heure : 18h00', '2026-12-27 18:00:00']])
  // le même numéro que celui que l'iPhone calcule sans l'appli (RappelTache.swift)
  assert.equal(l[1].id, R.numeroRappel('maison', 'POUBELLES'))
  assert.equal(R.numeroRappel('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 9401184)
})

test('sur un téléphone verrouillé : les courses, le menu, cocher ; pas l’agenda, ni supprimer', () => {
  const prive = (x) => parler(x, { frais: undefined }).prive
  for (const x of ['Qu’est-ce qu’il reste à acheter', 'Qu’est-ce qu’on mange ce soir', 'Est-ce qu’il y a du lait sur la liste', 'J’ai acheté le lait', 'Annule', 'En fait mardi']) assert.equal(prive(x), false, x)
  for (const x of ['Qu’est-ce qu’on a demain', 'C’est quand le dentiste', 'Quand est-ce qu’on mange chez Papi', 'Qui va chercher Tom mardi', 'Quelles sont mes tâches', 'Supprime le dentiste', 'Déplace le dentiste à jeudi']) assert.equal(prive(x), true, x)
})
