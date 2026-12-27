// Soixante-dix tickets et factures en anglais, espagnol, portugais, italien et allemand (Elisa, 27 déc. : « un système qui va faire la même
// chose dans des langues différentes »), tous inventés. papiersLangues.json : les mots tels que l'iPhone (« apple ») et le lecteur de l'appli
// (« appli ») les ont vus ; `flou` : ce que ce lecteur-là n'a pas pu voir. La règle ne change pas d'une langue à l'autre : un mauvais total se dit
// toujours « vérifie le total ».
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

const lire = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), P = lire('./papiersLangues.json'), JOUR = '2026-12-27'
const { lireTicket, enLignes, posteDit } = await loadTs('src/lib/ticket.ts')
const { cleDe, papierDe } = await loadTs('src/lib/facture.ts')
const { enMotsDeCaisse } = await loadTs('src/lib/ticketLangues.ts')
const net = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/–/g, '-').toLowerCase()
const mots = (d, l) => d[l].map(([t, x, y, w, h, a, page = 0]) => ({ t, x, y, w, h, a, page, vrai: d.mal === 'pdf' }))
for (const [l, nom] of [['en', 'anglais'], ['es', 'espagnol'], ['pt', 'portugais'], ['it', 'italien'], ['de', 'allemand']]) test(`en ${nom} : combien, quand, où, pour quoi, dans quelle monnaie`, () => {
  for (const [n, d] of Object.entries(P)) for (const lecteur of ['apple', 'appli']) {
    if (!n.startsWith(l) || !d[lecteur]) continue
    const r = lireTicket(mots(d, lecteur), JOUR, l), flou = d.flou?.[lecteur] ?? [], v = d.vrai
    if (flou.includes('total')) assert.equal(r.sur, false, `${n} : un mauvais total ne se dit jamais sûr`)
    else assert.equal(r.total, v.total, n)
    if (!flou.includes('jour')) assert.equal(r.jour, v.jour, n)
    if (!flou.includes('ou')) assert.equal(net(r.ou), net(v.ou), n)
    if (v.poste && !flou.includes('poste')) assert.equal(r.poste, v.poste, n)
    if (v.devise && !flou.includes('devise')) assert.equal(r.devise, v.devise, n)
    assert.ok(!/HAYES|ORTEGA|COSTA|FERRARI|BECKER/i.test(JSON.stringify(r)), `${n} : personne n’est nommé`)
  }
})
test('la langue se lit sur le papier, même dans l’appli en français ; un ticket français reste français dans l’appli en allemand', () => {
  for (const [n, d] of Object.entries(P)) if (d.apple) assert.equal(cleDe(enLignes(mots(d, 'apple')), 'fr').l, n.slice(0, 2), n)
  for (const f of ['./papiers.json', './papiersAbimes.json']) for (const [n, d] of Object.entries(lire(f))) if (d.vrai && d.apple && !/hebergement|appli|hotel|anglais/.test(n) && d.apple.length > 8)
    for (const appli of ['de', 'es']) assert.ok(['fr', ...(d.flou ? [appli] : [])].includes(cleDe(enLignes(d.apple.map(([t, x, y, w, h, a, page = 0]) => ({ t, x, y, w, h, a, page }))), appli).l), n)
})
test('un mot de caisse qui est aussi un article reste un article', () => {
  assert.equal(enMotsDeCaisse('CARTA  17,35', 'it'), 'CB  17,35')
  assert.equal(enMotsDeCaisse('CARTA IGIENICA  2,35', 'it'), 'CARTA IGIENICA  2,35')
  assert.equal(enMotsDeCaisse('CAJA BOMBONES  5,00', 'es'), 'CAJA BOMBONES  5,00')
  assert.equal(enMotsDeCaisse('CUOTA MENSUAL  45,00', 'es'), 'CUOTA MENSUAL  45,00')
  assert.equal(enMotsDeCaisse('CARD GAME  6.50', 'en'), 'CARD GAME  6.50')
  assert.equal(enMotsDeCaisse('SUMNE EUR  18,93', 'de'), 'TOTAL  18,93')
  assert.equal(enMotsDeCaisse('LINDENSTRASSE 8', 'de'), 'RUE 8')
  const r = lireTicket(['SUPERMERCATO BLU', 'CARTA IGIENICA  2,35', 'PANE  1,65', 'TOTALE  4,00', 'CONTANTI  5,00', 'RESTO  1,00'], JOUR)
  assert.deepEqual([r.total, r.sur, r.articles.map((a) => a.n)], [400, true, ['CARTA IGIENICA', 'PANE']])
})
test('la taxe de chaque pays confirme le total', () => {
  const dit = (...l) => { const r = lireTicket(l, JOUR); return [r.total, r.sur] }
  assert.deepEqual(dit('TANKSTELLE NORD', 'SUMME  62,92', 'MwSt 19%  10,05', 'VIELEN DANK'), [6292, true])
  assert.deepEqual(dit('TANKSTELLE NORD', 'SUMME  62,92', 'MwSt 19%  10,50', 'VIELEN DANK'), [6292, false])
  assert.deepEqual(dit('FRUTERIA LOLA', 'TOTAL  24,20', 'IVA 21%  4,20', 'GRACIAS'), [2420, true])
  // aux États-Unis, elle s'ajoute ; et le pourboire conseillé n'est pas ce qu'on a payé
  assert.deepEqual(dit("ROSIE'S DINER", 'Burger  57.90', 'Subtotal  57.90', 'Sales Tax 8.25%  4.78', 'TOTAL  $62.68', 'Suggested tip', '18% = $10.42'), [6268, true])
  // 1,234.56 et 1.234,56
  assert.deepEqual(dit('OAK FURNITURE STORE', 'Sofa  1,234.56', 'TOTAL  £1,234.56', 'CARD  £1,234.56'), [123456, true])
  assert.deepEqual(dit('ESCOLA GIRASSOL', 'VALOR A PAGAR  R$ 1.210,50', 'PIX  R$ 1.210,50', 'OBRIGADO'), [121050, true])
})
test('le mois d’abord en Amérique, le jour d’abord ailleurs', () => {
  const j = (d, ...l) => lireTicket(['HARDWARE STORE', d, 'SUBTOTAL  4.00', 'TOTAL  4.60', ...l, 'THANK YOU'], JOUR, 'en').jour
  assert.equal(j('11/12/2026 04:31 PM', 'CASH  $4.60'), '2026-11-12')
  assert.equal(j('11/12/2026 16:31', 'CASH  £4.60'), '2026-12-11')
  assert.equal(j('12/19/2026'), '2026-12-19')
  assert.equal(j('12/05/2026 04:31 PM'), '2026-12-05') // rien ne le dit : le plus proche d'aujourd'hui
  assert.equal(j('Dec 20, 2026'), '2026-12-20')
  assert.equal(lireTicket(['BACKEREI', '21.Dez 2026 08:10', 'SUMME  4,60', 'BAR  4,60'], JOUR).jour, '2026-12-21')
  assert.equal(lireTicket(['PADARIA', '22 de dezembro de 2026', 'TOTAL  4,60', 'DINHEIRO  4,60'], JOUR).jour, '2026-12-22')
})
test('le ticket espagnol s’appelle « factura simplificada », et reste un ticket ; ce qu’on écrit à la main se range dans sa langue', () => {
  assert.equal(papierDe(['SUPERMERCADO SOL', 'FACTURA SIMPLIFICADA 114', 'PAN  1,20', 'TOTAL  1,20', 'TARJETA  1,20']), 'ticket')
  assert.equal(papierDe(['Fontanería Vega S.L.', 'FACTURA Nº 12', 'Cliente: Ana', 'Total factura  20,00 €']), 'facture')
  assert.deepEqual(['Miete', 'Rent', 'Alquiler', 'Aluguel', 'Affitto', 'Tankstelle', 'Farmacia', 'Loyer'].map(posteDit), ['logement', 'logement', 'logement', 'logement', 'logement', 'transports', 'sante', 'logement'])
})
test('« 288 € » se lit « €288 » en anglais, sans virgule en trop', async () => {
  const { loadTs: charger } = await import('./loadTs.mjs'), { prixLocal, datesDites } = await charger('src/langues/dates.ts')
  assert.equal(prixLocal('288\u00a0€'), '288\u00a0€')
  const { parole } = await import('./langueNode.mjs')
  await parole.changerLangue('en')
  const m = await import('../src/langues/dates.ts')
  assert.equal(m.prixLocal('288\u00a0€'), '€288')
  assert.equal(m.prixLocal('1\u202f240,50\u00a0€'), '€1,240.50')
  await parole.changerLangue('fr')
})
