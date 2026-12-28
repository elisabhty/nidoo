import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { loadTs } from './loadTs.mjs'

// En voyage (Elisa, 26 déc. : « si la personne est en vacances en Thaïlande, est-ce que ça suit ? »)
const F = await loadTs('src/lib/fuseau.ts')
const { inchange, trace, versEvenement, comparer } = await loadTs('src/lib/agendaRegles.ts')
const { conflitsAgenda } = await loadTs('src/lib/conflitsAgenda.ts')

test('une heure écrite dans un fuseau devient le bon instant, au changement d’heure compris', () => {
  assert.equal(F.instantA('2027-01-05', '10:00', 'Europe/Paris').toISOString(), '2027-01-05T09:00:00.000Z')
  assert.equal(F.instantA('2027-07-05', '10:00', 'Europe/Paris').toISOString(), '2027-07-05T08:00:00.000Z')
  assert.equal(F.instantA('2027-01-05', '10:00', 'Asia/Bangkok').toISOString(), '2027-01-05T03:00:00.000Z')
  assert.equal(F.instantA('2027-03-28', '03:30', 'Europe/Paris').toISOString(), '2027-03-28T01:30:00.000Z')
  assert.equal(F.instantA('2027-01-05', '23:55', 'Asia/Tokyo').toISOString(), '2027-01-05T14:55:00.000Z')
  assert.ok(Number.isNaN(F.instantA('', '10:00', 'Europe/Paris').getTime()))
})

test('la maison se trouve par son adresse, du bon côté de la frontière', async () => {
  const M = await loadTs('src/lib/ouEstLaMaison.ts', { paquets: ['@photostructure/tz-lookup'] }), quand = new Date('2026-12-26T12:00Z')
  const villes = {
    'Europe/Paris': { 'Corbeil-Essonnes': [48.61, 2.48], Brest: [48.39, -4.49], Calais: [50.95, 1.86], Cherbourg: [49.64, -1.62], Strasbourg: [48.58, 7.75], Lille: [50.63, 3.06], Hendaye: [43.36, -1.77], Menton: [43.77, 7.5], Bastia: [42.7, 9.45] },
    'Europe/Madrid': { Vigo: [42.24, -8.72], Badajoz: [38.88, -6.97] }, 'Asia/Kolkata': { Delhi: [28.61, 77.21], Mumbai: [19.08, 72.88] }, 'America/Chicago': { Nashville: [36.16, -86.78] }, 'America/Los_Angeles': { 'San Diego': [32.72, -117.16] },
    'America/Denver': { 'El Paso': [31.76, -106.49] }, 'America/Vancouver': { Vancouver: [49.28, -123.12] }, 'Europe/London': { Belfast: [54.6, -5.93] }, 'Africa/Dakar': { Dakar: [14.69, -17.45] }, 'Asia/Singapore': { Singapour: [1.35, 103.82] },
    'America/Martinique': { 'Fort-de-France': [14.6, -61.07] }, 'America/Cayenne': { Cayenne: [4.94, -52.33] }, 'Pacific/Noumea': { Nouméa: [-22.27, 166.44] }, 'Pacific/Tahiti': { Papeete: [-17.54, -149.57] }, 'Indian/Reunion': { 'Saint-Denis': [-20.88, 55.45] },
  }
  for (const [zone, l] of Object.entries(villes)) for (const [v, [lat, lon]] of Object.entries(l)) for (const d of [quand, new Date('2027-07-01T12:00Z')]) assert.equal(F.decalage(await M.fuseauDe({ lat, lon }), d), F.decalage(zone, d), v)
  assert.equal(await M.fuseauDe({ lat: 34.68, lon: -1.91 }), 'Africa/Casablanca') // Oujda, à dix kilomètres de l'Algérie
  assert.equal(M.fuseauPres({ lat: 48.39, lon: -4.49 }), 'Europe/Guernsey') // ce que faisait la ville la plus proche
  assert.equal(F.decalage('Pas/UnFuseau', new Date()), null)
})

test('le nom des villes et des îles se lit bien', () => {
  assert.equal(F.aVille('Asia/Bangkok'), 'à Bangkok')
  assert.equal(F.aVille('America/Martinique'), 'en Martinique')
  assert.equal(F.aVille('Indian/Reunion'), 'à La Réunion')
  assert.equal(F.aVille('Africa/Cairo'), 'au Caire')
  assert.equal(F.villeDe('America/New_York'), 'New York')
  assert.equal(F.villeDe('America/Argentina/Buenos_Aires'), 'Buenos Aires')
})

