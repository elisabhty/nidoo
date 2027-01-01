import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { changements } = await loadTs('supabase/functions/sync-ical/changements.ts')
const { deuxHeures } = await loadTs('src/lib/heuresEcole.ts')
const { verifierPlannings, synchroniserPlanning } = await loadTs('src/lib/synchroCours.ts', { sansReact: true, paquets: ['@capacitor/core'] })
const seance = (j, salle = 'A') => ({ uid: 'maths', debut: '2027-01-' + j + 'T09:00:00Z', fin: '2027-01-' + j + 'T10:00:00Z', salle })
test('un cours déplacé et une nouvelle salle ensemble donnent une seule alerte', () => {
  const avant = [seance(11), seance(18), seance(25)]
  const apres = [seance(11,'B'),seance(19,'C'),{ ...seance(25), annule: true }]
  assert.deepEqual(changements(avant, apres, 0).map(x=>x.type).sort(), ['annule','deplace','salle'])
  for (const [a,b] of [[[],apres],[avant,[]],[apres,apres],[avant,[seance(12),seance(13)]]]) assert.deepEqual(changements(a,b,0),[])
  assert.deepEqual(changements(avant,apres,Date.parse('2027-02-01')),[])
})
test('veille à Toronto, décalage d’été et pas de doublon à Berlin', () => {
  const c = { instants:{zone:'Asia/Tokyo',debut:'2027-01-03T23:30:00Z',fin:'2027-01-04T00:30:00Z'} }
  assert.match(deuxHeures(c,'Asia/Tokyo','America/Toronto').autre,/18.*30.*veille.*Toronto/)
  const d = { instants:{...seance(11),zone:'Europe/Paris'} }
  assert.equal(deuxHeures(d,'Europe/Berlin','Europe/Paris'),null)
  assert.match(deuxHeures(d,'America/New_York','Europe/Paris').autre,/4.*5/)
  d.instants.debut='2027-03-22T09:00:00Z'
  d.instants.fin='2027-03-22T10:00:00Z'
  assert.match(deuxHeures(d,'America/New_York','Europe/Paris').autre,/5.*6/)
})
test('30 abonnements, deux écrans et un bouton simultanés, un téléchargement par enfant', async () => {
  const enfants = Array.from({length:30},(_,i)=>({member_id:String(i),ical_nom:'École'}))
  enfants.push({member_id:'fichier',ical_nom:'PDF',ical_fichier:true},{member_id:'frais',ical_nom:'École',ical_sync:new Date().toISOString()})
  const appels = []
  const api = { synchroniserCours: async (_,id) => { appels.push(id) } }
  await Promise.all([verifierPlannings(api,'f',{enfants}),verifierPlannings(api,'f',{enfants}),synchroniserPlanning(api,'f','1',false)])
  assert.deepEqual(appels,enfants.slice(0,30).map(e=>e.member_id))
})
