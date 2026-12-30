import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { lireTicket } = await loadTs('src/lib/ticket.ts')
const { dArgent, paiementTermine } = await loadTs('src/lib/facture.ts')
const { lireEvenement } = await loadTs('src/lib/lecture/evenement.ts')
const { lireEnvie } = await loadTs('src/lib/lecture/envie.ts')
const { pagesDeDepense } = await loadTs('src/lib/lecture/pdfDepense.ts')
const JOUR = '2026-12-30', LE = new Date(2026, 11, 30, 12)
const mots = (lignes, page = 0, vrai = true) => lignes.map((t, i) => ({ t, x: 20, y: 30 + i * 18, w: t.length * 7, h: 12, page, vrai }))
const PDF = ['Studio Exemple', 'FACTURE No 2026-8']

test('le vrai texte d’une facture PDF ne change pas la date ni l’année, et une échéance ne devient pas la date d’achat', () => {
  for (const [date, voulu] of [
    ['Date facture 29/12/2025', '2025-12-29'],
    ['Date facture 10/12/2025', '2025-12-10'],
    ['Date facture 30/1/2026', '2026-01-30'],
    ['Date facture 21/09/2024', '2024-09-21'],
    ['Échéance 12/12/2026', null],
    ['À régler le 12/12/2026', null],
    ['Date facture 01/01/2027', null],
  ]) assert.equal(lireTicket(mots([...PDF, date, 'TOTAL TTC 20,00 €']), JOUR).jour, voulu, date)
  // Une facture photographiée mérite la même prudence : une date possible n'est pas corrigée en une autre date possible.
  for (const [date, voulu] of [['Date facture 29/12/2025', '2025-12-29'], ['Date facture 30/1/2026', '2026-01-30'], ['Date facture 21/09/2024', '2024-09-21'], ['Date facture 84/11/2826', '2026-11-04']]) {
    assert.equal(lireTicket(mots([...PDF, date, 'TOTAL TTC 20,00 €'], 0, false), JOUR).jour, voulu, date)
  }
  assert.equal(lireTicket(mots([...PDF, 'Date facture 30/1/2026', 'Échéance 05/01/2027', 'TOTAL TTC 20,00 €']), JOUR).jour, '2026-01-30')
  // une dernière page scannée ne rend pas soudain la date exacte du début incertaine
  assert.equal(lireTicket([...mots([...PDF, 'Date facture 29/12/2025']), ...mots(['TOTAL TTC 20,00 €'], 1, false)], JOUR).jour, '2025-12-29')
})

test('un total explicitement nul, un avoir, et une facture acquittée restent trois choses différentes', () => {
  const gratuite = lireTicket(mots([...PDF, 'Date facture 20/12/2026', 'TOTAL TTC 0,00 €']), JOUR)
  assert.deepEqual([gratuite.total, gratuite.sur], [0, true])
  const avoir = lireTicket(['Leroy Merlin', 'AVOIR N° 784', 'Date 29/12/2026', 'Total HT -50,00 €', 'TVA 20 % -10,00 €', 'TOTAL TTC -60,00 €'], JOUR)
  assert.deepEqual([avoir.total, avoir.papier], [-6000, 'avoir'])
  const payee = ['Rivoire Plomberie', 'FACTURE ACQUITTÉE', 'Date 12/12/2026', 'Robinet 100,00 €', 'TVA 20 % 20,00 €', 'TOTAL TTC 120,00 €', 'Déjà réglé 120,00 €', 'RESTE À PAYER 0,00 €', 'Échéance 16/01/2027']
  assert.equal(lireTicket(payee, JOUR).total, 12000)
  assert.equal(lireEvenement(payee.join('\n'), LE).genre, 'rien')
  assert.equal(paiementTermine(['Solde à payer : 0,00 €']), true)
  assert.equal(paiementTermine(['ACOMPTE RÉGLÉ 100,00 €', 'Solde à payer 20,00 €']), false)
})

