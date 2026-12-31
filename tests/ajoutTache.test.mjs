import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { doublonTache, correspondAjout, tachePourMoi, annulerApresValidation, verrouillerTaches, effacerAnnulationTache, pourMoiParDefaut } = await loadTs('src/lib/ajoutTache.ts')
const tache = (id, title, assigned_to = null, event_id = null, done = false) => ({ id, title, assigned_to, event_id, done, kind: 'tache' })

test('une tâche identique en attente ou confirmée bloque une nouvelle validation', () => {
  const a = { ...tache('attente-1', 'Acheter le gâteau'), connus: new Set(), ok: false }
  assert.equal(doublonTache([a], 'acheter le gateau !', null), a)
  const confirmée = { ...a, ok: true }
  assert.equal(doublonTache([confirmée], 'Acheter le gâteau', null), confirmée)
  assert.equal(doublonTache([], 'Acheter le gâteau', null), undefined)
  assert.equal(doublonTache([a], 'Acheter le gâteau', 'claude'), undefined)
  assert.equal(doublonTache([{ ...a, done: true }], 'Acheter le gâteau', null), undefined)
  assert.equal(doublonTache([{ ...a, kind: 'course' }], 'Acheter le gâteau', null), undefined)
})
test('une confirmation ne fait pas disparaître un autre ajout de même titre', () => {
  const a = { ...tache('attente-1', 'Acheter le gâteau', 'claude', 'anniversaire'), connus: new Set(['ancienne']) }
  assert.equal(correspondAjout(tache('nouvelle', a.title, 'claude', 'anniversaire'), a), true)
  assert.equal(correspondAjout(tache('ancienne', a.title, 'claude', 'anniversaire'), a), false)
  assert.equal(correspondAjout(tache('nouvelle', a.title, null, 'anniversaire'), a), false)
  assert.equal(correspondAjout(tache('nouvelle', a.title, 'claude', 'noel'), a), false)
})

test('Pour moi inclut les tâches communes et personnelles, pas celles des autres', () => {
  assert.equal(tachePourMoi({ assigned_to: null }, 'elisa'), true)
  assert.equal(tachePourMoi({}, 'elisa'), true)
  assert.equal(tachePourMoi({ assigned_to: 'elisa' }, 'elisa'), true)
  assert.equal(tachePourMoi({ assigned_to: 'claude' }, 'elisa'), false)
})

test('Annuler attend la validation et ne renverse pas une écriture en échec', async () => {
  let resoudre
  const validation = new Promise(resolve => { resoudre = resolve })
  const actions = []
  const annulation = annulerApresValidation(validation, () => actions.push('réouverte'))
  assert.deepEqual(actions, [])
  resoudre(true)
  await annulation
  assert.deepEqual(actions, ['réouverte'])
  await annulerApresValidation(Promise.resolve(false), () => actions.push('erreur'))
  assert.deepEqual(actions, ['réouverte'])
})


test('le verrou est synchrone par tâche et atomique en cas de suppression groupée', () => {
  const occupees = new Set()
  assert.equal(verrouillerTaches(occupees, ['a']), true)
  assert.equal(verrouillerTaches(occupees, ['a']), false)
  assert.equal(verrouillerTaches(occupees, ['b']), true)
  assert.equal(verrouillerTaches(occupees, ['c', 'a']), false)
  assert.equal(occupees.has('c'), false)
  occupees.delete('a')
  assert.equal(verrouillerTaches(occupees, ['a', 'c']), true)
  assert.deepEqual([...occupees].sort(), ['a', 'b', 'c'])
})

test('chaque bandeau est indépendant et un ancien jeton ne ferme pas le nouveau', () => {
  const ancien = Symbol('a'), recent = Symbol('a'), autre = Symbol('b')
  const registre = new Map([['a', { jeton: ancien, titre: "a", annuler: () => {} }], ['b', { jeton: autre, titre: "b", annuler: () => {} }]])
  const fermes = []
  const fermer = () => fermes.push(registre.size)
  assert.equal(effacerAnnulationTache(registre, 'a', fermer, ancien), true)
  registre.set('a', { jeton: recent, titre: "a", annuler: () => {} })
  assert.equal(effacerAnnulationTache(registre, 'a', fermer, ancien), false)
  assert.equal(effacerAnnulationTache(registre, 'b', fermer, autre), true)
  assert.equal(effacerAnnulationTache(registre, 'b', fermer, autre), false)
  assert.equal(effacerAnnulationTache(registre, 'a', fermer, recent), true)
  assert.deepEqual(fermes, [1, 1, 0])
  assert.equal(registre.size, 0)
})

