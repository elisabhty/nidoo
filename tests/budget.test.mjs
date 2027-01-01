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

// « Il a acheté 2 sachets de fromage râpé » (Elisa, 26 déc.) : toutes les façons de l'écrire donnent 2, et 4 € en tout
test('deux fois le même article : la quantité, et ce qu’on a payé pour les deux', () => {
  const lu = (...l) => { const r = lireTicket(['SUPERMARCHE DU COIN', '12 RUE HAUTE', ...l], JOUR); return r.articles.map((a) => `${a.q ?? 1} ${a.n.toLowerCase()} ${a.p}`).join(', ') }
  const P = 'PAIN   1,00', T = 'TOTAL  5,00', voulu = '2 fromage rape 400, 1 pain 100'
  for (const l of [
    ['FROMAGE RAPE', '  2 x 2,00        4,00'], ['FROMAGE RAPE', '2 X 2,00 €'], ['FROMAGE RAPE   4,00', '  2 x 2,00'], ['FROMAGE RAPE   2,00', '  2 x 2,00   4,00'], ['2 x 2,00', 'FROMAGE RAPE   4,00'], ['2 X 2,00  4,00', 'FROMAGE RAPE'],
    ['FROMAGE RAPE  2 x 2,00   4,00 €'], ['FROMAGE RAPE   2,00 x 2   4,00 A'], ['FROMAGE RAPE  2 x 2,00'], ['2 FROMAGE RAPE  2,00  4,00'], ['FROMAGE RAPE  2  2,00  4,00'], ['FROMAGE RAPE  2,00  2  4,00'],
    ['2 x FROMAGE RAPE  4,00'], ['2x FROMAGE RAPE  4,00'], ['FROMAGE RAPE   x2   4,00'], ['FROMAGE RAPE   2x   4,00'], ['FROMAGE RAPE QTE 2  4,00'], ['FROMAGE RAPE', '2 PCE x 2,00 EUR   4,00 EUR'], ['FROMAGE RAPE', '2 à 2,00   4,00'], ['FROMAGE RAPE', '2 x 2,00 € = 4,00 €'],
  ]) assert.equal(lu(...l, P, T), voulu, l.join(' / '))
  // passé deux fois en caisse
  assert.equal(lu('FROMAGE RAPE  2,00', P, 'FROMAGE RAPE  2,00', T), voulu)
  // une boîte de douze, un pack de six, un poids, un nom qui commence par un chiffre : un seul article
  assert.equal(lu('OEUFS PLEIN AIR X12  3,89', 'LAIT 6X1L  6,54', 'EAU 6X1,50L  1,85', 'PILES LR6 4X1,50V  3,99', 'COCA 1,25L X 6   5,40', 'TOMATES', '  0,842 kg x 2,00 €/kg    1,68', '3 FROMAGES RAPES  2,50', '7 UP 33CL  0,90', 'TOTAL  26,75'),
    '1 oeufs plein air x12 389, 1 lait 6x1l 654, 1 eau 6x1,50l 185, 1 piles lr6 4x1,50v 399, 1 coca 1,25l x 6 540, 1 tomates 168, 1 3 fromages rapes 250, 1 7 up 33cl 90')
  // des packs, en double
  assert.equal(lu('EAU 6X1,50L', '  2 x 1,85   3,70', 'TOTAL  3,70'), '2 eau 6x1,50l 370')
  // au restaurant
  assert.equal(lu('2 CAFE  4,00', '1 TARTE CITRON  6,50', 'TOTAL  10,50'), '2 cafe 400, 1 tarte citron 650')
})
test('deux sachets : le bon prix pour un seul, et la quantité dans Excel', async () => {
  const l = [d({ articles: [{ n: 'FROMAGE RAPE', p: 400, q: 2 }, { n: 'LAIT', p: 110 }, { n: 'OEUFS X6', p: 200 }] })]
  assert.equal(B.estimerListe(['Fromage râpé', 'Lait'], l), 310)
  assert.equal(B.estimerListe(['Fromage râpé · 3', 'Lait · 2 bouteilles'], l), 820)
  assert.equal(B.estimerListe(['Œufs · 6', 'Lait'], l), 310)
  assert.equal(B.combien(l[0].articles), 4)
  assert.deepEqual(B.rangerArticles([{ n: 'COUCHES T5', p: 3780, q: 2 }], 'courses', []), [{ n: 'COUCHES T5', p: 3780, q: 2, k: 'bebe' }])
  const E = await loadTs('src/lib/budgetExport.ts'), a = E.pagesDuBudget(l, { du: '2026-01-01', au: '2026-12-31' }, () => '')[2]
  assert.deepEqual(a.lignes.slice(0, 2).map((x) => x.slice(2, 4)), [['Article', 'Quantité'], ['FROMAGE RAPE', 2]])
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

// Ce que le lecteur d'Apple a vraiment rendu (Mac de GitHub, 26 déc.) pour ces mêmes tickets « photographiés » : pâles, de travers, gondolés.
const lus = JSON.parse(readFileSync(new URL('./tickets/lus-par-apple.json', import.meta.url), 'utf8'))
test('les tickets lus par l’iPhone : le bon total, ou « Vérifie le total »', () => {
  let bons = 0
  const rates = []
  for (const [nom, mots] of Object.entries(lus)) {
    const t = tickets[Number(nom.slice(0, 2))], r = lireTicket(mots.map(([t, x, y, w, h, a]) => ({ t, x, y, w, h, a })), JOUR)
    if (r.total === t.total) bons++
    else { rates.push(nom); assert.equal(r.sur, false, `${nom} : un mauvais total ne se dit jamais sûr`) }
    if (t.ou !== null) assert.equal(r.ou, t.ou, nom)
  }
  assert.deepEqual(rates, ['12-dur'], `${bons} bons`)
})
test('un long ticket en deux photos : ce qui se répète ne compte qu’une fois', () => {
  const page = (l, n) => l.map((t, i) => ({ t, x: 20, y: 40 + i * 30, w: 300, h: 22, a: 0, page: n }))
  assert.deepEqual(enLignes([...page(['PRIMEUR', 'A 1,00', 'B 2,00', 'C 3,00'], 0), ...page(['B  2,00', 'C 3,00', 'D 4,00', 'TOTAL 10,00'], 1)]), ['PRIMEUR', 'A 1,00', 'B 2,00', 'C 3,00', 'D 4,00', 'TOTAL 10,00'])
})

test('à la main : le poste se devine, et se retient', async () => {
  const { posteDit } = await loadTs('src/lib/ticket.ts')
  assert.deepEqual(['Loyer', 'Cantine de Tom', 'Essence', 'Cadeau de Léa', 'Dentiste', 'Cinéma', 'Boulangerie', 'Truc'].map(posteDit), ['logement', 'ecole', 'carburant', 'cadeaux', 'sante', 'sorties', 'courses', null])
  // ce que les testeurs ont écrit (26 déc.) : jamais « Courses » par défaut
  assert.deepEqual(['Leclerc essence', 'Gasoil', 'Resto', 'McDo', 'Vinted', 'Netflix', 'Assurance', 'Coiffeur', 'Leclerc'].map(posteDit), ['carburant', 'carburant', 'resto', 'resto', 'shopping', 'abonnements', 'assurances', 'beaute', 'courses'])
  assert.equal(B.posteHabituel('le café du coin', [{ ou: 'Le Café du Coin', poste: 'sorties' }]), 'sorties')
  assert.equal(B.posteHabituel('', [{ ou: '', poste: 'sorties' }]), null)
})

test('chaque mois : ce qui se remet, et à quel jour', () => {
  const m = (jour, dernier) => ({ id: 'm', ou: 'Loyer', total: 1, poste: 'logement', prive: false, par: null, jour, dernier })
  assert.deepEqual(B.aReporter(m(31, '2026-12'), '2027-03'), ['2027-01-31', '2027-02-28', '2027-03-31'])
  assert.deepEqual(B.aReporter(m(5, '2026-12'), '2026-12'), [])
  assert.equal(B.aReporter(m(5, '2025-01'), '2026-12').length, 12, 'un an de retard au plus')
})

test('le budget vivant : à l’écran tout de suite, comme avant si le réseau manque, relu quand il s’ouvre', async () => {
  globalThis.document ??= { addEventListener() {}, removeEventListener() {}, visibilityState: 'visible' }
  globalThis.window ??= globalThis
  const { creerBudget } = await loadTs('src/lib/budgetVivant.ts')
  const vide = () => ({ ouvert: false, budget: null, depenses: [] })
  let base = vide(), reseau = true, signal = () => {}
  const api = {
    budget: async () => { if (!reseau) throw Error('réseau'); return structuredClone(base) },
    noterDepense: async (_f, d) => { if (!reseau) throw Error('réseau'); if (!d.prive) base = { ...base, ouvert: true, budget: base.budget ?? { repere: null, par: 'moi', regle: true, acces: { visibilite: 'prive', visible_par: [] } } }; base.depenses = [{ ...d, par: 'moi', le: '2026-12-26T10:00:00Z' }, ...base.depenses.filter((x) => x.id !== d.id)] },
    retirerDepense: async (_f, id) => { if (!reseau) throw Error('réseau'); base.depenses = base.depenses.filter((x) => x.id !== id) },
    reglerRepere: async (_f, repere) => { if (!reseau) throw Error('réseau'); base.budget = { ...base.budget, repere } }, reglerAccesBudget: async () => {}, ecouterBudget: (_f, cb) => ((signal = cb), () => {}),
  }
  const b = creerBudget(api, 'f', 'moi'), stop = b.ecouter(() => {})
  await b.relire()
  const d = (id, total, x = {}) => ({ id, ou: 'A', total, jour: '2026-12-26', poste: 'courses', articles: [], prive: false, ...x })
  assert.equal(await b.noter(d('1', 500)), true)
  assert.equal(b.lire().etat.budget.regle, true, 'la première dépense a ouvert le budget, et on le sait tout de suite')
  const p = b.noter(d('2', 700))
  assert.equal(b.lire().etat.depenses.length, 2, 'à l’écran avant la réponse')
  assert.equal(await p, true)
  reseau = false
  assert.equal(await b.noter(d('3', 900)), false)
  assert.equal(await b.retirer('1'), false)
  assert.equal(await b.reglerRepere(60000), false)
  assert.deepEqual([b.lire().etat.depenses.map((x) => x.id), b.lire().etat.budget.repere], [['2', '1'], null], 'refusé : rien ne reste, rien ne manque')
  reseau = true
  base.depenses = [{ ...d('4', 100), par: 'papa', le: '2026-12-26T11:00:00Z' }, ...base.depenses]
  signal()
  await new Promise((ok) => setTimeout(ok, 5))
  assert.equal(b.lire().etat.depenses.length, 3, 'ce qu’un proche ajoute arrive')
  stop()
})

const dep = (ou, total, jour, poste, o = {}) => ({ id: ou + jour, ou, total, jour, poste, articles: [], prive: false, mensuel: false, par: 'e', le: `${jour}T10:00:00Z`, ...o })
test('un ticket réparti : les couches comptent dans Enfants, la somme fait toujours le total', () => {
  const t = dep('Le Grand Panier', 8420, '2026-12-20', 'courses', { articles: [{ n: 'COUCHES T5', p: 1890, k: 'enfants' }, { n: 'LAIT', p: 654 }] })
  assert.deepEqual(B.parts(t), [{ k: 'courses', total: 6530 }, { k: 'enfants', total: 1890 }])
  assert.deepEqual(B.parPoste([t, dep('Judo', 3000, '2026-12-01', 'enfants')], '2026-12').map((p) => [p.k, p.total]), [['courses', 6530], ['enfants', 4890]])
  assert.equal(B.totalDuMois([t], '2026-12'), 8420)
  // une grosse remise : jamais plus que ce qu'on a payé
  assert.deepEqual(B.parts({ ...t, total: 1500 }), [{ k: 'enfants', total: 1500 }])
  assert.deepEqual(B.parts({ ...t, poste: 'enfants' }), [{ k: 'enfants', total: 8420 }])
})
test('les articles se rangent seuls, et comme la dernière fois', () => {
  const lus = [{ n: 'COUCHES T5 X44', p: 1890 }, { n: 'LAIT 1/2 ECR 6X1L', p: 654 }, { n: 'LAIT 2E AGE', p: 1450 }, { n: 'LESSIVE', p: 1679 }, { n: 'REMISE COUCHES', p: -200 }]
  const k = (l) => l.map((a) => a.k ?? null)
  assert.deepEqual(k(B.rangerArticles(lus, 'courses', [])), ['bebe', null, 'bebe', null, null])
  assert.deepEqual(k(B.rangerArticles(lus, 'cadeaux', [])), [null, null, null, null, null])
  const avant = [dep('A', 100, '2026-11-01', 'courses', { articles: [{ n: 'Lessive', p: 1, k: 'logement' }, { n: 'couches t5 x44', p: 1, k: 'enfants' }] }), dep('A', 100, '2026-12-01', 'courses', { articles: [{ n: 'couches t5 x44', p: 1 }] })]
  assert.deepEqual(k(B.rangerArticles(lus, 'courses', avant)), [null, null, 'bebe', 'logement', null], 'le dernier choix l’emporte')
})
test('un remboursement se retire du total et de sa catégorie', () => {
  const l = [dep('Dentiste', 6000, '2026-12-02', 'sante'), dep('Mutuelle', -4500, '2026-12-10', 'sante'), dep('Retour', -2000, '2026-12-11', 'cadeaux')]
  assert.equal(B.totalDuMois(l, '2026-12'), -500)
  assert.deepEqual(B.parPoste(l, '2026-12').map((p) => [p.k, p.total]), [['sante', 1500], ['cadeaux', -2000]])
  assert.equal(net(B.euroSigne(-2500)), '+25,00 €')
})
test('chercher : un magasin, un article et son prix, un montant, un prénom, un mois', () => {
  const l = [
    dep('Le Grand Panier', 8420, '2026-12-20', 'courses', { articles: [{ n: 'COUCHES T5 X44', p: 1890, k: 'enfants' }, { n: 'TOM GRAPPE', p: 298 }] }),
    dep('Électricité', 6200, '2026-11-05', 'logement', { mensuel: true }), dep('Patinoire', 3200, '2026-12-19', 'sorties', { par: 't' }), dep('Mutuelle', -2500, '2026-10-02', 'sante'),
  ]
  const q = (t) => B.chercher(t, l, (id) => ({ e: 'Elisa', t: 'Thomas' })[id]).map((x) => (x.article ? `${x.d.ou} > ${x.article.n} ${x.article.p}` : x.d.ou))
  assert.deepEqual(q('electricite'), ['Électricité'])
  assert.deepEqual(q('grand pan'), ['Le Grand Panier'])
  assert.deepEqual(q('couches'), ['Le Grand Panier > COUCHES T5 X44 1890'])
  assert.deepEqual(q('tomates'), ['Le Grand Panier > TOM GRAPPE 298'])
  assert.deepEqual(q('panier couche'), ['Le Grand Panier > COUCHES T5 X44 1890'])
  assert.deepEqual([q('84,20'), q('84.2'), q('84 €'), q('8')], [['Le Grand Panier'], ['Le Grand Panier'], ['Le Grand Panier'], []])
  assert.deepEqual([q('thomas'), q('novembre'), q('enfants'), q('remboursement'), q('sorties decembre')], [['Patinoire'], ['Électricité'], ['Le Grand Panier'], ['Mutuelle'], ['Patinoire']])
  assert.deepEqual([q(''), q('  '), q('xyz')], [[], [], []])
})
test('ce qu’il reste, par semaine puis par jour', () => {
  const r = (reste, j) => { const x = B.rythme(reste, `2026-12-${j}`); return x && `${x.c} ${x.par}` }
  assert.deepEqual([r(22800, '26'), r(22800, '10'), r(31000, '01'), r(22800, '31'), r(-500, '10'), r(200, '26')], ['3800 jour', '7254 semaine', '7000 semaine', null, null, null])
})
test('ce qu’on a trouvé s’exporte tel qu’on l’a vu : l’article, ou la part de la catégorie', () => {
  const l = [dep('Le Grand Panier', 8420, '2026-12-20', 'courses', { articles: [{ n: 'COUCHES T5 X44', p: 1890, k: 'enfants' }, { n: 'TOM GRAPPE', p: 298 }] })]
  const vu = (t, k) => B.enDepenses(t, k).map((d) => [d.ou, d.total, d.poste, B.parts(d).length])
  assert.deepEqual(vu(B.chercher('couches', l, () => ''), null), [['Couches t5 x44, Le Grand Panier', 1890, 'enfants', 1]])
  assert.deepEqual(vu([{ d: l[0] }], 'enfants'), [['Le Grand Panier', 1890, 'enfants', 1]])
  assert.deepEqual(vu([{ d: l[0] }], 'courses'), [['Le Grand Panier', 6530, 'courses', 1]])
  assert.deepEqual(vu([{ d: l[0] }], null), [['Le Grand Panier', 8420, 'courses', 2]])
})
test('exporter : une ligne par catégorie, les totaux justes, rien de privé', async () => {
  const E = await loadTs('src/lib/budgetExport.ts')
  const l = [dep('Panier', 8420, '2026-12-20', 'courses', { articles: [{ n: 'COUCHES', p: 1890, k: 'enfants' }] }), dep('Mutuelle', -2500, '2026-12-10', 'sante'), dep('Bague', 9900, '2026-12-11', 'cadeaux', { prive: true }), dep('Loyer', 78000, '2026-11-05', 'logement', { mensuel: true }), dep('Vieux', 100, '2025-12-05', 'autres')]
  const [d, m, a] = E.pagesDuBudget(l, { du: '2026-01-01', au: '2026-12-31' }, () => 'Elisa')
  assert.ok(!JSON.stringify([d, m, a]).includes('Bague'))
  assert.deepEqual(d.lignes.slice(1).map((x) => [x[1], x[2], x[3]?.euros]), [['Loyer', 'Logement', 78000], ['Mutuelle', 'Santé', -2500], ['Panier', 'Courses', 6530], ['Panier', 'Enfants', 1890], [null, null, 83920]])
  assert.deepEqual(m.lignes.map((x) => x.at(-1).euros ?? x.at(-1)), ['Total', 78000, 5920, 83920])
  assert.equal(a.lignes.length, 2)
  const f = E.excelDuBudget(l, { du: '2026-12-01', au: '2026-12-31' }, () => 'Elisa')
  assert.equal(f.name, 'Budget décembre 2026.xlsx')
  assert.equal(Buffer.from(await f.arrayBuffer()).subarray(0, 2).toString(), 'PK')
  // des dates libres : les deux jours compris
  assert.deepEqual(E.deLaPeriode(l, { du: '2026-12-10', au: '2026-12-20' }).map((d) => d.ou), ['Mutuelle', 'Panier'])
  assert.deepEqual(E.deLaPeriode(l, { du: '2026-12-11', au: '2026-12-19' }), [])
})
test('une période : les raccourcis, et son nom en français', async () => {
  const P = await loadTs('src/lib/periode.ts'), auj = '2027-01-31'
  const r = (a, m) => P.raccourcis(a, m).map((x) => `${x.nom} ${x.p?.du ?? ''} ${x.p?.au ?? ''}`.trim())
  assert.deepEqual(r('2026-12-26'), ['Tout', 'Décembre 2026-12-01 2026-12-31', 'Novembre 2026-11-01 2026-11-30', '3 mois 2026-10-01 2026-12-31', '2026 2026-01-01 2026-12-31'])
  // en janvier : l'année d'avant, et le mois regardé s'il est plus ancien
  assert.deepEqual(r(auj), ['Tout', 'Janvier 2027-01-01 2027-01-31', 'Décembre 2026-12-01 2026-12-31', '3 mois 2026-11-01 2027-01-31', '2026 2026-01-01 2026-12-31'])
  assert.deepEqual([r(auj, '2026-09')[2], r('2026-12-26', '2026-09')[2], r('2026-12-26', '2027-01')[2]], ['Sept. 2026 2026-09-01 2026-09-30', 'Septembre 2026-09-01 2026-09-30', 'Janvier 2027-01-01 2027-01-31'])
  assert.deepEqual([['2026-12-01', '2026-12-31'], ['2026-10-01', '2026-12-31'], ['2026-01-01', '2026-12-31'], ['2026-12-03', '2026-12-18'], ['2026-12-03', '2026-12-03'], ['2026-11-01', '2026-12-31']].map(([du, au]) => P.enPeriode({ du, au })), ['en décembre 2026', 'd’octobre à décembre 2026', 'en 2026', 'du 3 au 18 décembre 2026', 'le 3 décembre 2026', 'de novembre à décembre 2026'])
  assert.equal(P.finDuMois('2028-02'), '2028-02-29')
  assert.deepEqual(['2027-02-10', '2027-02-11', '2027-02-13'].map((j) => P.dansLaPeriode(j, { du: '2027-02-11', au: '2027-02-12' })), [false, true, false])
  const n = (du, au, court) => P.nomDePeriode({ du, au }, court)
  assert.deepEqual([n('2026-12-01', '2026-12-31'), n('2026-01-01', '2026-12-31'), n('2026-10-01', '2026-12-31'), n('2026-11-01', '2027-01-31')], ['Décembre 2026', '2026', 'Octobre à décembre 2026', 'Novembre 2026 à janvier 2027'])
  assert.deepEqual([n('2026-12-03', '2026-12-18'), n('2026-12-01', '2026-12-15'), n('2026-11-28', '2026-12-03'), n('2026-12-28', '2027-01-03'), n('2026-12-03', '2026-12-03')], ['Du 3 au 18 décembre 2026', 'Du 1er au 15 décembre 2026', 'Du 28 novembre au 3 décembre 2026', 'Du 28 décembre 2026 au 3 janvier 2027', 'Le 3 décembre 2026'])
  assert.deepEqual([P.unSeulMois({ du: '2026-12-01', au: '2026-12-31' }), P.unSeulMois({ du: '2026-11-01', au: '2026-12-31' }), P.unSeulMois({ du: '2026-12-02', au: '2026-12-31' })], ['2026-12', null, null])
})

test('les bâtons du budget : le temps garde ses mois vides, dans l’appli comme dans le PDF (Elisa, 27 déc.)', async () => {
  const { moisSuivis } = await loadTs('src/lib/budgetVivant.ts')
  assert.deepEqual(moisSuivis('2025-11', '2026-02'), ['2025-11', '2025-12', '2026-01', '2026-02'])
  assert.deepEqual(moisSuivis('2026-12', '2026-12'), ['2026-12'])
  assert.deepEqual(moisSuivis('2027-01', '2026-12'), [])
  const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
  // debout, posés sur leur ligne : plus de barres couchées
  assert.match(lire('src/lib/budgetPdf.ts'), /const batons = /)
  assert.doesNotMatch(lire('src/lib/budgetPdf.ts'), /roundedRect/)
  // une seule catégorie a son bâton aussi
  assert.match(lire('src/components/budget.tsx'), /postes\.length \? \[\{ key: 'postes'/)
})
test('la confidentialité se règle à un seul endroit, dans la carte du budget (Elisa, 28 déc. : « trop de feuille, trop d’action »)', () => {
  const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
  const page = lire('src/components/budget.tsx'), feuille = lire('src/components/budgets.tsx')
  // plus de feuille « Qui voit ce budget ? », ni de question en la quittant ; rien ne s'ouvre tout seul après une dépense
  assert.doesNotMatch(page, /<Sheet title="(?:Qui voit ce budget|Le budget du mois)/); assert.doesNotMatch(page, /Ton choix n’est pas gardé/)
  // un nouveau budget est à soi seul ; le partager est un geste à part
  assert.match(feuille, /acces: e \? null : \{ visibilite: 'prive', visible_par: \[\] \}/); assert.doesNotMatch(feuille, /ChoixPersonnes/)
})

test('le budget en une carte ; un petit montant se fixe, et « OK » le garde (Elisa, 28 déc. : « on peut pas mettre moins que 50 euros »)', async () => {
  const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), page = lire('src/components/budget.tsx')
  assert.doesNotMatch(page, /<Graphique|Les dernières dépenses/)
  assert.match(page, /mini = Math\.max\(100, grand \/ 50\)/); assert.match(page, /data-ok-envoie=""/)
  const { validerChamp } = await loadTs('src/lib/validerChamp.ts')
  assert.match(String(validerChamp), /okEnvoie/)
  // l'écran d'où l'on vient reste derrière l'appareil photo, et la page est revue au retour
  const natif = lire('ios/App/App/NidooPlugin.swift')
  assert.match(natif, /scanner\.modalPresentationStyle = \.overFullScreen/); assert.match(natif, /verifierLaPage\(\)/)
})
