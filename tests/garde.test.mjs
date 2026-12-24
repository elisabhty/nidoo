import fs from 'node:fs'
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const G = await loadTs('src/lib/garde.ts')
const hiver = { nom: 'Vacances d’hiver', debut: '2027-02-06', fin: '2027-02-22' }
// Noé : une semaine sur deux, le vendredi ; le vendredi 5 février 2027 il va chez l'autre ; vacances moitié-moitié (zone C)
const base = G.calerCeSoir(G.rythmeDeDepart('2027-02-02'), '2027-02-02', 'a')
const g = { rythme: base, vacances: [hiver], echanges: [] }
const fev = (x) => Array.from({ length: 28 }, (_, i) => G.nuit(x, `2027-02-${String(i + 1).padStart(2, '0')}`)).join('')
const p = (x, du = '2027-02-01', au = '2027-02-28') => G.passages(x, du, au).map((q) => `${q.jour.slice(8)} ${q.de}${q.vers} ${q.heure} ${q.lieu} ${q.motif}`)

test('les jours : semaine, lundi, écart, jours qui n’existent pas', () => {
  assert.equal(G.jourSemaine('2027-02-01'), 0); assert.equal(G.jourSemaine('2027-02-07'), 6)
  assert.equal(G.lundiDe('2027-02-07'), '2027-02-01'); assert.equal(G.plus('2027-02-28', 1), '2027-03-01'); assert.equal(G.ecart('2027-03-27', '2027-03-29'), 2)
  assert.ok(!G.estJour('2027-02-30')); assert.ok(G.estJour('2028-02-29'))
})
test('février 2027 : le mois des maquettes, vacances coupées en deux', () => {
  assert.equal(fev(g), 'aaaa' + 'bbbbbbbb' + 'aaaaaaaa' + 'bbbbb' + 'aaa')
  assert.deepEqual(p(g), ['05 ab 18:00 ecole vacances', '13 ba 10:00 maison vacances', '21 ab 18:00 maison vacances', '26 ba 18:00 ecole rythme'])
})
test('l’an prochain, on inverse la première moitié ; un pont ne change rien', () => {
  const h28 = { nom: 'Hiver', debut: '2028-02-12', fin: '2028-02-28' }, x = { ...g, vacances: [h28] }
  assert.equal(G.nuit(x, '2028-02-14'), 'a'); assert.equal(G.nuit(x, '2028-02-24'), 'b')
  assert.equal(G.vacancesDuJour({ ...g, vacances: [{ nom: 'Pont', debut: '2027-05-06', fin: '2027-05-10' }] }, '2027-05-07'), null)
  assert.equal(G.vacancesDuJour({ ...g, rythme: { ...base, vacances: 'rythme' } }, '2027-02-10'), null)
})
test('chaque modèle : deux semaines, et l’équilibre promis', () => {
  const n = (c) => [...c].filter((x) => x === 'a').length
  for (let j = 0; j < 7; j++) { const c = G.cycleDe('semaine', { jour: j }); assert.equal(n(c), 7); assert.equal(G.jourDuPassage({ cycle: c }), j) }
  assert.equal(n(G.cycleDe('223')), 7); assert.equal(n(G.cycleDe('2255')), 7); assert.equal(G.jourDuPassage({ cycle: G.cycleDe('223') }), null)
  assert.equal(n(G.cycleDe('weekend')), 12); assert.equal(n(G.cycleDe('weekend', { mardi: true })), 10); assert.equal(n(G.cycleDe('weekend', { principal: 'b' })), 2)
  // le week-end de l'autre : vendredi et samedi soir, retour le dimanche (l'aperçu de Muse le posait un mercredi)
  const w = { rythme: { ...G.rythmeDeDepart('2027-01-04'), modele: 'weekend', cycle: G.cycleDe('weekend') }, vacances: [], echanges: [] }
  assert.deepEqual(p(w, '2027-01-04', '2027-01-17'), ['08 ab 18:00 ecole rythme', '10 ba 18:00 maison rythme'])
})
test('« ce soir, il dort chez… » cale tous les modèles, tous les soirs', () => {
  for (const m of ['semaine', '223', '2255']) for (let i = 0; i < 14; i++) for (const c of ['a', 'b']) {
    const j = G.plus('2027-01-04', i), r = G.calerCeSoir({ ...G.rythmeDeDepart('2027-01-04'), modele: m, cycle: G.cycleDe(m) }, j, c)
    assert.equal(G.nuit({ rythme: r, vacances: [], echanges: [] }, j), c, `${m} ${j} ${c}`)
  }
})
test('où il en est : les dodos, le jour du passage avant et après l’heure, la nuit', () => {
  const le = (j, h, m = 0) => G.ouEnEst(g, new Date(2027, 1, j, h, m))
  let e = le(2, 16, 40); assert.equal(e.ici, 'a'); assert.equal(e.dodos, 3); assert.equal(e.prochain.jour, '2027-02-05')
  e = le(5, 12); assert.equal(e.ici, 'a'); assert.equal(e.ceSoir, 'b'); assert.equal(e.dodos, 0); assert.equal(e.prochain.jour, '2027-02-05')
  e = le(5, 18, 30); assert.equal(e.ici, 'b'); assert.equal(e.dodos, 8); assert.equal(e.prochain.jour, '2027-02-13')
  e = le(6, 2); assert.equal(e.ici, 'b'); assert.equal(e.dodos, 8)
  e = le(10, 16, 40); assert.equal(e.ici, 'b'); assert.equal(e.dodos, 3)
})
test('échanger une nuit : ce qui bouge, et la nuit la plus simple à rendre', () => {
  const ech = { pour: 'a', prend: '2027-02-05', rend: '2027-02-13' }, x = { ...g, echanges: [ech] }
  assert.deepEqual(p(x), ['06 ab 10:00 maison echange', '14 ba 10:00 maison echange', '21 ab 18:00 maison vacances', '26 ba 18:00 ecole rythme'])
  assert.equal(G.trajetsEnPlus(g, ech, '2027-02-02'), 0)
  assert.equal(G.trajetsEnPlus(g, { ...ech, rend: '2027-02-17' }, '2027-02-02'), 2)
  const r = G.nuitsARendre(g, 'a', '2027-02-05', '2027-02-02'); assert.equal(r[0].jour, '2027-02-13'); assert.equal(r[0].trajets, 0); assert.equal(r.length, 3)
  assert.equal(new Set(r.map((y) => G.lundiDe(y.jour))).size, 3)
  assert.deepEqual(G.ceQuiBouge(g, ech).map((y) => [y.avant?.jour, y.apres?.jour]), [['2027-02-05', '2027-02-06'], ['2027-02-13', '2027-02-14']])
  assert.ok(G.nuitDemandable(g, 'a', '2027-02-05', '2027-02-02')); assert.ok(!G.nuitDemandable(g, 'a', '2027-02-03', '2027-02-02')); assert.ok(!G.nuitDemandable(x, 'b', '2027-02-05', '2027-02-02')); assert.ok(!G.nuitDemandable(g, 'a', '2027-02-01', '2027-02-02'))
  // rien en retour
  assert.deepEqual(p({ ...g, echanges: [{ pour: 'a', prend: '2027-02-24', rend: null }] }, '2027-02-22'), ['24 ba 18:00 ecole echange', '25 ab 18:00 ecole echange', '26 ba 18:00 ecole rythme'])
})
test('deux mille nuits au hasard : jamais deux passages de suite dans le même sens, jamais une nuit sans maison', () => {
  let s = 7; const h = (n) => (s = (s * 1103515245 + 12345) & 0x7fffffff) % n
  for (let k = 0; k < 40; k++) {
    const m = ['semaine', '223', '2255', 'weekend'][h(4)], r = { ...G.rythmeDeDepart(G.plus('2027-01-01', h(300))), modele: m, cycle: G.cycleDe(m, { jour: h(7), mardi: !h(2), principal: h(2) ? 'a' : 'b' }), premiere: h(2) ? 'a' : 'b' }
    const x = { rythme: r, vacances: [hiver, { nom: 'Été', debut: '2027-07-03', fin: '2027-09-01' }], echanges: [] }
    for (let e = 0; e < 5; e++) { const j = G.plus('2027-01-05', h(200)), pour = G.nuit(x, j) === 'a' ? 'b' : 'a', rend = G.nuitsARendre(x, pour, j, '2027-01-02')[0]?.jour ?? null; if (G.nuitDemandable(x, pour, j, '2027-01-02')) x.echanges.push({ pour, prend: j, rend }) }
    const l = G.passages(x, '2027-01-01', '2027-12-31'); for (let i = 1; i < l.length; i++) assert.equal(l[i].de, l[i - 1].vers)
    for (const e of x.echanges) { assert.equal(G.nuit(x, e.prend), e.pour); if (e.rend) assert.notEqual(G.nuit(x, e.rend), e.pour) }
  }
})
test('la phrase : ce que disent vraiment les parents', () => {
  const l = (t, n = 'Papa') => G.lirePhrase(t, n)
  assert.deepEqual(l('Une semaine sur deux, on change le vendredi après l’école. Les vacances, moitié chacun.'), { modele: 'semaine', jour: 4, lieu: 'ecole', heure: '16:30', vacances: 'moitie' })
  assert.deepEqual(l('semaine alternée, passage le dimanche soir à 18h'), { modele: 'semaine', jour: 6, heure: '18:00' })
  assert.deepEqual(l('1 semaine/2 du lundi au lundi, 8h30 à l’école'), { modele: 'semaine', jour: 0, lieu: 'ecole', heure: '08:30' })
  assert.deepEqual(l('un week-end sur deux chez papa et le mercredi, à 19 h 30'), { modele: 'weekend', mardi: true, heure: '19:30', principal: 'a' })
  assert.equal(l('il vit chez papa et un week-end sur deux chez moi').principal, 'b')
  assert.equal(l('on fait du 2-2-3').modele, '223'); assert.equal(l('deux deux cinq cinq').modele, '2255')
  assert.equal(l('garde alternée, cette semaine il est chez papa').ceSoir, 'b'); assert.equal(l('garde alternée, cette semaine il est chez moi').ceSoir, 'a')
  assert.equal(l('une semaine sur deux, les vacances comme d’habitude').vacances, 'rythme')
  assert.deepEqual(l('bonjour'), {})
  const r = G.appliquerPhrase(base, l('une semaine sur deux, on change le dimanche à 18h')); assert.equal(G.direPassages(r), 'Le dimanche à 18 h'); assert.equal(G.direRythme(r), 'Une semaine sur deux')
  assert.equal(G.direPassages(base), 'Le vendredi à 18 h, à l’école')
})
test('les mots des dates', () => {
  assert.equal(G.quand('2027-02-05', '2027-02-02'), 'vendredi'); assert.equal(G.quand('2027-02-03', '2027-02-02'), 'demain'); assert.equal(G.quand('2027-02-13', '2027-02-02'), 'samedi 13'); assert.equal(G.quand('2027-03-01', '2027-02-02'), 'le 1er mars')
  assert.equal(G.direJour('2027-02-01'), 'lundi 1er février'); assert.equal(G.direMois('2027-02-01'), 'Février 2027'); assert.equal(G.direHeure('16:30'), '16 h 30')
})
test('l’agenda : à l’heure de Paris, été comme hiver, rien de privé, des lignes de 75 octets', () => {
  assert.equal(G.heureUtc('2027-02-05', '18:00').toISOString(), '2027-02-05T17:00:00.000Z'); assert.equal(G.heureUtc('2027-07-05', '18:00').toISOString(), '2027-07-05T16:00:00.000Z'); assert.equal(G.heureUtc('2027-03-28', '10:00').toISOString(), '2027-03-28T08:00:00.000Z')
  const i = G.agendaIcs(g, { prenom: 'Noé', cote: 'b', id: 'x1', maintenant: new Date(2027, 1, 2, 9), lien: 'https://elisabhty.github.io/nidoo/enfant.html#' + 'k'.repeat(43) })
  assert.match(i, /^BEGIN:VCALENDAR\r\n/); assert.match(i, /DTSTART:20270205T170000Z/); assert.match(i, /SUMMARY:Noé arrive\r\nLOCATION:À l’école/); assert.match(i, /SUMMARY:Noé part/)
  for (const l of i.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75, l)
  assert.equal((i.match(/BEGIN:VEVENT/g) ?? []).length, (i.match(/END:VEVENT/g) ?? []).length)
  assert.equal(new Set(i.match(/UID:.*/g)).size, i.match(/UID:.*/g).length)
})