// Chaque ligne est jouée dans un vrai fuseau de téléphone (TZ) : ce qu'on y lit d'une journée notée ailleurs.
const depuis = (tz, code) => {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', `import { loadTs } from './tests/loadTs.mjs'\nconst F = await loadTs('src/lib/fuseau.ts')\nconst B = await loadTs('src/lib/agendaRegles.ts')\n${code}`], { env: { ...process.env, TZ: tz }, encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return JSON.parse(r.stdout.trim().split('\n').pop())
}
test('une journée entière garde son jour, d’où qu’on la note et d’où qu’on la lise', () => {
  // le 27 décembre, noté à 9 h dans chaque fuseau (et à minuit à Paris, venu du calendrier de l'iPhone)
  const notes = { 'Europe/Paris': '2026-12-27T08:00:00.000Z', 'Europe/Paris minuit': '2026-12-26T23:00:00.000Z', 'Asia/Bangkok': '2026-12-27T02:00:00.000Z', 'America/Montreal': '2026-12-27T14:00:00.000Z', 'Asia/Tokyo': '2026-12-27T00:00:00.000Z', 'Pacific/Tahiti': '2026-12-27T19:00:00.000Z', 'Pacific/Noumea': '2026-12-26T22:00:00.000Z', 'America/Martinique': '2026-12-27T13:00:00.000Z', 'Indian/Reunion': '2026-12-27T05:00:00.000Z' }
  for (const tz of ['Europe/Paris', 'Asia/Bangkok', 'America/Montreal', 'America/Martinique', 'Asia/Tokyo', 'Pacific/Tahiti', 'Pacific/Noumea', 'Asia/Kolkata', 'Indian/Reunion', 'America/Los_Angeles']) {
    const lus = depuis(tz, `const o = {}; for (const [k, iso] of Object.entries(${JSON.stringify(notes)})) { const d = new Date(F.auVraiJour({ starts_at: iso, all_day: true }).starts_at); o[k] = d.getDate() + '/' + (d.getMonth() + 1) }\nconsole.log(JSON.stringify(o))`)
    for (const [k, v] of Object.entries(lus)) {
      // 9 h à Fort-de-France, c'est exactement minuit à Nouméa : rien ne les distingue, on croit le téléphone de Nouméa
      if (k === 'America/Martinique' && tz === 'Pacific/Noumea') continue
      assert.equal(v, '27/12', `noté : ${k}, lu : ${tz}`)
    }
  }
  // à la maison, rien n'est réécrit
  assert.deepEqual(depuis('Europe/Paris', `const e = { starts_at: '2026-12-27T08:00:00.000Z', all_day: true }, h = { starts_at: '2026-12-27T19:00:00.000Z', all_day: false }\nconsole.log(JSON.stringify([F.auVraiJour(e) === e, F.auVraiJour(h) === h]))`), [true, true])
})

test('loin de la maison, l’heure de la maison se lit à côté ; à la même heure qu’elle, rien', () => {
  const avec = (tz, maison, code) => depuis(tz, `globalThis.localStorage = { getItem: (k) => (k === 'nidoo.fuseau.maison' ? '${maison}' : null), setItem() {}, removeItem() {} }\n${code}`)
  const dit = (tz, maison, iso) => avec(tz, maison, `console.log(JSON.stringify(F.aussiMaison(new Date('${iso}')).replace(/\\u00a0/g, ' ')))`)
  assert.equal(dit('Asia/Bangkok', 'Europe/Paris', '2026-12-28T13:00:00Z'), ' (14h00 à Paris)')
  assert.equal(dit('Asia/Bangkok', 'Europe/Paris', '2026-12-28T18:00:00Z'), ' (19h00 la veille à Paris)') // 1 h du matin à Bangkok
  assert.equal(dit('America/Montreal', 'Europe/Paris', '2026-12-29T00:00:00Z'), ' (1h00 le lendemain à Paris)')
  assert.equal(dit('Europe/Paris', 'Europe/Paris', '2026-12-28T13:00:00Z'), '')
  assert.equal(dit('Europe/Madrid', 'Europe/Paris', '2026-12-28T13:00:00Z'), '')
  assert.equal(avec('Europe/Madrid', 'Europe/Paris', 'console.log(JSON.stringify(F.ailleurs()))'), null)
  assert.deepEqual(avec('Asia/Bangkok', 'Europe/Paris', 'console.log(JSON.stringify(F.ailleurs()))'), { ici: 'Asia/Bangkok', maison: 'Europe/Paris' })
})

