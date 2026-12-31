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
  assert.deepEqual(l('Une semaine sur deux, on change le vendredi après l’école. Les vacances, moitié chacun.'), { modele: 'semaine', jour: 4, lieu: 'ecole', heure: '16:30', heureSupposee: true, vacances: 'moitie' })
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
  assert.equal(M.direNuits(11, true), 'Encore 11 nuits ensemble'); assert.equal(M.direNuits(9, false), 'Encore 9 nuits avant son retour'); assert.equal(M.direNuits(1, false, true), 'Plus qu’une nuit avant leur retour'); assert.equal(M.direNuits(0, true), 'C’est aujourd’hui')
  assert.equal(net(M.direQuand({ jour: '2027-02-13', heure: '10:00' }, '2027-02-02')), 'samedi 13 février à 10 h'); assert.equal(net(M.direQuand({ jour: '2027-02-03', heure: '18:00' }, '2027-02-02')), 'demain à 18 h')
})
test('la phrase donnée en exemple est comprise', () => {
  const l = G.lirePhrase('Noé passe une semaine chez chacun de nous. On se relaie le vendredi à 18 h, à la sortie de l’école.', 'Papa')
  assert.equal(l.heure, '18:00'); assert.equal(l.heureSupposee, undefined); assert.equal(l.modele, 'semaine'); assert.equal(l.jour, 4); assert.equal(l.lieu, 'ecole'); assert.equal(l.ceSoir, undefined)
})

