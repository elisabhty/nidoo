// Des titres courts partout où l'on dicte (Elisa, 29 déc. : « pas que dans Siri, aussi quand il y a le micro dans le champ : pas une longue
// phrase, RDV médecin ») : l'agenda, À faire, Siri ; et « RDV » reste un mot français
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { parole } from './langueNode.mjs'
await import('../src/langues/comprendre.ts')
const { lirePhrase, memeEvenement } = await import('../src/lib/phrase.ts'), { suggererCategorie } = await import('../src/lib/categories.ts'), { dicteNette } = await import('../src/lib/demande.ts'), { lireSiri } = await import('../src/lib/siriCerveau.ts')
const membres = [{ id: 'e', display_name: 'Elisa' }, { id: 'l', display_name: 'Léa' }, { id: 't', display_name: 'Tom' }, { id: 'm', display_name: 'Mamie Jo' }, { id: 'p', display_name: 'Papa' }]
const maintenant = new Date(2026, 11, 29, 11)
const agenda = (x) => lirePhrase(dicteNette(x, true), { membres, moi: 'e', endroits: [], maintenant }, 'evenement')
const tache = (x) => lirePhrase(dicteNette(x), { membres, moi: 'e', repete: true, heures: 'dites', maintenant }, 'tache')

test('un rendez-vous dicté est court, dans l’agenda comme dans À faire, quelle que soit la façon de le dire', () => {
  for (const [x, titre] of [
    ['rendez-vous chez le médecin demain à 14 h', 'RDV médecin'], ['j’ai rendez-vous chez le médecin demain à 14 heures', 'RDV médecin'], ['j’ai pris rendez-vous chez le médecin', 'RDV médecin'], ['on a un rendez-vous chez le pédiatre pour Tom jeudi à 10 h', 'RDV pédiatre Tom'],
    ['Léa a rendez-vous chez le dentiste mardi à 15h30', 'RDV dentiste Léa'], ['rendez-vous de Léa chez l’orthodontiste vendredi à 9 h', 'RDV orthodontiste Léa'], ['rendez-vous dentiste', 'RDV dentiste'], ['Rendez-vous chez l’ORL', 'RDV ORL'],
    ['rendez-vous avec le docteur Martin lundi', 'RDV Dr Martin'], ['rendez-vous avec la maîtresse de Tom mardi à 17 h', 'RDV maîtresse de Tom'], ['rendez-vous chez ma gynécologue mercredi', 'RDV gynécologue'], ['rendez-vous pour le vaccin de Léa lundi', 'RDV vaccin Léa'],
    ['rendez-vous à l’hôpital pour une prise de sang', 'RDV hôpital, prise de sang'], ['rendez-vous de contrôle chez le dentiste', 'RDV contrôle dentiste'], ['Papa a rendez-vous à la CAF mardi', 'RDV CAF Papa'], ['visite chez le dentiste', 'RDV dentiste'],
    // le petit mot compte
    ['rendez-vous pour Tom', 'RDV pour Tom'], ['rendez-vous avec Papa', 'RDV avec Papa'], ['rendez-vous à confirmer', 'RDV à confirmer'], ['rendez-vous pour signer le bail', 'RDV pour signer le bail'], ['rendez-vous à la gare de Lyon à 9 h', 'RDV gare de Lyon'], ['rendez-vous au Café de la Paix', 'RDV Café de la Paix'],
  ]) for (const [ou, lire] of [['agenda', agenda], ['à faire', tache]]) assert.equal(lire(x).titre, titre, `${ou} : ${x}`)
})
test('le jour, l’heure et la personne ne se perdent pas en chemin', () => {
  const r = agenda('J’ai rendez-vous chez le pédiatre pour Tom jeudi à 10 h')
  assert.deepEqual([r.titre, r.jour, r.heure, r.qui], ['RDV pédiatre Tom', '2026-12-31', '10:00', ['t']])
  assert.equal(suggererCategorie(r.titre), 'rdv')
  for (const x of ['médecin', 'dentiste', 'kiné', 'coiffeur', 'vétérinaire', 'notaire']) assert.equal(suggererCategorie(agenda(`rendez-vous chez le ${x}`).titre), suggererCategorie(`Rendez-vous chez le ${x}`), x)
  // le même qu'avant : son lieu et ses participants reviennent
  assert.ok(memeEvenement('RDV Dr Martin', 'Rendez-vous avec le docteur Martin') && memeEvenement('RDV dentiste Léa', 'Dentiste Léa'))
})
test('une chose à faire garde son verbe', () => {
  for (const [x, titre] of [['prendre rendez-vous chez le dentiste', 'Prendre RDV dentiste'], ['il faut que je prenne rendez-vous chez le médecin pour Tom', 'Prendre RDV médecin Tom'], ['annuler le rendez-vous chez le coiffeur', 'Annuler RDV coiffeur'], ['appeler le médecin pour prendre rendez-vous', 'Appeler le médecin pour prendre RDV'],
    ['il faut que j’aille chez le médecin demain', 'Aller chez le médecin'], ['il faut que Papa aille chercher Tom', 'Aller chercher Tom'], ['il faut qu’on fasse les valises', 'Faire les valises'], ['j’ai un colis à récupérer', 'Colis à récupérer']]) assert.equal(tache(x).titre, titre, x)
  assert.deepEqual(tache('il faut que Papa aille chercher Tom').qui, ['p'])
})
test('l’élan s’en va, le reste garde ses mots', () => {
  for (const [x, titre] of [['j’ai un cours de danse demain à 18 h', 'Cours de danse'], ['on a un dîner chez Mamie Jo samedi', 'Dîner chez Mamie Jo'], ['Tom a judo mercredi', 'Judo Tom'], ['on va au cinéma samedi', 'Cinéma'], ['Dîner chez Mamie Jo samedi', 'Dîner chez Mamie Jo'], ['Dentiste Léa', 'Dentiste Léa'],
    ['on a gagné', 'On a gagné'], ['j’ai faim', 'J’ai faim'], ['Tom a perdu son sac de judo', 'Tom a perdu son sac de judo'], ['Rendez-vous', 'Rendez-vous']]) assert.equal(agenda(x).titre, titre, x)
})
test('Siri dit pareil', () => {
  const lire = (texte) => lireSiri({ genre: 'evenement', texte, le: '2026-12-29T10:00:00.000Z' }, { moi: 'e', membres: membres.map((m) => ({ id: m.id, nom: m.display_name })) }).lignes[0].titre
  assert.equal(lire('j’ai rendez-vous chez le médecin demain à 14 heures'), 'RDV médecin')
  assert.equal(lire('Léa a rendez-vous chez le dentiste mardi à 15h30'), 'RDV dentiste Léa')
})
test('dans une autre langue : court aussi, et jamais « RDV » ni « rendez-vous »', async () => {
  for (const [l, cas] of Object.entries({
    en: [['I have an appointment with the dentist tomorrow at 2 pm', 'Dentist'], ['Make an appointment with the dentist', 'Make dentist appointment'], ['Doctor’s appointment tomorrow', 'Doctor’s appointment']],
    es: [['Tengo cita con el dentista mañana', 'Dentista'], ['Pedir cita con el dentista', 'Pedir cita dentista']], pt: [['Compromisso com o dentista amanhã às 14h', 'Dentista']],
    it: [['Ho un appuntamento dal medico domani', 'Medico']], de: [['Ich habe einen Termin beim Zahnarzt morgen', 'Zahnarzt'], ['Termin beim Zahnarzt machen', 'Termin Zahnarzt machen']],
  })) {
    await parole.changerLangue(l)
    for (const [x, titre] of cas) for (const lire of [agenda, tache]) assert.equal(lire(x).titre, titre, `${l} : ${x}`)
  }
  await parole.changerLangue('fr')
  // Siri, dans une autre langue : le moteur de l'iPhone lit en français
  assert.ok(!/RDV/.test(readFileSync(new URL('../ci/siri/langues.json', import.meta.url), 'utf8')))
})
test('les iPhone d’avant iOS 16.4 savent lire ces motifs (pas de « regarder en arrière »)', () => {
  for (const f of ['phrase', 'siriCerveau', 'demande']) assert.ok(!/\(\?<[=!]/.test(readFileSync(new URL(`../src/lib/${f}.ts`, import.meta.url), 'utf8').replace(/^\s*(?:\/\/|\/?\*).*$/gm, '')), f)
})
