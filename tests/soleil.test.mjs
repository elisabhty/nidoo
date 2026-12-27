import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { cielDe, lieuDuCiel, lieuDuFuseau, maisonDuCiel, soleil } = await loadTs('src/lib/soleil.ts')

const PARIS = lieuDuFuseau('Europe/Paris')
/** à `min` minutes près */
const proche = (t, iso, min = 4) => assert.ok(Math.abs(t - Date.parse(iso)) <= min * 60000, `${new Date(t).toISOString()} loin de ${iso}`)
/** un instant, avec l'heure que la montre affiche là-bas (getHours dépend du fuseau de la machine qui teste) */
const a = (iso) => {
  const d = new Date(iso)
  d.getHours = () => Number(iso.slice(11, 13))
  return d
}

test('chaque fuseau a sa ville, les anciens noms aussi', () => {
  assert.deepEqual(PARIS, { lat: 48.9, lon: 2.3 })
  assert.deepEqual(lieuDuFuseau('Indian/Reunion'), { lat: -20.9, lon: 55.5 })
  assert.deepEqual(lieuDuFuseau('Asia/Calcutta'), lieuDuFuseau('Asia/Kolkata'))
  assert.ok(lieuDuFuseau('America/Argentina/Buenos_Aires'))
  assert.equal(lieuDuFuseau('UTC'), null)
  assert.equal(lieuDuFuseau('Etc/GMT+3'), null)
  assert.equal(lieuDuFuseau(''), null)
})

test('le lever et le coucher du soleil à Paris', () => {
  const hiver = soleil(new Date('2026-12-15T12:00:00+01:00'), PARIS)
  proche(hiver.lever, '2026-12-15T08:37:00+01:00')
  proche(hiver.coucher, '2026-12-15T16:54:00+01:00')
  const ete = soleil(new Date('2026-06-21T12:00:00+02:00'), PARIS)
  proche(ete.lever, '2026-06-21T05:47:00+02:00')
  proche(ete.coucher, '2026-06-21T21:58:00+02:00')
})

test('l’hiver à Paris : la nuit tombe tôt', () => {
  const ciel = (h) => cielDe(a(`2026-12-15T${h}:00+01:00`), PARIS)
  assert.equal(ciel('03:00'), 'nuit')
  assert.equal(ciel('07:30'), 'nuit')
  assert.equal(ciel('08:30'), 'matin')
  assert.equal(ciel('09:59'), 'matin')
  assert.equal(ciel('10:00'), 'jour')
  assert.equal(ciel('15:30'), 'jour')
  assert.equal(ciel('16:40'), 'soir')
  assert.equal(ciel('17:20'), 'soir')
  assert.equal(ciel('17:45'), 'nuit')
  assert.equal(ciel('21:41'), 'nuit')
})

test('l’été à Paris : il fait encore jour le soir', () => {
  const ciel = (h) => cielDe(a(`2026-06-21T${h}:00+02:00`), PARIS)
  assert.equal(ciel('04:00'), 'nuit')
  assert.equal(ciel('06:00'), 'matin')
  assert.equal(ciel('19:30'), 'jour')
  assert.equal(ciel('21:30'), 'soir')
  assert.equal(ciel('22:30'), 'soir')
  assert.equal(ciel('23:15'), 'nuit')
})

test('au même instant, chacun a le ciel de chez lui', () => {
  // 21 h 41 à Paris : 00 h 41 à La Réunion, 16 h 41 en Martinique, 07 h 41 (le 16) à Nouméa
  assert.equal(cielDe(a('2026-12-16T00:41:00+04:00'), lieuDuFuseau('Indian/Reunion')), 'nuit')
  assert.equal(cielDe(a('2026-12-15T16:41:00-04:00'), lieuDuFuseau('America/Martinique')), 'jour')
  assert.equal(cielDe(a('2026-12-16T07:41:00+11:00'), lieuDuFuseau('Pacific/Noumea')), 'matin')
})

test('près des pôles : ni nuit l’été, ni jour l’hiver, sans erreur', () => {
  const tromso = { lat: 69.6, lon: 19 }
  assert.notEqual(cielDe(a('2026-06-21T01:30:00+02:00'), tromso), 'nuit')
  assert.equal(cielDe(a('2026-06-21T14:00:00+02:00'), tromso), 'jour')
  assert.equal(cielDe(a('2026-12-21T20:00:00+01:00'), tromso), 'nuit')
  assert.notEqual(cielDe(a('2026-12-21T11:30:00+01:00'), tromso), 'nuit')
})

test('fuseau inconnu : à l’heure de la montre', () => {
  const ciel = (h) => cielDe(new Date(2026, 5, 10, h), null)
  assert.deepEqual([5, 6, 10, 18, 21].map(ciel), ['nuit', 'matin', 'jour', 'soir', 'nuit'])
})

test('l’adresse « Maison » compte, sauf loin de chez soi', () => {
  const brest = { nom: 'Maison', lat: 48.4, lon: -4.5 }
  const ecole = { nom: 'École', lat: 1, lon: 1 }
  assert.deepEqual(lieuDuCiel([ecole, brest], 'Europe/Paris'), { lat: 48.4, lon: -4.5 })
  assert.deepEqual(lieuDuCiel([ecole], 'Europe/Paris'), PARIS)
  assert.deepEqual(lieuDuCiel([{ nom: 'Maison de Papi', lat: 43, lon: 5 }], 'Europe/Paris'), PARIS)
  assert.deepEqual(lieuDuCiel([brest], 'Indian/Reunion'), lieuDuFuseau('Indian/Reunion'), 'en voyage')
  assert.deepEqual(lieuDuCiel([{ nom: 'maison', lat: -17, lon: -179.5 }], 'Pacific/Fiji'), { lat: -17, lon: -179.5 }, 'de part et d’autre du 180e méridien')
})

test('ce que l’appli dit aux widgets : la maison, à une dizaine de kilomètres près, ou rien', () => {
  assert.equal(maisonDuCiel([{ nom: 'École', lat: 1, lon: 2 }, { nom: 'Maison', lat: 48.6137, lon: 2.4825 }]), '48.6,2.5')
  assert.equal(maisonDuCiel([{ nom: 'Travail', lat: 48.6, lon: 2.4 }]), '')
  assert.equal(maisonDuCiel(), '')
})
