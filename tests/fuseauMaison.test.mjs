import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { loadTs } from './loadTs.mjs'

// Un fuseau pour chaque maison (Elisa, 28 déc., l'audit international) : supabase/migrations/20261228230000_fuseau_maison.sql
const G = await loadTs('supabase/functions/agenda-enfant/garde.ts'), Z = await loadTs('supabase/functions/agenda-enfant/fuseau.ts')

test('l’heure du passage est celle de la maison, l’hiver comme l’été', () => {
  const g = { rythme: G.calerCeSoir(G.rythmeDeDepart('2027-01-04'), '2027-01-04', 'a'), vacances: [], echanges: [] }
  for (const maintenant of [new Date('2027-01-05T09:00Z'), new Date('2027-05-05T09:00Z')]) {
    const paris = G.agendaIcs(g, { prenom: 'Noé', cote: 'b', id: 'x', maintenant })
    const debuts = (s) => [...s.matchAll(/^(DTSTART|DTEND):(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)/gm)].map((m) => [m[1], new Date(Date.UTC(+m[2], +m[3] - 1, +m[4], +m[5], +m[6]))])
    const heure = (d, timeZone) => d.toLocaleString('fr-FR', { timeZone, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    const la = debuts(paris)
    assert.ok(la.length > 20)
    for (const z of ['America/Toronto', 'America/Martinique', 'Asia/Tokyo', 'Pacific/Tahiti', 'Africa/Casablanca']) {
      const ics = Z.aLHeureDe(paris, z), ici = debuts(ics)
      assert.equal(ici.length, la.length)
      ici.forEach(([quoi, d], i) => { assert.equal(quoi, la[i][0]); assert.equal(heure(d, z), heure(la[i][1], 'Europe/Paris'), z) })
      assert.ok(ics.includes(`X-WR-TIMEZONE:${z}`))
      // rien d'autre ne bouge
      const reste = (s) => s.replace(/^(DTSTART|DTEND|X-WR-TIMEZONE):.*$/gm, '')
      assert.equal(reste(ics), reste(paris))
    }
    for (const z of [null, undefined, '', 'Europe/Paris', 'Mars/Olympus']) assert.equal(Z.aLHeureDe(paris, z), paris)
  }
})

const jouer = (tz, { lang = 'fr', pays = null, perso = null } = {}, code) => {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', `import { loadTs } from './tests/loadTs.mjs'
const m = new Map(${JSON.stringify([...(perso ? [['nidoo.fuseau.maison', perso]] : []), ...(pays ? [['nidoo.pays', pays]] : [])])}); globalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }
globalThis.document = { documentElement: { lang: '${lang}' } }
const M = await loadTs('src/lib/ouEstLaMaison.ts', { paquets: ['@photostructure/tz-lookup'] })
${code}`], { env: { ...process.env, TZ: tz }, encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return JSON.parse(r.stdout.trim().split('\n').pop())
}
const donner = (tz, o, endroits, actuel) => jouer(tz, o, `console.log(JSON.stringify(await M.fuseauADonner(${JSON.stringify(endroits)}, ${JSON.stringify(actuel)}, new Date('2026-12-28T12:00Z'))))`)
const maison = (lat, lon) => [{ nom: 'Maison', lat, lon }], FORT = maison(14.6, -61.07), PARIS = maison(48.85, 2.35)

test('l’adresse « Maison » décide, d’où qu’on ouvre l’appli', () => {
  assert.deepEqual(donner('Asia/Bangkok', { perso: 'Asia/Bangkok' }, FORT, null), { zone: 'America/Martinique', demander: false })
  assert.deepEqual(donner('Europe/Paris', { perso: 'Europe/Paris' }, FORT, 'Europe/Paris'), { zone: 'America/Martinique', demander: true }) // on a déménagé
  assert.equal(donner('Europe/Paris', { perso: 'Europe/Paris' }, PARIS, 'Europe/Paris'), null)
  assert.equal(donner('Europe/Paris', {}, PARIS, 'Europe/Brussels'), null) // la même heure toute l'année : rien à dire
  assert.deepEqual(donner('Europe/Paris', {}, PARIS, 'Africa/Lagos'), { zone: 'Europe/Paris', demander: true }) // la même heure l'hiver seulement
})
test('sans adresse : là où le téléphone habite, une fois, et jamais le pays des vacances', () => {
  assert.deepEqual(donner('America/Martinique', { perso: 'America/Martinique', pays: 'MQ' }, [], null), { zone: 'America/Martinique', demander: false })
  assert.deepEqual(donner('America/Martinique', { perso: 'America/Martinique', pays: 'FR' }, [], null), { zone: 'America/Martinique', demander: false })
  assert.deepEqual(donner('Asia/Tokyo', { perso: 'Europe/Paris', pays: 'FR' }, [], null), { zone: 'Europe/Paris', demander: false }) // en voyage à Tokyo
  assert.equal(donner('Asia/Bangkok', { perso: 'Asia/Bangkok', pays: 'FR' }, [], null), null) // installée en vacances
  assert.deepEqual(donner('Asia/Seoul', { perso: 'Asia/Seoul', pays: 'FR', lang: 'en' }, [], null), { zone: 'Asia/Seoul', demander: false })
  assert.equal(donner('America/New_York', { perso: 'America/New_York' }, [], 'Europe/Paris'), null) // elle a déjà le sien
  assert.equal(donner('Europe/Paris', {}, [], null), null)
})
test('le mot mystère et l’avent changent à minuit à la maison', async () => {
  const lire = (tz, zone, quand) => {
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', `import { build } from 'esbuild'
const r = await build({ stdin: { contents: "export * as F from './src/lib/fuseau.ts'; export * as P from './src/lib/parties.ts'; export * as A from './src/lib/avent.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', packages: 'external', logLevel: 'silent' })
const { F, P, A } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'))
F.mettreFuseau(${JSON.stringify(zone)}, false)
const d = new Date('${quand}')
console.log(JSON.stringify([P.jourMaison(d), Math.round(P.msAvantMot(d) / 60000), A.aujourdhuiMaison(d).d]))`], { env: { ...process.env, TZ: tz }, encoding: 'utf8' })
    assert.equal(r.status, 0, r.stderr)
    return JSON.parse(r.stdout.trim().split('\n').pop())
  }
  // minuit et demi à Paris, 19 h 30 à Fort-de-France
  assert.deepEqual(lire('America/Martinique', 'America/Martinique', '2026-12-28T23:30:00Z'), ['2026-12-28', 270, 28])
  assert.deepEqual(lire('America/Martinique', null, '2026-12-28T23:30:00Z'), ['2026-12-29', 1410, 29])
  assert.deepEqual(lire('Asia/Tokyo', 'Europe/Paris', '2026-12-28T22:30:00Z'), ['2026-12-28', 30, 28])
  assert.deepEqual(lire('Europe/Paris', 'Mars/Olympus', '2026-12-28T22:30:00Z'), ['2026-12-28', 30, 28])
})
test('dans deux maisons Nidoo, chacune garde son heure ; dans une seule, rien ne change', () => {
  const dire = (zone, plusieurs) => { const r = spawnSync(process.execPath, ['--input-type=module', '-e', `import { loadTs } from './tests/loadTs.mjs'
globalThis.localStorage = { getItem: (k) => (k === 'nidoo.fuseau.maison' ? 'Europe/Paris' : null), setItem() {}, removeItem() {} }
const F = await loadTs('src/lib/fuseau.ts'); F.mettreFuseau(${JSON.stringify(zone)}, ${plusieurs})
console.log(JSON.stringify([F.fuseauMaison(), F.fuseauPerso(), F.ailleurs(new Date('2026-12-28T12:00Z'))?.maison ?? null, F.ailleurs(new Date('2026-12-28T12:00Z'), undefined, F.fuseauPerso())]))`], { env: { ...process.env, TZ: 'Europe/Paris' }, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout.trim()) }
  assert.deepEqual(dire('Africa/Casablanca', true), ['Africa/Casablanca', 'Europe/Paris', 'Africa/Casablanca', null])
  assert.deepEqual(dire('Africa/Casablanca', false), ['Europe/Paris', 'Europe/Paris', null, null])
  assert.deepEqual(dire(null, true), ['Europe/Paris', 'Europe/Paris', null, null])
})