// ───── La relecture du film (Elisa, 24 déc.) ─────
test('un week-end sur deux, et un soir au choix : lequel, chaque semaine ou une sur deux', () => {
  const c = (o) => G.cycleDe('weekend', o)
  assert.equal(c({ nuit: 1 }), c({ mardi: true })); assert.deepEqual(G.soirEnPlus(c({ nuit: 3, chaque: false })), { nuit: 3, chaque: false })
  for (const principal of ['a', 'b']) for (const nuit of [0, 1, 2, 3]) for (const chaque of [true, false]) assert.deepEqual(G.soirEnPlus(c({ principal, nuit, chaque })), { nuit, chaque })
  assert.equal(G.soirEnPlus(c({})), null)
  assert.equal(G.direRythme({ modele: 'weekend', cycle: c({ nuit: 2 }) }), 'Un week-end sur deux, et le mercredi soir'); assert.equal(G.direRythme({ modele: 'weekend', cycle: c({ nuit: 3, chaque: false }) }), 'Un week-end sur deux, et un jeudi soir sur deux')
  const r = G.appliquerPhrase(base, G.lirePhrase('un week-end sur deux chez papa et le jeudi soir', 'Papa')); assert.deepEqual(G.soirEnPlus(r.cycle), { nuit: 3, chaque: true })
})
test('les vacances : deux moitiés comptées, même impaires, et le bon côté l’année d’après', () => {
  const v = { nom: 'Vacances', debut: '2027-02-06', fin: '2027-02-22' }, x = (vac, o = {}) => ({ rythme: { ...G.rythmeDeDepart('2027-02-02', { premiere: 'a' }), ...o }, vacances: [vac], echanges: [] })
  assert.deepEqual(G.moities(x(v), v), { premiere: 'a', du: '2027-02-05', nuits: [8, 8], milieu: '2027-02-13', reprise: '2027-02-21' })
  const w = { ...v, fin: '2027-02-23' }, m = G.moities(x(w), w); assert.deepEqual(m.nuits, [8, 9])
  let n = 0; for (let j = m.du; j < m.reprise; j = G.plus(j, 1)) n += G.nuit(x(w), j) === 'a' ? 1 : 0; assert.equal(n, 8)
  assert.equal(G.moities(x(v, { vacances: 'rythme' }), v), null)
  const r = G.cetteAnnee(G.rythmeDeDepart('2027-02-02', { premiere: 'a' }), '2027-10-02'); assert.equal(r.annee, 2027); assert.equal(r.premiere, 'b')
})
test('deux propositions : ce qui change, vu de chacun', async () => {
  const M = await loadTs('src/lib/deuxMots.ts'), net = (s) => s.replace(/\u00a0/g, ' '), v = { moi: 'a', autre: 'Papa' }, auj = '2027-02-02'
  const un = { ...G.rythmeDeDepart(auj, { premiere: 'a' }), zone: 'C' }, dim = { ...un, cycle: G.cycleDe('semaine', { jour: 6 }) }
  const l = M.differences(un, dim, v, auj); assert.deepEqual(l.map((x) => [x.quoi, net(x.avant), net(x.apres)]), [['jour', 'Vendredi à 18 h', 'Dimanche à 18 h'], ['lieu', 'À l’école', 'À préciser']])
  assert.equal(M.direEcarts(l, 'Papa'), 'Papa propose de changer le jour')
  assert.deepEqual(M.differences(un, un, v, auj), []); assert.deepEqual(M.differences(un, { ...un, ref: G.plus(un.ref, 14) }, v, auj), [])
  assert.deepEqual(M.differences(un, { ...un, ref: G.plus(un.ref, 7) }, v, auj).map((x) => [x.quoi, x.avant, x.apres]), [['depart', 'Chez toi', 'Chez Papa']].map((x) => [x[0], G.nuit({ rythme: { ...un, vacances: 'rythme' }, vacances: [], echanges: [] }, auj) === 'a' ? x[1] : x[2], G.nuit({ rythme: { ...un, vacances: 'rythme' }, vacances: [], echanges: [] }, auj) === 'a' ? x[2] : x[1]]))
  assert.equal(M.differences(un, { ...un, heure: '16:30' }, v, auj)[0].quoi, 'heure'); assert.equal(M.differences(un, { ...un, lieu: 'maison', ou: 'b' }, v, auj)[0].apres, 'Chez Papa')
  assert.equal(M.differences(un, { ...un, lieu: 'maison', ou: 'b' }, { moi: 'b', autre: 'Maman' }, auj)[0].apres, 'Chez toi')
  assert.equal(M.direEcarts(M.differences(un, { ...un, vacances: 'rythme', heure: '19:00' }, v, auj), 'Papa'), 'Papa propose quelques changements')
})
test('les mots d’une nuit, d’un lieu, d’un jour touché', async () => {
  const M = await loadTs('src/lib/deuxMots.ts'), net = (s) => s.replace(/\u00a0/g, ' '), v = { moi: 'a', autre: 'Papa' }
  assert.equal(M.direNuit('2027-02-06'), 'du 6 au 7 février'); assert.equal(M.direNuit('2027-02-28'), 'du 28 février au 1er mars')
  assert.equal(net(M.direAttente(58, false)), 'Départ dans 58 min'); assert.equal(net(M.direAttente(120, true)), 'Arrivée dans 2 h'); assert.equal(M.direAttente(0, true), 'C’est maintenant')
  assert.equal(net(M.direChangements(2)), '2 relais en plus'); assert.equal(net(M.direChangements(-1)), '1 relais en moins'); assert.equal(net(M.direChangements(0)), 'aucun relais en plus')
  assert.equal(M.direLieu({ ou: 'b' }, 'maison', v), 'chez Papa'); assert.equal(M.direLieu({ ou: 'b' }, 'maison', { moi: 'b', autre: 'Maman' }), 'chez toi'); assert.equal(M.direLieu({ ou: 'autre', adresse: ' devant la gare ' }, 'maison', v), 'devant la gare'); assert.equal(M.direLieu({}, 'maison', v), '')
  assert.equal(net(M.direHabitude({ ...base }, v)), 'Le vendredi à 18 h, à l’école'); assert.equal(net(M.direPlanning(base)), 'une semaine sur deux, le vendredi à 18 h')
  assert.doesNotMatch(M.direPlanning({ ...base, heure: '16:30' }), /à 16|16 h|h 30/, 'l’heure ne se coupe pas en fin de ligne')
  for (const modele of ['semaine', 'weekend', '2255', '223', 'perso']) for (const moi of ['a', 'b']) { const t = M.expliquer({ ...base, modele, cycle: G.cycleDe(modele === 'perso' ? 'semaine' : modele) }, { moi, autre: 'Papa' }, 'Noé'); assert.match(t, /^[A-ZÀ-Ü].*\.$/, t); assert.doesNotMatch(t, /undefined|\d-\d/, t) }
})
test('l’historique : une autre date proposée répond à la demande ; un refus simple reste un refus', async () => {
  const D = await loadTs('src/lib/deuxMaisons.ts'), t = (m) => new Date(Date.UTC(2027, 1, 3, 17, m)).toISOString()
  const l = [{ id: '3', par: 'a', genre: 'echange', contenu: { prend: 'x' }, etat: 'non', created_at: t(50), repondu_at: t(55) }, { id: '2', par: 'b', genre: 'echange', contenu: { prend: 'y' }, etat: 'oui', created_at: t(34), repondu_at: t(35) }, { id: '1', par: 'a', genre: 'echange', contenu: { prend: 'z' }, etat: 'non', created_at: t(33), repondu_at: t(34) }]
  assert.equal(D.remplaceePar(l, l[2])?.id, '2'); assert.equal(D.enReponseA(l, l[1])?.id, '1'); assert.equal(D.remplaceePar(l, l[0]), undefined); assert.equal(D.enReponseA(l, l[0]), undefined)
})

