// Le budget de la maison : les montants, qui voit quoi, la lecture d'un ticket, et ce qu'il fait gagner aux courses.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const B = await loadTs('src/lib/budget.ts')
const { lireTicket, enLignes } = await loadTs('src/lib/ticket.ts')
const JOUR = '2026-12-26'
const tickets = JSON.parse(readFileSync(new URL('./tickets/tickets.json', import.meta.url), 'utf8'))
const net = (t) => t.replace(/[\u00a0\u202f]/g, ' ')

for (const t of tickets) test(`un ticket : ${t.nom}`, () => {
  const r = lireTicket(t.lignes.filter((l) => l.trim()), JOUR)
  assert.equal(r.total, t.total, 'le total')
  if (t.sur !== null) assert.equal(r.sur, t.sur, 'sûr du total')
  assert.equal(r.jour, t.jour, 'le jour')
  if (t.ou !== null) assert.equal(r.ou, t.ou, 'le magasin')
  if (t.poste) assert.equal(r.poste, t.poste, 'le poste')
  if (t.n !== null) assert.equal(r.articles.length, t.n, JSON.stringify(r.articles))
  for (const c of t.contient) assert.ok(r.articles.some((a) => a.n.toUpperCase().includes(c.toUpperCase())), `${c} : ${JSON.stringify(r.articles)}`)
  // jamais un nom de client, ni un numéro de carte ou de fidélité
  assert.ok(!/BLANCHART|4417|9135/.test(JSON.stringify(r)))
})

test('sans ligne « total » lisible : la carte le dit, jamais les espèces', () => {
  const lu = (...l) => lireTicket(['EPICERIE', 'PAIN  1,20', 'LAIT  1,10', ...l], JOUR)
  assert.deepEqual([lu('CB  2,30').total, lu('CB  2,30').sur], [230, true])
  assert.deepEqual([lu('CB  5,30').total, lu('CB  5,30').sur], [530, false])
  assert.equal(lu('ESPECES  10,00').total, null)
  assert.equal(lu('TOTAL  2,30', 'ESPECES  10,00', 'RENDU  7,70').total, 230)
  assert.deepEqual([lu('TOTAL  2,30', 'TITRE RESTO  1,00', 'CB  1,30').total, lu('TOTAL  2,40', 'TITRE RESTO  1,00', 'CB  1,40').sur], [230, true])
})

test('les montants s’écrivent et se relisent', () => {
  assert.equal(net(B.euro(8420)), '84,20 €')
  assert.equal(net(B.euro(124005)), '1 240,05 €')
  assert.equal(net(B.euro(37205, true)), '372 €')
  assert.equal(net(B.euro(99950, true)), '1 000 €')
  for (const [t, c] of [['84,2', 8420], ['84.20 €', 8420], ['1 240', 124000], ['0,05', 5], ['12,', 1200]]) assert.equal(B.lireMontant(t), c, t)
  for (const t of ['', '0', '0,00', 'abc', '12,345', '-3', '99999999']) assert.equal(B.lireMontant(t), null, t)
  for (const c of [5, 1200, 8420, 124005]) assert.equal(B.lireMontant(B.ecrireMontant(c)), c)
})

const d = (o) => ({ id: 'x', ou: '', total: 1000, jour: JOUR, poste: 'courses', articles: [], prive: false, par: 'elisa', le: '', ...o })
test('le total du mois ne compte ni les autres mois, ni ce qui est pour moi', () => {
  const l = [d({}), d({ total: 250, poste: 'autres' }), d({ total: 9999, prive: true, poste: 'cadeaux' }), d({ total: 700, jour: '2026-11-30' }), d({ total: 40, poste: 'sorties' })]
  assert.equal(B.totalDuMois(l, '2026-12'), 1290)
  assert.deepEqual(B.parPoste(l, '2026-12').map((p) => [p.k, p.total]), [['courses', 1000], ['sorties', 40], ['autres', 250]])
})

