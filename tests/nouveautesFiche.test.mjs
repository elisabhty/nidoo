import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
// Ce qui a changé sur la fiche confiée (Elisa, 25 déc. : « afficher précisément ce qui a changé »)
const { nouveautes, tracesDe } = await loadTs('src/lib/nouveautes.ts', { sansReact: true })
const { propreHabitudes, proposees, resumeHabitudes, ACCES_HABITUDES, propreAcces } = await loadTs('src/lib/habitudes.ts', { sansReact: true })
const base = { enfant: { prenom: 'Noé', avatar: '', color: '' }, de: 'Maman', fin: '', maj_le: '', allergies: { statut: 'liste', liste: [{ k: 'arachides', gravite: 'severe' }, { k: 'oeufs', gravite: null }] }, savoir: 'Son stylo est dans le cartable', habitudes: [{ k: 'doudou', t: 'Lapin gris' }], contacts: [{ nom: 'Maman', numero: '0639983512' }] }
const sel = 'ab'.repeat(24)
const diff = (x) => nouveautes(tracesDe(base, sel), { ...base, ...x }, sel)
const liste = (...l) => ({ allergies: { statut: 'liste', liste: l } })
const [arachides, oeufs] = base.allergies.liste

test('rien n’a changé : rien à dire, même si l’ordre bouge', () => {
  assert.equal(diff({}), null)
  assert.equal(diff(liste(oeufs, arachides)), null)
})
test('une allergie ajoutée, précisée, retirée', () => {
  assert.deepEqual(diff(liste(arachides, oeufs, { k: 'libre:Kiwi', gravite: null })), { phrases: ['Une allergie a été ajoutée.'], lignes: ['a:libre:Kiwi'] })
  assert.deepEqual(diff(liste(arachides, { k: 'oeufs', gravite: 'legere' })), { phrases: ['La gravité d’une allergie a changé.'], lignes: ['a:oeufs'] })
  assert.deepEqual(diff(liste(arachides)), { phrases: ['Une allergie a été retirée.'], lignes: [] })
  assert.deepEqual(diff({ allergies: { statut: 'aucune', liste: [] } }).phrases, ['2 allergies ont été retirées.'])
})
test('des allergies qui ne sont plus partagées ne passent pas pour guéries', () => {
  assert.deepEqual(diff({ allergies: null }), { phrases: ['Ses allergies ne sont plus sur cette fiche.'], lignes: [] })
  const sans = { ...base, allergies: null }
  assert.equal(nouveautes(tracesDe(sans, sel), base, sel).phrases[0], 'Ses allergies sont maintenant sur cette fiche.')
})
test('le reste de la fiche', () => {
  assert.deepEqual(diff({ savoir: 'Son stylo est chez Mamie' }), { phrases: ['« Bon à savoir » a été modifié.'], lignes: ['s:savoir'] })
  assert.deepEqual(diff({ savoir: '' }).phrases, ['« Bon à savoir » a été retiré.'])
  assert.deepEqual(diff({ habitudes: [...base.habitudes, { k: 'coucher', t: '20 h' }] }), { phrases: ['Une habitude a été ajoutée.'], lignes: ['h:coucher'] })
  assert.deepEqual(diff({ contacts: [{ nom: 'Maman', numero: '0639981204' }] }), { phrases: ['Un numéro a changé.'], lignes: ['c:Maman'] })
})
test('le téléphone ne garde rien de lisible', () => {
  const t = JSON.stringify(tracesDe(base, sel))
  for (const x of ['arachides', 'oeufs', 'severe', 'stylo', 'Lapin', 'Maman', '0639983512']) assert.ok(!t.includes(x), x)
})
test('les petites habitudes : une par sujet, dans l’ordre d’une journée', () => {
  assert.deepEqual(propreHabitudes([{ k: 'calme', t: '  ' }, { k: 'doudou', t: ' Lapin\n gris ' }, { k: 'coucher', t: 'Au lit à 20 h.' }]), [{ k: 'coucher', t: 'Au lit à 20 h.' }, { k: 'doudou', t: 'Lapin gris' }])
  assert.equal(resumeHabitudes([{ k: 'doudou', t: 'Lapin gris' }, { k: 'coucher', t: 'Au lit à 20 h.' }]), 'Au lit à 20 h · Lapin gris')
  assert.ok(proposees(true).includes('doudou') && !proposees(true).includes('matin'))
  assert.ok(!proposees(false).includes('doudou') && proposees(false, [{ k: 'doudou', t: 'x' }]).includes('doudou'))
})
test('privées au départ, puis une personne, plusieurs ou la maison', () => {
  assert.deepEqual(ACCES_HABITUDES, { visibilite: 'prive', visible_par: [] })
  assert.equal(propreAcces({ visibilite: 'selection', visible_par: [] }).visibilite, 'prive', 'personne de choisi : moi seulement')
  assert.deepEqual(propreAcces({ visibilite: 'selection', visible_par: ['papa', 'lea'] }).visible_par, ['papa', 'lea'])
  assert.deepEqual(propreAcces({ visibilite: 'famille', visible_par: ['papa'] }), { visibilite: 'famille', visible_par: [] })
})
