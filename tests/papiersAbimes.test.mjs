// Quatre-vingt-trois papiers d'argent « pas très bien lisibles » (Elisa, 27 déc. : « 30 tickets de caisse pas très bien lisibles et 20 factures »),
// tous inventés : pâles, froissés, flous, pliés, tachés, trop sombres, trop loin. papiersAbimes.json : les mots tels que l'iPhone (« apple »)
// et le lecteur de l'appli (« appli ») les ont vus ; `flou` : ce que ce lecteur-là n'a pas pu voir. La règle : un mauvais total se dit
// toujours « vérifie le total ».
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

const P = JSON.parse(readFileSync(new URL('./papiersAbimes.json', import.meta.url), 'utf8')), JOUR = '2026-12-27'
const { lireTicket, enLignes } = await loadTs('src/lib/ticket.ts')
const net = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/–/g, '-').toLowerCase()
const mots = (d, l) => d[l].map(([t, x, y, w, h, a, page = 0]) => ({ t, x, y, w, h, a, page, vrai: d.mal === 'pdf' }))
for (const lecteur of ['apple', 'appli']) test(`les papiers abîmés, lus par ${lecteur === 'apple' ? 'l’iPhone' : 'l’appli'}`, () => {
  for (const [nom, d] of Object.entries(P)) {
    if (!d[lecteur]) continue
    const r = lireTicket(mots(d, lecteur), JOUR), flou = d.flou?.[lecteur] ?? []
    if (flou.includes('total')) assert.equal(r.sur, false, `${nom} : un mauvais total ne se dit jamais sûr`)
    else assert.equal(r.total, d.vrai.total, nom)
    if (!flou.includes('jour')) assert.equal(r.jour, d.vrai.jour, nom)
    if (!flou.includes('ou')) assert.equal(net(r.ou), net(d.vrai.ou), nom)
    if (d.vrai.poste && !flou.includes('poste')) assert.equal(r.poste, d.vrai.poste, nom)
    assert.ok(!/COLLET|HADDAD|ROUSSEL/i.test(JSON.stringify(r)), `${nom} : personne n’est nommé`)
  }
})
const lit = (...l) => { const r = lireTicket(l, JOUR); return [r.total, r.sur, r.papier] }
test('un remboursement, un avoir utilisé, un bon cadeau', () => {
  assert.deepEqual(lit('NINA & LOUP', 'RETOUR ARTICLE', 'MANTEAU  -39,90', 'TOTAL  -39,90', 'REMBOURSEMENT CB  -39,90'), [-3990, true, 'avoir'])
  assert.deepEqual(lit('LIBRAIRIE', 'BD  31,75', 'TOTAL TTC  31,75 €', 'Avoir utilise  0,00 €', 'CB  31,75 €'), [3175, true, 'ticket'])
  assert.deepEqual(lit('DARTIO', 'BOUILLOIRE  34,99', 'GRILLE PAIN  29,99', 'Avoir n° 5512  -10,00', 'TOTAL TTC  54,98', 'CB  54,98'), [5498, true, 'ticket'])
})
test('ce qui confirme un total : la taxe, la monnaie rendue, les séances', () => {
  assert.deepEqual(lit('STATION', 'MONTANT TTC  61,04 EUR', 'DONT TVA 20,00%  10,17 EUR'), [6104, true, 'ticket'])
  assert.deepEqual(lit('STATION', 'MONTANT TTC  61,04 EUR', 'DONT TVA 20,00%  10,71 EUR'), [6104, false, 'ticket'])
  assert.deepEqual(lit('PETIT GALET', 'A PAYER  51,26 EUR', 'ESPECES  60,00 EUR', 'MONNAIE RENDUE  8,74 EUR'), [5126, true, 'ticket'])
  assert.deepEqual(lit('LAVAGE DU LAC', '12,00 EUR', 'HT 10,00  TVA 2,00'), [1200, true, 'ticket'])
  assert.deepEqual(lit('Nadia Ferhat', 'Facture', 'soit 4 séances à 45 €', 'Total : 180 €', 'Réglé par virement.'), [18000, true, 'facture'])
})
test('une caisse qui barre ses zéros : ils se lisent comme des 8', () => {
  // la taxe les départage ; sinon, on demande de vérifier, même si la carte dit pareil
  assert.deepEqual(lit('PARKING', 'Entree 21/12/2826  14:82', 'Montant  8,48 EUR', 'dont TVA 20%  1,48 EUR'), [840, true, 'ticket'])
  assert.deepEqual(lit('PEAGE', '22/12/2826 16:89', 'TTC PAYE  23,78 EUR', 'CB  23,78 EUR'), [2378, false, 'ticket'])
  // les articles disent 36,07 et le ticket 36,87 : c'est 36,07, à vérifier
  assert.deepEqual(lit('QUINCAILLERIE', 'PEINTURE  12,98', 'PERCEUSE  10,64', 'ETAGERE  15,47', 'PROMO  -2,94', 'NET A PAYER  36,87', 'CB  36,87'), [3607, false, 'ticket'])
  // des articles bien plus chers que le total : un chiffre s'est mal lu
  assert.deepEqual(lit('BRASSERIE', 'MENU  43,90', 'PIZZA  33,83', 'TOTAL  17,73', 'CB  17,73').slice(0, 2), [1773, false])
})
test('une photo prise de travers : « TOTAL » retrouve son montant, même quand l’iPhone ne dit pas la pente', () => {
  const m = [['LAIT', '1,20'], ['OEUFS', '3,40'], ['TOTAL', '4,60'], ['CB', '4,60']].flatMap(([n, p], i) => [{ t: n, x: 200, w: 100 }, { t: p, x: 900, w: 80 }].map((k) => ({ ...k, h: 32, a: 0, y: 300 + i * 58 - (k.x + k.w / 2) * 0.035 })))
  assert.deepEqual(enLignes(m), ['LAIT  1,20', 'OEUFS  3,40', 'TOTAL  4,60', 'CB  4,60'])
})
test('une date où un chiffre manque ou s’est mal lu : la plus proche d’aujourd’hui', () => {
  const jour = (d, auj = JOUR) => lireTicket(['EPICERIE', d, 'TOTAL  4,60', 'CB  4,60'], auj).jour
  assert.equal(jour('le 30/1/2026'), '2026-11-30')
  assert.equal(jour('le 30/1/2026', '2026-02-10'), '2026-01-30')
  assert.equal(jour('le 30/01/2026'), '2026-01-30')
  assert.equal(jour('22/12/25 20:09'), '2026-12-22')
  assert.equal(jour('22/12/25 20:09', '2026-01-04'), '2025-12-22')
  assert.equal(jour('13/11./2026 11:01'), '2026-11-13')
})
