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
  assert.deepEqual(maman[1], ['Noé reste chez Papa du 13 au 26 février.', 'Ses 8 nuits de vacances sont suivies de 5 nuits au planning habituel.', 'Retour le vendredi 26 à 18 h, à l’école.'])
  assert.deepEqual(papa[1], ['Noé reste chez toi du 13 au 26 février.', 'Ses 8 nuits de vacances sont suivies de 5 nuits au planning habituel.', 'Noé rejoint Maman le vendredi 26 à 18 h, à l’école.'])
  assert.equal(maman[0][0], 'Noé reste chez toi du 29 janvier au 13 février.')
  assert.equal(maman[0][1], 'Ses 8 nuits de vacances suivent 7 nuits au planning habituel.')
  assert.match(papa[0][2], /^Retour le samedi 13 à 10 h/)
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
test('une date modifiée pendant les vacances : on ne raconte plus un seul séjour', () => {
  assert.equal(G.sejoursDesVacances({ ...g, echanges: [{ prend: '2027-02-15', rend: null, pour: 'a' }] }, hiver).length, 1)
  const s = G.sejoursDesVacances({ ...g, echanges: [{ prend: '2027-02-26', rend: null, pour: 'b' }] }, hiver)[1]
  assert.equal(s.au, '2027-02-27'); assert.ok(s.change)
  assert.match(M.direSejour(s, g, { moi: 'a', autre: 'Papa' }, noe).nuits, /6 autres nuits/)
})