test('deux annulations attendent leur propre écriture, indépendamment de leur ordre', async () => {
  let resoudreA, resoudreB
  const validationA = new Promise(resolve => { resoudreA = resolve })
  const validationB = new Promise(resolve => { resoudreB = resolve })
  const actions = []
  const a = annulerApresValidation(validationA, () => actions.push('a'))
  const b = annulerApresValidation(validationB, () => actions.push('b'))
  resoudreB(true)
  await b
  assert.deepEqual(actions, ['b'])
  resoudreA(false)
  await a
  assert.deepEqual(actions, ['b'])
})

test('personne n’est nommé : c’est pour moi, sauf une tâche de la maison', () => {
  for (const [phrase, categorie] of [['Appeler mamie lundi', 'quotidien'], ['Appeler mamie tous les lundis', 'quotidien'], ['Payer la mutuelle', 'admin'], ['Finir mon livre', null], ['Ranger ma chambre', 'menage'], ['Acheter mes médicaments', 'achats']])
    assert.equal(pourMoiParDefaut(phrase, categorie), true, phrase)
  for (const [phrase, categorie] of [['Sortir les poubelles', 'menage'], ['Acheter du pain', 'achats'], ['Emmener Noé au judo', 'enfants'], ['Arroser le jardin', 'perso:j1'], ['On doit appeler mamie', 'quotidien'], ['Écrire notre liste de Noël', null], ['Prévenir toute la famille', null], ['Aller marcher tous ensemble', null]])
    assert.equal(pourMoiParDefaut(phrase, categorie), false, phrase)
})

test('deux occurrences, heures ou accès différents ne sont pas un doublon', () => {
  const contexte = { echeance: '2027-01-04', heure: '08:00', event_id: 'e', visibilite: 'prive', created_by: 'moi' }
  const a = { ...tache('a','Appeler le dentiste','moi'), ...contexte }
  assert.equal(doublonTache([a],a.title,'moi',contexte),a)
  assert.equal(doublonTache([a],a.title,'moi',{...contexte,heure:'08:00:00'}),a)
  for(const diff of [{echeance:'2027-01-05'},{heure:null},{heure:'20:00'},{event_id:'autre'},{visibilite:'famille'},{created_by:'autre'},{repete:'semaine'}]) {
    assert.equal(doublonTache([a],a.title,'moi',{...contexte,...diff}),undefined,JSON.stringify(diff))
    assert.equal(correspondAjout({...a,id:'b',...diff},{...a,connus:new Set()}),false,JSON.stringify(diff))
  }
  assert.equal(correspondAjout({...a,id:'b',kind:'course'},{...a,connus:new Set()}),false)
  const famille={...a,visibilite:'famille'}
  assert.equal(correspondAjout({...famille,id:'b',created_by:'autre'},{...famille,connus:new Set()}),false)
  const selection={...a,visibilite:'selection',visible_par:['a','b']}
  assert.equal(doublonTache([selection],a.title,'moi',{...selection,visible_par:['b','a','moi']}),selection)
  assert.equal(doublonTache([selection],a.title,'moi',{...selection,visible_par:['b']}),undefined)
  const routine={...a,repete:'semaine',repete_origine:'2027-01-04',echeance:'2027-01-11'}
  assert.equal(doublonTache([routine],a.title,'moi',{...contexte,repete:'semaine'},'serie'),routine)
  assert.equal(doublonTache([routine],a.title,'moi',{...contexte,repete:'semaine',echeance:'2027-01-05'},'serie'),undefined)
  assert.equal(doublonTache([a],a.title,'moi',{...contexte,repete:'semaine'},'conversion'),a)
  assert.equal(doublonTache([a],a.title,'moi',{...contexte,repete:'semaine',echeance:'2027-01-05'},'conversion'),undefined)
})
