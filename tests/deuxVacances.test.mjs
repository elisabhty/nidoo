import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const G = await loadTs('src/lib/garde.ts')
const M = await loadTs('src/lib/deuxMots.ts')
// Les vacances partagées, racontées sans calcul à refaire (Elisa, audit du 25 déc.) : 13 nuits chez Papa, dont 8 de vacances
const hiver = { nom: 'Vacances d’hiver', debut: '2027-02-06', fin: '2027-02-22' }
const base = G.calerCeSoir(G.rythmeDeDepart('2027-02-02'), '2027-02-02', 'a')
const g = { rythme: { ...base, premiere: 'a' }, vacances: [hiver], echanges: [] }
const noe = { prenom: 'Noé', avatar: 'gars-1' }
const n = (s) => s.replace(/[\u00a0\u202f]/g, ' ')
const dit = (x, v) => G.sejoursDesVacances(x, hiver).map((s) => { const t = M.direSejour(s, x, v, noe); return [t.titre, t.nuits, t.fin].map(n) })

test('chaque parent lit les mêmes dates et le même compte', () => {
  const maman = dit(g, { moi: 'a', autre: 'Papa' }), papa = dit(g, { moi: 'b', autre: 'Maman' })
  assert.deepEqual(maman[1], ['Chez Papa du 13 au 26 février', 'Noé passe 13 nuits chez Papa, dont 8 pendant les vacances et 5 dans le cadre du planning habituel.', 'Retour le vendredi 26 février à 18 h, à l’école.'])
  assert.deepEqual(papa[1], ['Chez toi du 13 au 26 février', 'Noé passe 13 nuits chez toi, dont 8 pendant les vacances et 5 dans le cadre du planning habituel.', 'Relais le vendredi 26 février à 18 h, à l’école.'])
  assert.deepEqual(maman[0].slice(0, 2), ['Chez toi du 29 janvier au 13 février', 'Noé passe 15 nuits chez toi, dont 8 pendant les vacances et 7 dans le cadre du planning habituel.'])
  assert.match(papa[0][2], /^Retour le samedi 13 février à 10 h/)
})
test('les cartes de Noël, avec les mots d’Elisa', () => {
  const noel = { nom: 'Vacances de Noël', debut: '2026-12-19', fin: '2027-01-04' }
  const x = { rythme: { ...base, modele: 'semaine', cycle: 'bbbbbbbaaaaaaa', ref: '2026-12-28', heure: '18:00', lieu: 'maison', ou: 'autre', adresse: 'Devant la gare', premiere: 'a', annee: 2026 }, vacances: [noel], echanges: [] }
  const l = G.sejoursDesVacances(x, noel).map((s) => { const t = M.direSejour(s, x, { moi: 'a', autre: 'Nadir' }, noe); return [t.titre, t.nuits, t.fin].map(n) })
  // (une nuit de plus au planning habituel : « une », pas « 1 »)
  assert.deepEqual(l[1], ['Chez Nadir du 26 décembre au 4 janvier', 'Noé passe 9 nuits chez Nadir, dont 8 pendant les vacances et une dans le cadre du planning habituel.', 'Retour le lundi 4 janvier à 18 h, devant la gare.'])
  assert.match(l[0][2], /^Relais le samedi 26 décembre à 10 h, devant la gare\.$/)
})
test('les nuits annoncées font le compte du calendrier', () => {
  for (const premiere of ['a', 'b']) for (const zone of [hiver, { nom: 'Noël', debut: '2026-12-19', fin: '2027-01-04' }, { nom: 'Printemps', debut: '2027-04-03', fin: '2027-04-19' }]) {
    const x = { ...g, rythme: { ...g.rythme, premiere }, vacances: [zone] }
    for (const s of G.sejoursDesVacances(x, zone)) {
      assert.equal(G.ecart(s.du, s.au), s.avant + s.vacances + s.apres)
      for (let j = s.du; j < s.au; j = G.plus(j, 1)) assert.equal(G.nuit(x, j), s.c, j)
      assert.notEqual(G.nuit(x, s.au), s.c); assert.equal(s.relais.jour, s.au)
    }
  }
})
test('le 21 : le planning habituel reprend, sans changement de maison', () => {
  assert.ok(G.repriseSansRelais(g, '2027-02-21')); assert.ok(!G.repriseSansRelais(g, '2027-02-20')); assert.ok(!G.repriseSansRelais(g, '2027-02-26'))
  // quand il change de maison ce jour-là, c'est un relais : pas de repère en plus
  assert.ok(!G.repriseSansRelais({ ...g, rythme: { ...g.rythme, premiere: 'b' } }, '2027-02-21'))
  assert.equal(n(M.direCeJour(g, '2027-02-21', { moi: 'a', autre: 'Papa' }, noe).quoi), 'Le planning habituel reprend. Noé reste chez Papa.')
})
test('une date modifiée pendant les vacances : un séjour de plus, et le compte reste juste', () => {
  const l = G.sejoursDesVacances({ ...g, echanges: [{ prend: '2027-02-15', rend: null, pour: 'a' }] }, hiver)
  assert.deepEqual(l.map((s) => [s.c, s.du, s.au]), [['a', '2027-01-29', '2027-02-13'], ['b', '2027-02-13', '2027-02-15'], ['a', '2027-02-15', '2027-02-16'], ['b', '2027-02-16', '2027-02-26']])
  const s = G.sejoursDesVacances({ ...g, echanges: [{ prend: '2027-02-26', rend: null, pour: 'b' }] }, hiver)[1]
  assert.equal(s.au, '2027-02-27'); assert.ok(s.change)
  assert.equal(M.direSejour(s, g, { moi: 'a', autre: 'Papa' }, noe).nuits, 'Noé passe 14 nuits chez Papa, dont 8 pendant les vacances.')
})
