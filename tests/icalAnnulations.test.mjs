import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { lireCalendrier } = await loadTs('supabase/functions/sync-ical/ical.ts')
const { changements } = await loadTs('supabase/functions/sync-ical/changements.ts')
const { lireFlux } = await loadTs('supabase/functions/sync-ical/relire.ts')
const date = new Date('2027-01-01T00:00:00Z'), fin = new Date('2027-02-01T00:00:00Z')
const serie = ['BEGIN:VEVENT','UID:maths','DTSTART:20270111T090000Z','DTEND:20270111T100000Z','RRULE:FREQ=WEEKLY;COUNT=3','SUMMARY:Maths','LOCATION:A','END:VEVENT']
const annulation = (avecDebut = false) => ['BEGIN:VEVENT','UID:maths','RECURRENCE-ID:20270118T090000Z',...(avecDebut ? ['DTSTART:20270118T090000Z'] : []),'STATUS:CANCELLED','END:VEVENT']
const deplacement = ['BEGIN:VEVENT','UID:maths','RECURRENCE-ID:20270118T090000Z','DTSTART:20270119T090000Z','DTEND:20270119T100000Z','SUMMARY:Maths','END:VEVENT']
const flux = (...events) => ['BEGIN:VCALENDAR','VERSION:2.0','X-WR-TIMEZONE:UTC',...events.flat(),'END:VCALENDAR'].join('\r\n')
test('une annulation sans heure de début ou de fin reprend la durée et la matière de la série mère', () => {
  const avant = lireCalendrier(flux(serie), date, fin)
  for (const avecDebut of [false,true]) {
    const apres = lireCalendrier(flux(serie,annulation(avecDebut)), date, fin)
    const annule = apres.find(s=>s.annule)
    assert.equal(apres.length,3)
    assert.deepEqual([annule.debut,annule.fin,annule.titre,annule.salle,annule.journee], ['2027-01-18T09:00:00.000Z','2027-01-18T10:00:00.000Z','Maths','A',false])
    assert.deepEqual(changements(avant,apres,+date).map(a=>a.type),['annule'])
    assert.deepEqual(changements(apres,apres,+date),[])
  }
})
test('un cours déjà déplacé reste annulé à sa dernière heure effective', () => {
  const avant = lireCalendrier(flux(serie,deplacement),date,fin)
  const apres = lireCalendrier(flux(serie,annulation()),date,fin,{precedentes:avant})
  assert.equal(apres.find(s=>s.annule).debut,'2027-01-19T09:00:00.000Z')
  assert.deepEqual(changements(avant,apres,+date).map(a=>a.type),['annule'])
})
test('un avis d’annulation seul préserve les autres cours en cache et ne se renvoie pas', t => {
  t.mock.method(Date,'now',()=>+date)
  const avant = lireFlux(flux(serie,deplacement),'UTC')
  const apres = lireFlux(flux(annulation()),'UTC',avant)
  assert.equal(apres.length,3)
  assert.equal(apres.find(s=>s.annule).debut,'2027-01-19T09:00:00.000Z')
  assert.deepEqual(changements(avant,apres,+date).map(a=>a.type),['annule'])
  assert.deepEqual(changements(apres,lireFlux(flux(annulation()),'UTC',apres),+date),[])
  assert.deepEqual(lireFlux(flux(annulation()),'UTC'),[], 'sans série ni snapshot, ne pas inventer un cours')
})
