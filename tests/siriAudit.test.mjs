// L'audit de Siri (Elisa, 28 déc. : « avec toutes les fonctionnalités de Nidoo ») : les phrases, et ce qu'elles doivent donner. Une
// phrase mal comprise ne doit jamais devenir un article ou un rendez-vous.
import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

process.env.TZ = 'Europe/Paris'
const { lireSiri } = await loadTs('src/lib/siriCerveau.ts', { sansReact: true })
const { reprendre, sansRefus, demandes, hesite } = await loadTs('src/lib/siriNaturel.ts')
const m = (id, nom, compte = true) => ({ id, nom, compte })
const evt = (id, title, starts_at, o = {}) => ({ id, title, kind: 'rdv', starts_at, all_day: false, members: [], par: 'e', modifiable: true, ...o })
const tache = (id, titre, echeance) => ({ id, titre, echeance, heure: null, qui: [], par: 'e', modifiable: true })
// lundi 28 décembre 2026, 14 h 30
const CTX = {
  moi: 'e', membres: [m('e', 'Elisa'), m('p', 'Paul'), m('l', 'Léa'), m('t', 'Tom', false), m('a', 'Maman')], maison: 'Europe/Paris', enfants: ['Tom'], endroits: [],
  evenements: [evt('1', 'Dentiste', '2026-12-31T13:00:00Z'), evt('2', 'Coiffeur', '2026-12-31T16:00:00Z'), evt('3', 'Piscine', '2026-12-29T15:00:00Z', { members: ['l'] })],
  taches: [tache('t1', 'Payer la cantine', '2026-12-20'), tache('t2', 'Ranger le garage', '2026-12-28')],
  courses: [{ id: 'c1', titre: 'Lait' }, { id: 'c2', titre: 'Pommes · 2' }], menus: [{ id: 'r1', jour: '2026-12-28', repas: 'soir', nom: 'Carbonara', bebe: false }],
  derniers: [{ sorte: 'course', id: 'c1', titre: 'Lait', le: '2026-12-28T13:28:00Z' }],
  lieux: [{ titre: 'Chez Marcel', sorte: 'resto' }, { titre: 'Zoo de Vincennes', sorte: 'lieu' }], envies: [{ titre: 'Casque', pour: 'e' }, { titre: 'Vélo', pour: 'l' }],
  widget_deux: { enfants: [{ id: 't', n: 'Tom', cote: 'a', autre: 'Papa', decide: true, rythme: { modele: 'semaine', cycle: 'aaaabbbbbbbaaa', ref: '2026-12-28', heure: '18:00', lieu: 'maison' }, vacances: [], echanges: [] }] },
  widget_nuits: { moi: 'e', bebes: [{ id: 'b', n: 'Lou', debut: 1320, releve: 180, fin: 480, premier: 'e', ref: '2026-12-28', repas: 'biberon', fuseau: 'Europe/Paris', parents: [{ id: 'e', n: 'Elisa', la: true }, { id: 'p', n: 'Paul', la: true }], changements: [], reveils: [{ id: 'x', k: 'biberon', c: null, at: '2026-12-28T11:10:00Z', de: 'p' }] }] },
  widget_budgets: { jour: '2026-12-28', devise: 'EUR', budgets: [{ id: 'maison', n: null, m: 80000, mois: true, d: 42350, p: [{ k: 'courses', t: 31000 }], l: { ou: 'Lidl', k: 'courses', t: 3520, j: '2026-12-27' } }] },
}
const SAIT = ['appli', 'puis', 'nuits', 'widget_deux', 'widget_nuits', 'widget_budgets']
const siri = (texte, o = {}, ctx = CTX) => lireSiri({ genre: 'auto', texte, le: '2026-12-28T13:30:00Z', peut: true, sonne: true, frais: 'oui', demander: true, dialogue: true, sait: SAIT, ...o }, ctx)
const net = (t) => t.replace(/[\u00a0\u202f]/g, ' ')
const lignes = (r) => r.lignes.map((x) => `${x.genre} ${x.titre}`)
const dit = (texte, attendu, o, ctx) => assert.equal(net(siri(texte, o, ctx).dit), attendu, texte)