test('le code de vérification : trois chiffres, les mêmes des deux côtés, différents d’un appareil à l’autre', async () => {
  const { codeAcces, direCode, cleNidoo } = await loadTs('src/lib/codeAcces.ts'), j = '0be2766f6f87618b0e962f86ba95eb663746a0df369d68532337322441572a91'
  assert.equal(codeAcces('c'.repeat(43), j), codeAcces('c'.repeat(43), j)); assert.equal(direCode('427'), '4 2 7'); assert.match(cleNidoo('x'), /^nidoo-/)
  // 4 000 appareils : toujours entre 100 et 999, et bien répartis
  const vus = new Map(), h = (n) => [...Array(48)].map((_, i) => ((n * 2654435761 + i * 40503 * (n + 7)) >>> (i % 13)) % 16).map((x) => x.toString(16)).join('')
  for (let n = 1; n <= 4000; n++) { const c = codeAcces(h(n), j); assert.match(c, /^[1-9]\d\d$/); vus.set(c, (vus.get(c) ?? 0) + 1) }
  assert.ok(vus.size > 800, `${vus.size} codes`); assert.ok(Math.max(...vus.values()) < 25, `au plus ${Math.max(...vus.values())}`)
})

test('deux téléphones attendent : le premier reste affiché, dans quelque ordre que la base les donne', async () => {
  const { aConfirmer } = await loadTs('src/lib/deuxMaisons.ts'), a = (id, h, etat = 'attend') => ({ id, etat, cree: `2027-02-02T${h}:00Z` })
  for (const appareils of [[a('b', '17:05'), a('a', '16:40')], [a('a', '16:40'), a('b', '17:05')]]) assert.equal(aConfirmer({ decide: true, appareils }).id, 'a')
  assert.equal(aConfirmer({ decide: true, appareils: [a('b', '17:05'), a('a', '16:40', 'non')] }).id, 'b'); assert.equal(aConfirmer({ decide: false, appareils: [a('a', '16:40')] }), undefined)
})

