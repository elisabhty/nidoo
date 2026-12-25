import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
// Les allergies de chacun (Elisa, 25 déc.) : une fiche par personne, lue par les repas, les recettes et les courses
const { avecPersonnes, sansPersonnes, ficheVisible, peutGererAllergies, peutReglerAllergies, estSevere, parGravite } = await loadTs('src/lib/allergies.ts', { sansReact: true })
const { PREFS_DEFAUT, ALLERGENES, conflitsDe, avertissement, vaALaMaison, allergieArticle } = await loadTs('src/lib/cuisine.ts', { sansReact: true })
const { LES_RECETTES } = await loadTs('src/lib/recettes.ts')

const acces = (visibilite = 'famille', visible_par = []) => ({ visibilite, visible_par })
const fiche = (nom, liste, o = {}) => ({ membre: nom, nom, statut: 'liste', liste: liste.map(([k, gravite = null]) => ({ k, gravite })), consigne: '', prevenir: [], acces: acces(), par: 'maman', maj_le: '2026-12-25T18:00:00Z', ...o })
const MAFE = LES_RECETTES.find((r) => r.id === 'SN3')

test('les 14 allergènes de la liste européenne', () => {
  assert.equal(ALLERGENES.length, 14)
  for (const k of ['lupin', 'sulfites']) assert.ok(ALLERGENES.some((a) => a.key === k))
})
test('une allergie notée sur la fiche de Noé écarte le plat, et dit son prénom', () => {
  const p = avecPersonnes(PREFS_DEFAUT, [fiche('Noé', [['arachides', 'severe']])])
  assert.equal(vaALaMaison(MAFE, p), false)
  assert.deepEqual(avertissement(conflitsDe(MAFE, p)), { grave: true, texte: 'Allergie de Noé : arachides' })
  assert.equal(avertissement(conflitsDe(MAFE, avecPersonnes(PREFS_DEFAUT, []))), null)
})
test('la gravité ne change rien à l’alerte : légère ou non précisée, on prévient aussi', () => {
  for (const g of ['legere', null]) assert.ok(avertissement(conflitsDe(MAFE, avecPersonnes(PREFS_DEFAUT, [fiche('Noé', [['arachides', g]])]))).grave)
})
test('deux personnes, et une allergie notée pour toute la maison', () => {
  const p = avecPersonnes({ ...PREFS_DEFAUT, allergies: ['oeufs'] }, [fiche('Noé', [['arachides']]), fiche('Léa', [['arachides']])])
  assert.equal(allergieArticle('Beurre de cacahuète', p), 'Allergie de Noé et Léa : arachides')
  assert.equal(allergieArticle('Farine et œufs', p), 'Allergie : œufs')
  assert.equal(allergieArticle('Pommes', p), null)
})
test('une allergie écrite à la main', () => {
  const p = avecPersonnes(PREFS_DEFAUT, [fiche('Noé', [['libre:Kiwi']])])
  assert.equal(allergieArticle('Kiwis', p), 'Allergie de Noé : kiwi')
  assert.equal(allergieArticle('Citrons', p), null)
})
test('aucune, je ne sais pas, ou pas partagée : rien n’est écarté', () => {
  for (const f of [fiche('Noé', [], { statut: 'aucune' }), fiche('Noé', [], { statut: 'inconnu' }), fiche('Noé', [['arachides']], { masquee: true })]) assert.equal(avecPersonnes(PREFS_DEFAUT, [f]).allergies.length, 0)
})
test('enregistrer les préférences de la maison n’y recopie jamais les allergies de quelqu’un', () => {
  const p = sansPersonnes(avecPersonnes({ ...PREFS_DEFAUT, allergies: ['soja'] }, [fiche('Noé', [['arachides', 'severe']])]))
  assert.deepEqual(p.allergies, ['soja'])
  assert.ok(!('qui' in p) && !('maison' in p) && !JSON.stringify(p).includes('Noé'))
})
test('qui voit, qui écrit, qui règle', () => {
  const f = (a) => ({ membre: 'noe', par: 'maman', acces: a })
  assert.ok(ficheVisible(f(acces()), 'papi'))
  assert.ok(!ficheVisible(f(acces('prive')), 'papa') && ficheVisible(f(acces('prive')), 'maman'))
  assert.ok(ficheVisible(f(acces('selection', ['papa'])), 'papa') && !ficheVisible(f(acces('selection', ['papa'])), 'papi'))
  const m = (id, o = {}) => ({ id, user_id: id, managed_by: null, role: 'membre', ...o })
  const noe = m('noe', { user_id: null, managed_by: 'papa' })
  assert.ok(peutGererAllergies(noe, m('papa')) && peutGererAllergies(noe, m('maman', { role: 'responsable' })) && !peutGererAllergies(noe, m('lea')))
  assert.ok(!peutGererAllergies(m('lea'), m('maman', { role: 'responsable' })), 'Léa a son téléphone : elle remplit la sienne')
  assert.ok(peutReglerAllergies(null, 'papa') && !peutReglerAllergies({ par: 'maman' }, 'papa') && peutReglerAllergies({ par: null }, 'papa'))
})
test('les plus graves d’abord', () => {
  const l = [{ k: 'oeufs', gravite: 'legere' }, { k: 'lait', gravite: null }, { k: 'arachides', gravite: 'severe' }]
  assert.deepEqual(parGravite(l).map((x) => x.k), ['arachides', 'lait', 'oeufs'])
  assert.ok(estSevere({ liste: l }) && !estSevere({ liste: l.slice(0, 2) }))
})