test('en voyage, une journée du calendrier de l’iPhone relue à minuit d’ici n’est pas un changement', () => {
  const paris = { cle: 'a', titre: 'Vacances | été', debut: Date.parse('2026-12-26T23:00Z'), fin: Date.parse('2026-12-27T23:00Z'), journee: true, lieu: '' }
  const bangkok = { ...paris, debut: Date.parse('2026-12-26T17:00Z'), fin: Date.parse('2026-12-27T17:00Z') }
  assert.equal(inchange(trace(paris), bangkok), true)
  assert.equal(inchange(trace(bangkok), paris), true)
  assert.equal(inchange(trace(paris), { ...paris, titre: 'Noël' }), false)
  assert.equal(inchange(trace(paris), { ...paris, debut: paris.debut + 86400000, fin: paris.fin + 86400000 }), false)
  assert.equal(inchange(trace(paris), { ...paris, fin: paris.fin + 86400000 }), false)
  // un rendez-vous qui a une heure : le moindre décalage compte
  const rdv = { ...paris, journee: false }
  assert.equal(inchange(trace(rdv), { ...rdv, debut: rdv.debut + 60000 }), false)
  const r = comparer([bangkok], { a: { id: 'x', trace: trace(paris) } }, [{ id: 'x', title: paris.titre, starts_at: '2026-12-26T23:00:00.000Z', repete: null, all_day: true }])
  assert.deepEqual([r.ajouter.length, r.changer.length, r.retirer.length], [0, 0, 0])
})
test('une journée du calendrier est rangée à 9 h, et se relie à celle déjà notée ce jour-là', () => {
  const debut = new Date(2026, 11, 27).getTime(), r = { cle: 'b', titre: 'Anniversaire de Léo', debut, fin: debut + 86400000, journee: true }
  assert.equal(new Date(versEvenement(r).starts_at).getHours(), 9)
  const { ajouter, suite } = comparer([r], {}, [{ id: 'y', title: 'anniversaire de Léo', starts_at: new Date(2026, 11, 27, 9).toISOString(), repete: null, all_day: true }])
  assert.equal(ajouter.length, 0)
  assert.equal(suite.b.id, 'y')
})

test('l’école est à l’heure de la maison : 10 h à Bangkok ne tombe pas sur le cours de 9 h', () => {
  const cours = [{ member_id: 'lea', debut: '09:00', fin: '11:00', annule: false, titre: 'Français' }]
  const membres = [{ id: 'lea', display_name: 'Léa' }], debut = new Date(2027, 0, 5, 10)
  const d = { debut, participants: ['lea'], kind: 'rdv', repete: null }
  assert.ok(conflitsAgenda(d, [], membres, 'moi', () => cours))
  assert.equal(conflitsAgenda(d, [], membres, 'moi', () => cours, { lire: (x) => new Date(x.getTime() - 6 * 3600000), ou: 'à Paris' }), null)
  // et l'inverse : 16 h là-bas, c'est 10 h en classe
  const c = conflitsAgenda({ ...d, debut: new Date(2027, 0, 5, 16) }, [], membres, 'moi', () => cours, { lire: (x) => new Date(x.getTime() - 6 * 3600000), ou: 'à Paris' })
  assert.deepEqual(c.details, ['9h – 11h à Paris · Français'])
})

// « Quand on ajoute un événement, que nous on est à Bangkok, est-ce que les personnes à Paris voient à quelle heure aussi ? »
const loinDe = (tz, maison, code) => depuis(tz, `globalThis.localStorage = { getItem: (k) => (k === 'nidoo.fuseau.maison' ? '${maison}' : null), setItem() {}, removeItem() {} }\nconst U = await loadTs('src/lib/util.ts')\n${code}`)
test('chacun lit son heure, et celle de là où l’événement a été noté', () => {
  const lu = (tz, maison, de, iso = '2026-12-28T13:00:00Z') => loinDe(tz, maison, `const d = new Date('${iso}')\nconsole.log(JSON.stringify((U.timeLabel(d) + F.aussiMaison(d, ${JSON.stringify(de)})).replace(/\\u00a0/g, ' ')))`)
  // le restaurant noté à Bangkok
  assert.equal(lu('Asia/Bangkok', 'Europe/Paris', 'Asia/Bangkok'), '20h00 (14h00 à Paris)')
  assert.equal(lu('Europe/Paris', 'Europe/Paris', 'Asia/Bangkok'), '14h00 (20h00 à Bangkok)')
  assert.equal(lu('America/Martinique', 'America/Martinique', 'Asia/Bangkok'), '9h00 (20h00 à Bangkok)')
  // le dentiste noté à Paris
  assert.equal(lu('Europe/Paris', 'Europe/Paris', 'Europe/Paris'), '14h00')
  assert.equal(lu('Asia/Bangkok', 'Europe/Paris', 'Europe/Paris'), '20h00 (14h00 à Paris)')
  // trois endroits ; deux qui ont la même heure n'en font qu'un ; un fuseau inconnu ne se dit pas
  assert.equal(lu('Asia/Bangkok', 'Europe/Paris', 'Asia/Tokyo'), '20h00 (14h00 à Paris, 22h00 à Tokyo)')
  assert.equal(lu('Asia/Bangkok', 'Europe/Paris', 'Europe/Madrid'), '20h00 (14h00 à Paris)')
  assert.equal(lu('Europe/Paris', 'Europe/Paris', 'Nulle/Part'), '14h00')
})