test('la date écrite « à régler le » se lit dans l’agenda ; devis, échéance passée et facture acquittée ne font pas de rappel', () => {
  const facture = (lignes) => lireEvenement(lignes.join('\n'), LE)
  const base = ['Orange', 'FACTURE 0189', 'Émise le 29 décembre 2026', 'Forfait mobile', 'Total à payer 34,99 €']
  const r = facture([...base, 'À régler le 12 janvier 2027'])
  assert.deepEqual([r.argent, r.genre, r.date], ['facture', 'evenement', '2027-01-12'])
  assert.equal(facture([...base, 'À régler le 12 décembre 2026']).genre, 'rien')
  assert.equal(facture(['Rivoire Plomberie', 'DEVIS NO 1', 'TOTAL TTC 20,00 €', 'Échéance 12 janvier 2027']).genre, 'rien')
  assert.equal(facture(['Studio Exemple', 'FACTURE N° 1', 'TOTAL TTC 0,00 €', 'Échéance 12 janvier 2027']).genre, 'rien')
})

test('un ticket de caisse simple ne devient pas une envie ni un événement ; le restaurant peut rester un lieu', () => {
  for (const lignes of [
    ['Librairie du Coin', 'Ticket de caisse', 'Date 28/12/2026 10:30', 'Livre 12,00 €', 'TOTAL TTC 12,00 €'],
    ['DECATHLON', 'TICKET DE CAISSE', 'Date 28/12/2026 10:30', 'Tennis 49,90 €', 'TOTAL TTC 49,90 €'],
    ['Supermarché Exemple Dakar', 'TICKET DE CAISSE', '28/12/2026 13:15', 'Pain 500 FCFA', 'Riz  1500 FCFA', 'TOTAL 2000 FCFA', 'CARTE 2000 FCFA'],
  ]) {
    assert.equal(dArgent(lignes), 'ticket')
    assert.equal(lireEvenement(lignes.join('\n'), LE).genre, 'rien')
    assert.equal(lireEnvie(lignes.join('\n')).genre, 'rien')
  }
  const restaurant = lireEnvie('La Table du Parc\nTicket de caisse\n29/12/2026 20:13\n2 COUVERTS\nPizza 14,00 €\nPâtes 12,00 €\nEau 3,00 €\nTOTAL 29,00 €\nCARTE BANCAIRE 29,00 €')
  assert.deepEqual([restaurant.genre, restaurant.titre, restaurant.prix], ['resto', 'La Table du Parc', ''])
})

test('franc CFA sans centime et yen écrit avant le chiffre', () => {
  const cfa = lireTicket(['Supermarché Exemple Dakar', 'TICKET DE CAISSE', '28/12/2026 13:15', 'Pain 500 FCFA', 'Riz 1500 FCFA', 'TOTAL 2000 FCFA', 'CARTE 2000 FCFA'], JOUR)
  assert.deepEqual([cfa.devise, cfa.total, cfa.articles.map((a) => [a.n, a.p])], ['XOF', 200000, [['Pain', 50000], ['Riz', 150000]]])
  const yen = lireTicket(['Tokyo Shop', 'RECEIPT', '2026-12-28', 'Coffee ¥500', 'TOTAL ¥500', 'CARD ¥500'], JOUR)
  assert.deepEqual([yen.devise, yen.total, yen.articles.map((a) => [a.n, a.p])], ['JPY', 50000, [['Coffee', 50000]]])
})

test('un PDF : pages intermédiaires, page finale scannée, texte exact conservé, retour natif pour document entièrement scanné', async () => {
  const base = mots(['Voltéo Énergie SAS', 'FACTURE N° 2026-119', 'Date 29/12/2025', 'Client : Maison Exemple'])
  const total = (n, vrai) => mots(['TOTAL HT 80,00 €', 'TVA 20 % 16,00 €', 'TOTAL TTC 96,00 €'], n - 1, vrai)
  const lire = async (position, scan, texteSeul = true) => {
    const trace = [], result = await pagesDeDepense(8, [1, 2, 3, 4, 7, 8], texteSeul,
      async (n) => { trace.push('texte ' + n); return n === 1 ? base : n === position ? (scan ? null : total(n, true)) : [] },
      async (n) => { trace.push('image ' + n); return n === position ? total(n, false) : [] },
      (m) => { const r = lireTicket(m, JOUR); return r.total !== null && r.sur })
    return { trace, result }
  }
  for (const [position, scan] of [[8, false], [5, false], [8, true], [5, true]]) {
    const r = await lire(position, scan)
    const lu = lireTicket(r.result, JOUR)
    assert.equal(lu.total, 9600)
    assert.equal(lu.jour, '2025-12-29')
    assert.equal(r.trace.includes('image ' + position), scan)
    assert.ok(r.result.filter((m) => m.page === 0).every((m) => m.vrai))
  }
  const pure = await pagesDeDepense(8, [1, 2, 3, 4, 7, 8], true, async () => null, async () => assert.fail('OCR natif d’abord'), () => false)
  assert.equal(pure, null)
  let scans = 0
  await pagesDeDepense(25, [1, 2, 3, 4, 24, 25], false, async () => null, async () => (scans++, []), () => false)
  assert.equal(scans, 12)
})