test('on se reprend : c’est le dernier mot qui compte', () => {
  for (const [avant, apres] of [
    ['Dentiste demain à 14 h, non, à 16 h', 'Dentiste demain à 16 h'], ['Dentiste demain à 14 heures non à 16 heures', 'Dentiste demain à 16 heures'], ['réunion mardi à 10 h, non pardon, mercredi', 'réunion à 10 h mercredi'],
    ['ajoute du lait, non, du beurre', 'ajoute du beurre'], ['dentiste pour Léa demain à 9 h non pour Tom', 'dentiste pour Tom demain à 9 h'], ['rendez-vous non remboursable mardi', 'rendez-vous non remboursable mardi'], ['dentiste à 16 h plutôt', 'dentiste à 16 h'],
  ]) assert.equal(reprendre(avant), apres)
  assert.equal(siri('Dentiste demain à 14 h, non, à 16 h').lignes[0].starts_at, '2026-12-29T15:00:00.000Z')
})
test('on refuse : ce qu’on ne veut pas ne s’ajoute pas', () => {
  for (const t of ['Ajoute du lait, mais pas de beurre', 'Ajoute du lait mais pas de beurre', 'du lait sauf du beurre']) assert.deepEqual(lignes(siri(t)), ['course Lait'], t)
  assert.equal(sansRefus('un yaourt sans lactose'), 'un yaourt sans lactose')
  assert.deepEqual(lignes(siri('Ajoute du maïs et du lait')), ['course Maïs', 'course Lait'])
  dit('N’ajoute pas de beurre', 'D’accord, je n’ajoute rien.')
  assert.equal(siri('Il ne faut plus de lait').changements[0].titre, 'Lait')
  assert.equal(siri('Supprime uniquement le lait').changements[0].titre, 'Lait')
})
test('« encore deux pommes » : en plus de celles de la liste', async () => {
  assert.deepEqual(siri('Ajoute encore deux pommes').lignes, [{ genre: 'course', titre: 'Pommes · 2', plus: true }])
  assert.deepEqual(siri('encore deux pommes et encore du lait', { genre: 'course' }).lignes, [{ genre: 'course', titre: 'Pommes · 2', plus: true }, { genre: 'course', titre: 'Lait' }])
  assert.deepEqual(siri('Ajoute deux pommes').lignes, [{ genre: 'course', titre: 'Pommes · 2' }])
  const { quantiteApres } = await loadTs('src/lib/ditASiri.ts')
  assert.deepEqual([quantiteApres('2', '2'), quantiteApres('2', '2', true), quantiteApres('', '2'), quantiteApres('2', '')], [null, '4', '2', null])
})
test('on hésite : rien ne se note', () => {
  for (const t of ['euh attends', 'je sais pas', 'laisse', 'répète', 'quoi', 'non mais en fait']) { assert.ok(hesite(t), t); const r = siri(t, { genre: 'course', dialogue: false }); assert.deepEqual([r.lignes.length, r.reponse], [0, true], t) }
  for (const t of ['rien pour l’instant', 'merci', 'c’est tout pour aujourd’hui']) assert.equal(siri(t).lignes.length, 0, t)
  assert.deepEqual(lignes(siri('du lait', { genre: 'course' })), ['course Lait'])
})
test('deux demandes d’un coup : les deux se font', () => {
  const r = siri('Ajoute du pain et supprime le lait')
  assert.deepEqual([lignes(r), r.puis.changements.map((c) => `${c.action} ${c.titre}`), net(r.puis.confirmer)], [['course Pain'], ['supprimer Lait'], 'Enlever « Lait » des courses ?'])
  assert.deepEqual(lignes(siri('Ajoute du pain et rappelle-moi d’appeler le plombier demain')), ['course Pain', 'tache Appeler le plombier'])
  assert.deepEqual(siri('Dentiste jeudi à 9 h et piscine samedi à 14 h').lignes.map((x) => x.starts_at), ['2026-12-31T08:00:00.000Z', '2027-01-02T13:00:00.000Z'])
  // ce qui manque se demande, et la réponse va au bon morceau
  assert.equal(siri('Ajoute coiffeur demain et ajoute du pain').manque, 'heure')
  assert.deepEqual(lignes(siri('Ajoute coiffeur demain et ajoute du pain', { heure: '10 h' })), ['evenement Coiffeur', 'course Pain'])
  // une appli d'avant fait la première, et le dit
  const vieux = siri('Ajoute du pain et supprime le lait', { sait: undefined })
  assert.deepEqual([lignes(vieux), vieux.puis, net(vieux.dit)], [['course Pain'], undefined, 'C’est noté : pain. Redis-moi à part : « supprime le lait ».'])
  // la phrase libre de Siri ne sait pas supprimer : c'est à faire, rien ne se perd
  assert.deepEqual(lignes(siri('Ajoute du pain et supprime le lait', { peut: undefined, frais: undefined, sait: ['appli'] })), ['course Pain', 'tache Supprime le lait'])
  for (const t of ['bon, ajoute du lait', 'dis Siri, ajoute du lait', 'enlève le beurre et le lait', 'appelle Paul et dis-lui que c’est bon']) assert.equal(demandes(t).length, 1, t)
})
test('enlever plusieurs choses : Siri dit celle qui n’y est pas', () => {
  const r = siri('Enlève le beurre et le lait')
  assert.deepEqual([r.changements.map((c) => c.titre), net(r.confirmer)], [['Lait'], 'Enlever « Lait » des courses ? « beurre » n’y est pas.'])
  // tel que Siri le donne (iOS 26.2) : « Lait et les pommes », et le nom de la liste
  assert.deepEqual(siri('supprime Lait et les pommes de la liste de courses').changements.map((c) => c.titre), ['Lait', 'Pommes'])
})
test('« mon rendez-vous », sans dire lequel : Siri demande', () => {
  const r = siri('Supprime mon rendez-vous')
  assert.equal(net(r.question), 'Il y en a plusieurs : piscine demain à 16 h, dentiste jeudi 31 décembre à 14 h et coiffeur jeudi 31 décembre à 17 h. C’est lequel ?')
  assert.equal(siri('Supprime mon rendez-vous', { quand: 'le coiffeur' }).changements[0].titre, 'Coiffeur')
  assert.equal(siri('Supprime mon rendez-vous de demain').changements[0].titre, 'Piscine')
  assert.equal(siri('Décale mon rendez-vous de jeudi à vendredi').manque, 'quand')
  assert.equal(siri('Décale mon rendez-vous de jeudi à vendredi', { quand: 'le dentiste' }).changements[0].starts_at, '2027-01-01T13:00:00.000Z')
  assert.match(siri('Reporte ma tâche à demain').question, /C’est laquelle/)
  assert.equal(siri('Reporte ma tâche à demain', { quand: 'le garage' }).changements[0].echeance, '2026-12-29')
  dit('Décale mon rendez-vous de mercredi à vendredi', 'Je ne vois pas de rendez-vous ce jour-là.')
})
test('« un rendez-vous demain à 7 heures » : le jour et l’heure se gardent', () => {
  const r = siri('Ajoute un rendez-vous demain à 7 heures')
  assert.equal(r.manque, 'quoi')
  assert.equal(siri('le dentiste', { genre: 'evenement', quand: r.garde }).lignes[0].starts_at, '2026-12-29T06:00:00.000Z')
})
test('la garde alternée', () => {
  dit('Chez qui dort Tom ce soir ?', 'Ce soir, Tom dort à la maison.')
  dit('Chez qui dort le petit ce soir ?', 'Ce soir, Tom dort à la maison.')
  dit('Où est Tom ce week-end ?', 'Ce week-end, Tom dort chez Papa.')
  dit('Quand est le prochain changement de maison ?', 'Le prochain changement, c’est vendredi 1er janvier à 18 h : Tom va chez Papa.')
  dit('Combien de nuits avant de retrouver Papa ?', 'Encore 4 nuits : Tom dort chez Papa vendredi 1er janvier.')
  dit('Chez qui dort Tom ce soir ?', 'Je ne vois pas de planning de garde ici. S’il y en a un, il n’est peut-être pas partagé avec toi.', {}, { ...CTX, widget_deux: { enfants: [] } })
})
test('les nuits du bébé', () => {
  dit('Qui veille cette nuit ?', 'Cette nuit, c’est toi de 22 h à 3 h, puis Paul jusqu’à 8 h.')
  dit('À quelle heure est mon prochain tour ?', 'Ton tour, c’est de 22 h à 3 h.')
  dit('C’était quand le dernier biberon de Lou ?', 'Le dernier biberon de Lou, c’était à 12 h 10, il y a 2 h 20.')
  const r = siri('Note un biberon de 120 millilitres')
  assert.deepEqual(r.appels, [{ fonction: 'widget_nuit_noter', args: { p_id: 'UUID', p_bebe: 'b', p_kind: 'biberon', p_cote: null, p_at: '2026-12-28T13:30:00.000Z', p_ml: '120' } }])
  assert.equal(r.dit, 'C’est noté pour Lou : un biberon de 120 millilitres, à 14 h 30.')
  // en onces aussi (gardées en millilitres, 30 par once comme sur les biberons) ; sans quantité, rien de plus
  for (const [phrase, ml, dite] of [['Note un biberon de 4 onces', '120', ' de 4 onces'], ['Lou a bu un biberon de 3,5 oz', '105', ' de 3,5 onces'], ['Note un biberon de 3 onces et demie', '105', ' de 3,5 onces'],
    ['Note un biberon de 9 cl', '90', ' de 90 millilitres'], ['Note un biberon de 120 ml à 13 h', '120', ' de 120 millilitres'], ['Note un biberon', undefined, '']]) {
    const s = siri(phrase)
    assert.equal(s.appels[0].args.p_ml, ml, phrase)
    assert.match(s.dit, new RegExp(`un biberon${dite}, à `), phrase)
  }
  assert.deepEqual(siri('Lou a tété à gauche à 13 h').appels[0].args, { p_id: 'UUID', p_bebe: 'b', p_kind: 'tetee', p_cote: 'g', p_at: '2026-12-28T12:00:00.000Z' })
  assert.deepEqual([lignes(siri('Ajoute un biberon')), lignes(siri('Achète des couches')), lignes(siri('Peindre une couche de peinture demain'))], [['course Biberon'], ['course Couches'], ['tache Peindre une couche de peinture']])
})
test('le budget', () => {
  dit('Combien avons-nous dépensé ce mois-ci ?', 'Ce mois-ci, vous avez dépensé 423,50 €. Il reste 376,50 € sur 800 €.')
  dit('Combien on a dépensé pour les courses ?', 'Ce mois-ci, pour « Courses » : 310 €.')
  dit('C’est quoi la dernière dépense ?', 'La dernière dépense, c’est 35,20 €, Lidl, dimanche 27 décembre.')
  assert.deepEqual(siri('Note une dépense de 35 euros pour les courses').lignes, [{ genre: 'depense', titre: 'Courses', total: 3500, poste: 'courses', jour: '2026-12-28' }])
  assert.deepEqual(siri('J’ai dépensé 12,50 € chez Lidl').lignes[0].total, 1250)
})
test('les questions que Siri relit, et ce qu’il ne dit pas sur un iPhone verrouillé', () => {
  for (const [t, source] of [['Chez qui dort Tom ce soir ?', 'widget_deux'], ['Qui veille cette nuit ?', 'widget_nuits'], ['Combien on a dépensé ?', 'widget_budgets'], ['Note un biberon', 'widget_nuits']]) {
    const r = siri(t, { frais: undefined })
    assert.deepEqual([r.besoin, r.prive, r.plus], [true, true, [source]], t)
    // une appli d'avant ne sait pas les relire : elle le dit
    assert.match(siri(t, { frais: undefined, sait: undefined }).dit, /dernière version/, t)
    assert.match(siri(t, { frais: 'non' }).dit, /pas de réseau/, t)
  }
  assert.equal(siri('Ajoute du pain et supprime le lait', { frais: undefined }).prive, true)
})
test('un petit mot, un câlin : à la bonne personne, ou à personne', () => {
  assert.deepEqual(siri('Dis à Paul que je rentre à 19 heures').lignes, [{ genre: 'petitmot', titre: 'Je rentre à 19 heures', pour: 'p' }])
  assert.deepEqual(siri('Envoie un petit mot à Maman : bonne nuit').lignes, [{ genre: 'petitmot', titre: 'Bonne nuit', pour: 'a' }])
  assert.equal(siri('Écris un petit mot à toute la famille').question, 'Qu’est-ce que tu veux leur dire ?')
  dit('Dis à Tom que je l’aime', 'Tom n’a pas Nidoo sur son téléphone : ça ne lui arriverait pas.')
  dit('Dis à Zoé que je suis là', 'Je ne trouve pas « Zoé » dans ta maison.')
  // deux Paul : Siri ne choisit pas
  const deux = { ...CTX, membres: [...CTX.membres, m('p2', 'Paul')] }
  for (const t of ['Dis à Paul que je rentre', 'Envoie un câlin à Paul']) { const r = siri(t, {}, deux); assert.deepEqual([r.lignes.length, /plusieurs/.test(r.dit)], [0, true], t) }
  assert.deepEqual(lignes(siri('Dis à Léa de ranger sa chambre')), ['tache Ranger sa chambre'])
})
test('ce qu’on montre du doigt, les ingrédients d’un plat, les listes', () => {
  assert.equal(siri('Ajoute ce restaurant à mes envies').manque, 'quoi')
  assert.deepEqual(lignes(siri('Ajoute les ingrédients de cette recette aux courses')), ['course Pâtes', 'course Lardons · 100 g', 'course Parmesan · 50 g'])
  assert.ok(siri('Ajoute les ingrédients des lasagnes').lignes.length > 3)
  dit('Quels restaurants avons-nous enregistrés ?', 'Vos restos à tester : Chez Marcel.')
  dit('Qu’est-ce qu’il y a dans ma wishlist ?', 'Ta wishlist : casque.')
  dit('Qu’est-ce qui ferait plaisir à Léa ?', 'Ce qui ferait plaisir à Léa : vélo.')
  dit('Quelles sont mes tâches en retard ?', 'En retard : payer la cantine dimanche 20 décembre.')
  assert.deepEqual(lignes(siri('Ajoute un iPhone à ma liste de cadeaux')), ['envie iPhone'])
})
test('ce que Nidoo ne sait pas : il le dit, et ne note rien', () => {
  for (const t of ['Quel temps fait-il demain ?', 'Qu’est-ce qu’on a dans le frigo ?', 'Combien coûte une baguette ?']) { const r = siri(t); assert.deepEqual([r.lignes.length, r.titre], [0, 'Je ne sais pas encore'], t) }
})
