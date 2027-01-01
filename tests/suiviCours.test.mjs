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

// Du vrai texte iCal fictif, puis les mêmes lignes qu'une lecture du serveur et ses snapshots en base.
const { lireCalendrier } = await loadTs('supabase/functions/sync-ical/ical.ts')
const maintenant = Date.parse('2027-01-01T00:00:00Z')
const base = ['BEGIN:VEVENT','UID:maths','DTSTART:20270111T090000Z','DTEND:20270111T100000Z','RRULE:FREQ=WEEKLY;COUNT=3','SUMMARY:Maths','LOCATION:A','END:VEVENT']
const exception = (origine, jour, statut = '', salle = 'A') => [
  'BEGIN:VEVENT','UID:maths',`RECURRENCE-ID:202701${origine}T090000Z`,`DTSTART:202701${jour}T090000Z`,
  `DTEND:202701${jour}T100000Z`,'SUMMARY:Maths',`LOCATION:${salle}`,...(statut ? [`STATUS:${statut}`] : []),'END:VEVENT',
]
const lire = (...exceptions) => lireCalendrier(['BEGIN:VCALENDAR','VERSION:2.0','X-WR-TIMEZONE:UTC',...base,...exceptions.flat(),'END:VCALENDAR'].join('\r\n'),new Date(maintenant),new Date('2027-02-01T00:00:00Z'))
const snapshot = s => JSON.parse(JSON.stringify(s))

test('deux déplacements d’une série dans la même lecture donnent deux changements, une répétition aucune', () => {
  const avant = snapshot(lire())
  const apres = lire(exception(11,12),exception(18,19))
  assert.deepEqual(apres.map(s=>s.debut.slice(0,10)),['2027-01-12','2027-01-19','2027-01-25'])
  assert.deepEqual(changements(avant, apres, maintenant).map(x=>[x.type,x.debut.slice(0,10)]),[['deplace','2027-01-12'],['deplace','2027-01-19']])
  assert.deepEqual(changements(snapshot(apres),apres,maintenant),[])
})

test('après le déplacement, une annulation explicite et un autre déplacement sont identifiés', () => {
  const avant = lire(exception(11,12),exception(18,19))
  const apres = lire(exception(11,13),exception(18,20,'CANCELLED'))
  assert.deepEqual(changements(snapshot(avant),apres,maintenant).map(x=>[x.type,x.debut.slice(0,10)]),[['deplace','2027-01-13'],['annule','2027-01-20']])
  assert.deepEqual(changements(snapshot(apres),apres,maintenant),[])
})

test('une nouvelle salle après un échange de deux horaires garde la bonne occurrence', () => {
  const avant = lire()
  const apres = lire(exception(11,18,'','B'),exception(18,11,'','C'))
  assert.deepEqual(changements(snapshot(avant),apres,maintenant).map(x=>x.type),['deplace','deplace'])
})

test('une ancienne ligne sans origine est reprise prudemment avant la première lecture corrigée', () => {
  const avant = lire().map(({origine,...s})=>s)
  const apres = lire(exception(11,12),exception(18,19))
  assert.deepEqual(changements(snapshot(avant),apres,maintenant).map(x=>x.type),['deplace','deplace'])
  // Un cours qui était déjà déplacé et inchangé ne doit pas produire de nouvelle alerte au déploiement.
  const deja = apres.map(({origine,...s})=>s)
  assert.deepEqual(changements(snapshot(deja),apres,maintenant),[])
})

test('un export partiel ou une occurrence nouvelle de la même série ne crée pas une fausse alerte', () => {
  const avant = lire()
  const partiel = avant.slice(1)
  assert.deepEqual(changements(snapshot(avant),partiel,maintenant),[])
  const nouvel = {...avant[0],debut:'2027-01-26T09:00:00.000Z',fin:'2027-01-26T10:00:00.000Z',origine:'2027-01-26T09:00:00.000Z'}
  assert.deepEqual(changements(snapshot(avant),[...partiel,nouvel],maintenant),[])
})

test('RECURRENCE-ID conserve l’heure locale de l’école lors du changement d’heure', () => {
  const fichier = (...events) => ['BEGIN:VCALENDAR','VERSION:2.0','X-WR-TIMEZONE:Europe/Paris',...events.flat(),'END:VCALENDAR'].join('\r\n')
  const serie = ['BEGIN:VEVENT','UID:maths-printemps','DTSTART;TZID=Europe/Paris:20270322T090000','DTEND;TZID=Europe/Paris:20270322T100000','RRULE:FREQ=WEEKLY;COUNT=3','SUMMARY:Maths','END:VEVENT']
  const change = (origin,jour) => ['BEGIN:VEVENT','UID:maths-printemps',`RECURRENCE-ID;TZID=Europe/Paris:${origin}T090000`,`DTSTART;TZID=Europe/Paris:${jour}T110000`,`DTEND;TZID=Europe/Paris:${jour}T120000`,'SUMMARY:Maths','END:VEVENT']
  const debut = new Date('2027-03-20'), fin = new Date('2027-04-15')
  const avant = lireCalendrier(fichier(serie),debut,fin)
  const apres = lireCalendrier(fichier(serie,change('20270322','20270323'),change('20270329','20270330')),debut,fin)
  assert.deepEqual(apres.map(s=>s.origine),['2027-03-22T08:00:00.000Z','2027-03-29T07:00:00.000Z','2027-04-05T07:00:00.000Z'])
  assert.deepEqual(changements(snapshot(avant),apres,+debut).map(a=>a.debut),['2027-03-23T10:00:00.000Z','2027-03-30T09:00:00.000Z'])
})