// ───── L'agenda auquel on s'abonne ─────
test('la fonction de l’agenda calcule comme l’appli : garde.ts est la même des deux côtés', () => {
  const lire = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8')
  assert.equal(lire('../supabase/functions/agenda-enfant/garde.ts'), lire('../src/lib/garde.ts'), 'cp src/lib/garde.ts supabase/functions/agenda-enfant/garde.ts')
})
test('le lien d’un enfant : collé, reçu par l’appli, incomplet', async () => {
  const { jetonDuLien, jetonValable, lienPage, adresseIphone, adresseGoogle, persoDe } = await loadTs('src/lib/deuxMaisons.ts')
  const j = '0be2766f6f87618b0e962f86ba95eb663746a0df369d68532337322441572a91'
  assert.equal(jetonDuLien(lienPage(j)), j)
  assert.equal(jetonDuLien(`Voici le lien de Noé : ${lienPage(j)}`), j)
  assert.equal(jetonDuLien(`#${j.slice(0, 60)}`), null)
  assert.equal(jetonDuLien(`#${j}ab`), null)
  assert.equal(jetonValable(j.toUpperCase()), false)
  assert.match(adresseIphone(j), /^webcal:\/\/.+\?a=[0-9a-f]{64}$/)
  assert.match(adresseGoogle(j), /cid=webcal%3A/)
  assert.ok(persoDe('Papa') && persoDe('maman') && !persoDe('Karim'))
})
test('les mots de « Deux maisons » : il, elle, un bébé, plusieurs enfants, les nuits', async () => {
  const M = await loadTs('src/lib/deuxMots.ts')
  const { PERSOS } = await loadTs('src/lib/persos.ts')
  const net = (s) => s.replace(/\u2060/g, '').replace(/\u00a0/g, ' ')
  const f = (prenom, g) => ({ prenom, avatar: `perso:f1.l0.a2.v0.k${PERSOS.findIndex((p) => p.g === g) + 1}` })
  const noe = f('Noé', 'garcon'), zoe = f('Zoé', 'fille'), lou = f('Lou', 'bebe')
  assert.deepEqual([noe, zoe, lou].map(M.pronom), ['il', 'elle', null])
  assert.equal(M.Sujet([noe]), 'Il'); assert.equal(M.Sujet([zoe]), 'Elle'); assert.equal(M.Sujet([lou]), 'Lou')
  assert.equal(M.Sujet([noe, zoe]), 'Ils'); assert.equal(M.Sujet([zoe, zoe]), 'Elles')
  assert.equal(net(`${zoe.prenom} ${M.inverse(zoe, 'partage')} son temps`), 'Zoé partage-t-elle son temps'); assert.equal(M.inverse(lou, 'partage'), 'partage')
  assert.equal(M.direNuits(11, true), 'Encore 11 nuits chez toi'); assert.equal(M.direNuits(9, false), 'Encore 9 nuits avant son retour'); assert.equal(M.direNuits(1, false, true), 'Plus qu’une nuit avant leur retour'); assert.equal(M.direNuits(0, true), 'C’est aujourd’hui')
  assert.equal(net(M.direQuand({ jour: '2027-02-13', heure: '10:00' }, '2027-02-02')), 'samedi 13 février à 10 h'); assert.equal(net(M.direQuand({ jour: '2027-02-03', heure: '18:00' }, '2027-02-02')), 'demain à 18 h')
})
test('la phrase donnée en exemple est comprise', () => {
  const l = G.lirePhrase('Noé passe une semaine chez chacun de nous et change de maison le vendredi après l’école.', 'Papa')
  assert.equal(l.modele, 'semaine'); assert.equal(l.jour, 4); assert.equal(l.lieu, 'ecole'); assert.equal(l.ceSoir, undefined)
})