test('ce qui revient garde son heure là où il a été noté, été comme hiver', () => {
  const judo = { starts_at: '2026-12-30T13:00:00.000Z', yearly: false, weekly: true, repete: 'semaine', all_day: false }
  const fois = (tz, maison, e, jour) => loinDe(tz, maison, `const [a, m, j] = [${jour}]; const d = U.occursOn(${JSON.stringify(e)}, new Date(a, m - 1, j, 12)); console.log(JSON.stringify(d ? [d.toISOString(), U.timeLabel(d) + F.aussiMaison(d, ${JSON.stringify(e.fuseau ?? null)}).replace(/\\u00a0/g, ' ')] : null))`)
  // le judo de 14 h à Paris, un mercredi d'avril (heure d'été) : le même instant sur les deux téléphones
  assert.deepEqual(fois('Europe/Paris', 'Europe/Paris', judo, '2027, 4, 14'), ['2027-04-14T12:00:00.000Z', '14h00'])
  assert.deepEqual(fois('Asia/Bangkok', 'Europe/Paris', judo, '2027, 4, 14'), ['2027-04-14T12:00:00.000Z', '19h00 (14h00 à Paris)'])
  // le yoga de 8 h à Bangkok, vu de Paris
  const yoga = { ...judo, starts_at: '2026-12-31T01:00:00.000Z', fuseau: 'Asia/Bangkok' }
  assert.deepEqual(fois('Europe/Paris', 'Europe/Paris', yoga, '2027, 4, 15'), ['2027-04-15T01:00:00.000Z', '3h00 (8h00 à Bangkok)'])
  assert.deepEqual(fois('Asia/Bangkok', 'Europe/Paris', yoga, '2027, 4, 15'), ['2027-04-15T01:00:00.000Z', '8h00 (3h00 à Paris)'])
  // une soirée à Paris tombe le lendemain à Bangkok : le jeudi, pas le mercredi
  const diner = { ...judo, starts_at: '2026-12-30T19:30:00.000Z' }
  assert.equal(fois('Asia/Bangkok', 'Europe/Paris', diner, '2027, 1, 6'), null)
  assert.deepEqual(fois('Asia/Bangkok', 'Europe/Paris', diner, '2027, 1, 7'), ['2027-01-06T19:30:00.000Z', '2h30 (20h30 la veille à Paris)'])
  // chaque jour, toutes les deux semaines, chaque mois, chaque année : une fois au bon jour, jamais deux
  for (const repete of ['jour', '2semaines', 'mois', 'annee']) {
    const vus = (tz) => loinDe(tz, 'Europe/Paris', `const e = ${JSON.stringify({ ...diner, weekly: false, repete })}; const l = []; for (let k = 0; k < 400; k++) { const d = U.occursOn(e, new Date(2026, 11, 28 + k, 12)); if (d) l.push(d.toISOString()) } console.log(JSON.stringify(l))`)
    const paris = vus('Europe/Paris'), bangkok = vus('Asia/Bangkok'), montreal = vus('America/Montreal')
    assert.ok(paris.length > 0)
    for (const l of [bangkok, montreal]) {
      assert.equal(new Set(l).size, l.length, repete)
      assert.deepEqual(l.filter((x) => paris.includes(x)).length >= paris.length - 1, true, repete)
      assert.ok(l.every((x) => paris.includes(x) || x > paris.at(-1) || x < paris[0]), `${repete} : ${l.filter((x) => !paris.includes(x)).slice(0, 3)}`)
    }
  }
})