test('la démo : seuls les deux parents décident ; un proche de la maison ne voit le planning que si on le lui montre, sans lien, ni demandes, ni code', async () => {
  const garde = new Map(); globalThis.localStorage = { getItem: (k) => garde.get(k) ?? null, setItem: (k, v) => void garde.set(k, String(v)), removeItem: (k) => void garde.delete(k) }
  try {
    const { demoRelier, demoListe, demoRejoindre, demoAgir } = await loadTs('src/lib/deuxDemo.ts'), noe = { prenom: 'Noé', avatar: 'x', color: 'rose' }
    const id = demoRelier('fa', 'noe', noe, 'Maman', 'Papa', undefined, () => 'jamais', 'maman'), vu = (qui) => demoListe('fa', () => noe, qui)[0]
    const j = vu('maman').jeton; assert.equal(vu('maman').decide, true); assert.equal(demoRejoindre(j, 'fb', 'papa', { [id]: 'noe-b' }), 'attend')
    assert.match(vu('maman').appareils[0].code, /^[1-9]\d\d$/)
    assert.equal(vu('papi').rythme, undefined); assert.equal(vu('papi').partage, 'prive'); demoAgir(id, 'fa', 'montrer', { oui: true }, () => 'jamais')
    const papi = vu('papi'); assert.equal(papi.decide, false); for (const k of ['jeton', 'appareils']) assert.equal(papi[k], undefined, k); assert.deepEqual(papi.demandes, []); assert.equal(papi.agenda, null)
    demoAgir(id, 'fa', 'confirmer', { appareil: vu('maman').appareils[0].id, oui: true }, () => 'jamais')
    assert.equal(demoListe('fb', () => noe, 'papa')[0].decide, true); assert.equal(demoListe('fb', () => noe, 'julie')[0].decide, false)
  } finally { delete globalThis.localStorage }
})

test('un jour férié, l’école est fermée : le relais n’y est pas (25 déc.)', async () => {
  const G = await loadTs('src/lib/garde.ts')
  for (const j of ['2026-12-25', '2027-01-01', '2027-03-29', '2027-05-01', '2027-05-06', '2027-05-08', '2027-05-17', '2027-07-14', '2026-11-11', '2028-04-17', '2028-05-25', '2028-06-05', '2024-04-01']) assert.ok(G.ferie(j), j)
  for (const j of ['2027-03-28', '2027-03-30', '2027-05-07', '2027-05-16', '2027-01-02', '2026-12-24', '2028-04-16']) assert.ok(!G.ferie(j), j)
  // relais le lundi : à l'école, sauf le lundi de Pâques et le lundi de Pentecôte, même sans connaître les vacances
  const r = { modele: 'semaine', cycle: G.cycleDe('semaine', { jour: 0 }), ref: '2027-01-04', heure: '16:30', lieu: 'ecole', vacances: 'rythme', premiere: 'a', annee: 2026 }
  const l = G.passages({ rythme: r, vacances: [], echanges: [] }, '2027-03-15', '2027-05-24')
  assert.deepEqual(l.filter((p) => p.lieu !== 'ecole').map((p) => p.jour), ['2027-03-29', '2027-05-17'])
  assert.ok(l.every((p) => p.heure === '16:30'))
})

test('dictée de garde : une négation ne crée ni vacances partagées ni nuit supplémentaire', () => {
  for (const phrase of ['sans partager les vacances','pas de partage des vacances','vacances non partagées']) {
    assert.equal(G.lirePhrase('Une semaine sur deux, '+phrase).vacances,'rythme')
  }
  assert.equal(G.lirePhrase('Un week-end sur deux chez Papa sans mardi soir','Papa').mardi,false)
  const autre = G.lirePhrase('Un week-end sur deux chez Papa sans mardi soir, mais le jeudi soir','Papa')
  assert.equal(autre.mardi,false)
  assert.equal(autre.nuit,3)
  for (const h of ['18:75','25h','18:']) {
    const p = G.lirePhrase('Une semaine sur deux, vendredi à '+h)
    assert.equal(p.heureInvalide,true,h)
    assert.equal(p.heure,undefined,h)
  }
  assert.equal(G.lirePhrase('Vendredi à 19 h 30').heure,'19:30')
  assert.equal(G.lirePhrase('Vendredi à 8h30').heure,'08:30')
  assert.equal(G.lirePhrase('Vendredi à 18h').heure,'18:00')
})

test('le décompte affiche les heures et minutes exactes', async () => {
  const M=await loadTs('src/lib/deuxMots.ts')
  const net=x=>x.replace(/\u00a0/g,' ')
  for(const [m,dit] of [[59,'59 min'],[60,'1 h'],[89,'1 h 29'],[90,'1 h 30'],[125,'2 h 05']]){
    assert.equal(net(M.direAttente(m,true)),'Arrivée dans '+dit)
  }
})