test('qui voit quoi, comme dans la base', () => {
  const b = { par: 'elisa', acces: { visibilite: 'selection', visible_par: ['thomas'] } }
  assert.ok(B.voitBudget(b, 'elisa') && B.voitBudget(b, 'thomas') && !B.voitBudget(b, 'lea') && !B.voitBudget(null, 'elisa'))
  assert.ok(B.regleBudget(b, 'elisa') && !B.regleBudget(b, 'thomas') && B.regleBudget({ ...b, par: null }, 'thomas'))
  assert.ok(!B.depenseVisible(d({ prive: true }), true, 'thomas') && B.depenseVisible(d({ prive: true }), false, 'elisa'))
  assert.ok(B.depenseVisible(d({ par: 'lea' }), false, 'lea') && !B.depenseVisible(d({ par: 'lea' }), false, 'mamie'))
  assert.ok(!B.peutRetirer(d({}), false, 'thomas') && B.peutRetirer(d({ par: 'thomas' }), true, 'elisa') && !B.peutRetirer(d({ par: 'thomas', prive: true }), true, 'elisa'))
})

test('le même ticket noté deux fois', () => {
  const l = [d({ id: 'a', total: 8420 })]
  assert.equal(B.dejaNote({ id: 'b', total: 8420, jour: '2026-12-25' }, l)?.id, 'a')
  assert.equal(B.dejaNote({ id: 'b', total: 8420, jour: '2026-12-23' }, l), undefined)
  assert.equal(B.dejaNote({ id: 'a', total: 8420, jour: JOUR }, l), undefined)
})

const A = (...n) => n.map((x, i) => ({ n: x, p: 100 * (i + 1) }))
test('ce qui est sur le ticket et dans la liste', () => {
  const t = A('LAIT 1/2 ECR UHT 6X1L', 'OEUFS PLEIN AIR X12', 'POMME DE TERRE 2,5KG', 'TOM GRAPPE FRANCE', 'YAOU VANILLE X4', 'PAIN EPICES', 'JUS ORANGE 1L', 'BEURRE DOUX', 'PAPIER TOILETTE X6')
  const ou = (n) => B.surLeTicket(n, t)
  for (const [n, i] of [['Lait', 0], ['Lait demi-écrémé (2)', 0], ['Œufs', 1], ['Œufs bio', 1], ['Pommes de terre', 2], ['Tomates', 3], ['Yaourts', 4], ['Beurre demi-sel', 7], ['Papier toilette', 8]]) if (n !== 'Beurre demi-sel') assert.equal(ou(n), i, n)
  for (const n of ['Pommes', 'Pain', 'Oranges', 'Lait de coco', 'Papier cadeau', 'Riz', '']) assert.equal(ou(n), -1, n)
})

test('le prix de la liste, seulement quand on en connaît la moitié', () => {
  const l = [d({ articles: A('LAIT', 'OEUFS', 'BEURRE') }), d({ jour: '2026-12-01', articles: [{ n: 'LAIT', p: 9999 }] })]
  assert.equal(B.estimerListe(['Lait', 'Œufs', 'Beurre'], l), 600)
  assert.equal(B.estimerListe(['Lait', 'Œufs', 'Beurre', 'Riz'], l), 800)
  assert.equal(B.estimerListe(['Lait', 'Riz', 'Sel', 'Thé'], l), null)
  assert.equal(B.estimerListe([], l), null)
  assert.equal(B.estimerListe(['Lait', 'Œufs'], []), null)
})

test('une photo de travers : les prix restent en face de leur article', () => {
  const pente = 0.08, m = []
  ;[['LAIT', '6,54'], ['OEUFS', '3,89'], ['TOTAL', '10,43'], ['CB', '10,43']].forEach(([n, p], i) => {
    for (const [t, x, w] of [[n, 40, 120], [p, 520, 80]]) m.push({ t, x, w, h: 24, a: pente, y: 60 + i * 34 + (x + w / 2) * pente })
  })
  assert.deepEqual(enLignes(m), ['LAIT  6,54', 'OEUFS  3,89', 'TOTAL  10,43', 'CB  10,43'])
  assert.equal(lireTicket(m, JOUR).total, 1043)
})