test('un ticket de caisse explicite sans total ne devient ni une envie ni un événement', () => {
  const lignes = ['Boulangerie du Coin', 'TICKET DE CAISSE', '28/12/2026', 'Pain 1,30 €', 'Éclair 2,50 €', 'MERCI']
  assert.equal(lireTicket(lignes, JOUR).total, null)
  assert.equal(dArgent(lignes), 'ticket')
  assert.equal(lireEnvie(lignes.join('\n')).genre, 'rien')
  assert.equal(lireEvenement(lignes.join('\n'), LE).genre, 'rien')
})

test('un code ou une demande de paiement sans justificatif ne préremplit rien', async () => {
  const { lienDuCode, lienDans } = await loadTs('src/lib/lienImport.ts')
  const { lireRecette } = await loadTs('src/lib/lecture/recette.ts')
  for (const texte of [
    'BCD\n002\n1\nSCT\nTESTBIC0XXX\nMarchand Exemple\nFR0000000000000000000000000\nEUR29.00\n\nRF18TEST\nFACTURE 123',
    'PAYMENT REQUEST\nMarchand Exemple\nAMOUNT DUE 29.00 EUR\nPAY BY 02/01/2027',
    'PAYMENT REQUEST\nINVOICE #123\nAMOUNT DUE 29.00 EUR\nPAY BY 02/01/2027',
    'Demande de paiement\nMontant 29,00 €\nÀ régler le 12 janvier 2027',
    'https://pay.example.com/checkout?id=test&amount=29.00',
    'bitcoin:example?amount=0.1&label=Test',
    'upi://pay?pa=example%40test&am=29.00',
    '00020101021226360014BR.GOV.BCB.PIX0114test@example.example520400005303986540529.005802BR5905LOJA0606RECIFE62070503***6304ABCD',
  ]) {
    const lignes = texte.split('\n'), lu = lireTicket(lignes, JOUR)
    assert.deepEqual([lu.total, lu.jour, lu.articles.length, dArgent(lignes)], [null, null, 0, null], texte)
    assert.equal(lireEvenement(texte, LE).genre, 'rien', texte)
    assert.equal(lireEnvie(texte).genre, 'rien', texte)
    assert.equal(lireRecette(texte), null, texte)
    assert.equal(lienDuCode(texte), '', texte)
  }
  for (const url of ['https://shop.example.com/produits/chaise?amount=29.00', 'https://exemple.fr/cadeaux/perfume?price=29.0', 'https://vm.tiktok.com/abc/']) {
    assert.equal(lienDuCode(url), url)
    assert.equal(lienDans(url), url)
  }
})

test('une facture réelle acquittée ou un ticket réel qui contient un lien de paiement garde son montant, pas celui du lien', () => {
  const lien = 'https://pay.example.com/checkout?id=test&amount=29.00'
  const f = ['Voltéo Énergie SAS', 'FACTURE ACQUITTÉE', 'Date facture 10/12/2026', 'IBAN FR0000000000000000000000000', 'Total HT 80,00 €', 'TVA 20 % 16,00 €', 'TOTAL TTC 96,00 €', 'Échéance 05/01/2027', lien]
  const facture = lireTicket(f, JOUR)
  assert.deepEqual([facture.ou, facture.papier, facture.total, facture.jour, dArgent(f)], ['Voltéo Énergie', 'facture', 9600, '2026-12-10', 'facture'])
  assert.equal(lireEvenement(f.join('\n'), LE).genre, 'rien')
  assert.equal(lireEnvie(f.join('\n')).genre, 'rien')
  const t = ['LIDL', 'TICKET DE CAISSE', 'Date 28/12/2026', 'PAIN 1,20 €', lien, 'LAIT 2,10 €', 'TOTAL TTC 3,30 €', 'CB 3,30 €']
  const ticket = lireTicket(t, JOUR)
  assert.deepEqual([ticket.total, ticket.articles.map((a) => [a.n, a.p]), dArgent(t)], [330, [['PAIN', 120], ['LAIT', 210]], 'ticket'])
})
