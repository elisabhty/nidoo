import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

// La semaine, l'école et les jours fériés selon le pays (l'audit international du 28 déc.)
const S = await loadTs('src/lib/semainePays.ts')
const J = await loadTs('src/lib/joursSpeciaux.ts')

test('le calendrier s’ouvre le bon jour, comme le dit Unicode', () => {
  const pays = 'FR DE ES IT GB MA SN TN US CA BR MX PT JP KR IN IL SA AE DZ EG QA JO TH SG ZA AU CH BE CN'.split(' ')
  for (const c of pays) {
    const l = new Intl.Locale(`und-${c}`), w = l.getWeekInfo?.() ?? l.weekInfo
    assert.equal(S.premierJour(c), w.firstDay, c)
    assert.equal(S.joursEcole(c)[0] === 7, w.weekend.join() === '5,6', c)
  }
})
test('le pays de la maison : le choix d’abord, puis le fuseau, puis la région du téléphone', () => {
  assert.equal(S.codePays('BE', 'America/New_York', 'en-US'), 'BE')
  assert.equal(S.codePays(null, 'America/New_York', 'fr-FR'), 'US')
  assert.equal(S.codePays(null, 'Asia/Riyadh', 'ar'), 'SA')
  assert.equal(S.codePays(null, 'Pacific/Fiji', 'en-FJ'), 'FJ')
  assert.equal(S.codePays(null, undefined, undefined), 'FR')
  // la liste de l'accueil ne propose pas la Corée : « France » y est une réponse par défaut, sauf pour qui lit l'appli en français
  assert.equal(S.codePays('FR', 'Asia/Seoul', 'en-KR', 'en'), 'KR')
  assert.equal(S.codePays('FR', 'Asia/Bangkok', 'fr-FR', 'fr'), 'FR')
})
test('les jours de l’emploi du temps, dans l’ordre du pays', () => {
  const a = (o, p) => S.joursAffiches(o, p).join('')
  assert.equal(a([], 'FR'), '12345'); assert.equal(a([1, 6], 'FR'), '123456'); assert.equal(a([7], 'FR'), '1234567')
  assert.equal(a([], 'US'), '12345'); assert.equal(a([7], 'US'), '712345'); assert.equal(a([1, 6], 'IN'), '123456')
  assert.equal(a([], 'SA'), '71234'); assert.equal(a([7, 1, 2, 3, 4], 'IL'), '71234'); assert.equal(a([7, 5], 'IL'), '712345')
  assert.equal(a([1], 'DZ'), '71234'); assert.equal(a([6, 7], 'EG'), '671234')
})
test('les jours fériés français ne s’affichent qu’en France et outre-mer', () => {
  assert.equal(J.ferie('2027-07-14', S.feriesFrancais('FR')), 'Fête nationale')
  assert.equal(J.ferie('2027-07-14', S.feriesFrancais('MQ')), 'Fête nationale')
  for (const p of ['US', 'BE', 'CH', 'MA', 'SN', 'DE']) { assert.equal(J.ferie('2027-07-14', S.feriesFrancais(p)), null); assert.deepEqual(J.feriesDuMois(2027, 4, S.feriesFrancais(p)), []) }
  assert.equal(J.feriesDuMois(2027, 4, true).length > 2, true)
  assert.equal(J.ferie('2027-07-14'), 'Fête nationale') // sans page (les tests, le serveur) : la France, comme avant
})
