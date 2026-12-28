import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'

// Le cours du lundi à 9 h à Paris, exporté d'ailleurs (l'audit international du 28 déc. : décalé 31 semaines sur 52 depuis Tokyo). Chaque
// export est joué dans un vrai fuseau de téléphone, puis relu par le moteur des calendriers d'école, et comparé à ce que montre Nidoo.
const depuis = (tz, maison, code) => {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', `import { loadTs } from './tests/loadTs.mjs'
globalThis.localStorage = { getItem: (k) => (k === 'nidoo.fuseau.maison' ? '${maison}' : null), setItem() {}, removeItem() {} }
const X = await loadTs('src/lib/exportAgenda.ts'), U = await loadTs('src/lib/util.ts'), I = await loadTs('supabase/functions/sync-ical/ical.ts')
${code}`], { env: { ...process.env, TZ: tz }, encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return JSON.parse(r.stdout.trim().split('\n').pop())
}
const RELIRE = `const e = { id: 'a', title: 'Judo', kind: 'autre', all_day: false, members: [], repete: 'semaine', ...EVT }
const maintenant = new Date('2026-12-28T12:00:00Z'), fin = new Date(+maintenant + 364 * 86400000)
const ics = X.agendaIcs([e], { aVenir: true, maintenant })
const lus = I.lireCalendrier(ics, maintenant, fin, 400).map((s) => s.debut)
const vus = []; for (let j = new Date(+maintenant); j < fin; j = new Date(+j + 86400000)) { const o = U.occursOn(e, j); if (o && !vus.includes(o.toISOString()) && o >= maintenant) vus.push(o.toISOString()) }
console.log(JSON.stringify({ lus: lus.map((x) => new Date(x).toISOString()).filter((x) => new Date(x) >= maintenant && x < fin.toISOString().slice(0, 10)).sort(), vus: vus.filter((x) => x < fin.toISOString().slice(0, 10)).sort(), tz: /DTSTART;TZID=([^:]+)/.exec(ics)[1] }))`
const jouer = (tz, maison, evt) => depuis(tz, maison, RELIRE.replace('EVT', JSON.stringify(evt)))

test('ce qui revient garde l’heure de là où on l’a noté, d’où qu’on l’exporte', () => {
  for (const tz of ['Europe/Paris', 'America/New_York', 'Asia/Tokyo', 'Asia/Bangkok', 'Africa/Casablanca', 'America/Santiago']) {
    const { lus, vus, tz: ecrit } = jouer(tz, 'Europe/Paris', { starts_at: '2026-11-02T08:00:00Z', fuseau: 'Europe/Paris' })
    assert.equal(ecrit, 'Europe/Paris', tz)
    assert.ok(lus.length >= 51, `${tz} : ${lus.length}`)
    assert.deepEqual(lus, vus, tz)
    for (const x of lus) assert.equal(new Date(x).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }), '09:00')
  }
})
test('sans fuseau noté : l’heure de la maison en voyage, celle d’ici sinon', () => {
  assert.equal(jouer('Asia/Tokyo', 'Europe/Paris', { starts_at: '2026-11-02T08:00:00Z' }).tz, 'Europe/Paris')
  assert.equal(jouer('Africa/Casablanca', 'Africa/Casablanca', { starts_at: '2026-11-02T08:00:00Z' }).tz, 'Africa/Casablanca')
})
test('le 31 de chaque mois se compte là où il a été noté', () => {
  // le 31 janvier à 20 h à New York : déjà le 1er février à Paris
  const l = depuis('Europe/Paris', 'Europe/Paris', `console.log(JSON.stringify(X.agendaIcs([{ id: 'a', title: 'Loyer', kind: 'autre', all_day: false, members: [], repete: 'mois', starts_at: '2027-02-01T01:00:00Z', fuseau: 'America/New_York' }], { maintenant: new Date('2026-12-28T12:00:00Z') }).split('\\r\\n').filter((x) => /^DTSTART;|FREQ=MONTHLY/.test(x))))`)
  assert.deepEqual(l, ['DTSTART;TZID=America/New_York:20270131T200000', 'RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1'])
})
test('les règles écrites disent la bonne heure, même là où elles changent chaque année', () => {
  // relues sans rien savoir du fuseau : la dernière règle passée donne le décalage
  const code = (z) => `const F = await loadTs('src/lib/fuseau.ts'), l = X.reglesFuseau(2026, '${z}')
const JOURS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], min = (o) => (o[0] === '-' ? -1 : 1) * (Number(o.slice(1, 3)) * 60 + Number(o.slice(3, 5)))
const blocs = l.join('\\n').split('BEGIN:').slice(2).map((b) => Object.fromEntries(b.split('\\n').filter((x) => x.includes(':')).map((x) => [x.slice(0, x.indexOf(':')), x.slice(x.indexOf(':') + 1)])))
const sauts = blocs.flatMap((b) => {
  const [, a, m, j, h, mi] = /^(\\d{4})(\\d\\d)(\\d\\d)T(\\d\\d)(\\d\\d)/.exec(b.DTSTART).map(Number), de = min(b.TZOFFSETFROM), vers = min(b.TZOFFSETTO), a_ = (A, M, J) => ({ t: Date.UTC(A, M - 1, J, h, mi) - de * 60000, vers })
  if (!b.RRULE) return [a_(a, m, j)]
  const [, mois, rang, sem] = /BYMONTH=(\\d+);BYDAY=(-?\\d)(\\w\\w)/.exec(b.RRULE), s = JOURS.indexOf(sem)
  return Array.from({ length: 8 }, (_, i) => { const A = 2025 + i, fin = new Date(Date.UTC(A, +mois, 0)), un = new Date(Date.UTC(A, +mois - 1, 1)); return a_(A, +mois, +rang < 0 ? fin.getUTCDate() - ((fin.getUTCDay() - s + 7) % 7) : 1 + ((s - un.getUTCDay() + 7) % 7) + (+rang - 1) * 7) })
}).sort((x, y) => x.t - y.t)
let faux = 0, n = 0
for (let t = Date.UTC(2026, 0, 2); t < Date.UTC(2031, 11, 30); t += 5 * 3600000) { n++; if (sauts.filter((x) => x.t <= t).at(-1).vers !== F.decalage('${z}', new Date(t))) faux++ }
console.log(JSON.stringify({ n, faux, regle: l.some((x) => x.startsWith('RRULE')) }))`
  for (const [z, regle] of [['Europe/Paris', true], ['America/New_York', true], ['Asia/Tokyo', false], ['Africa/Casablanca', false], ['America/Santiago', null], ['Africa/Cairo', null], ['Asia/Jerusalem', null], ['Australia/Sydney', true], ['America/Asuncion', null], ['Asia/Tehran', false]]) {
    const r = depuis('Europe/Paris', 'Europe/Paris', code(z))
    assert.ok(r.n > 10000)
    assert.equal(r.faux, 0, z)
    if (regle !== null) assert.equal(r.regle, regle, z)
  }
})
