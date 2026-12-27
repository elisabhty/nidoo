// La monnaie de la maison (Elisa, 27 déc. : « la monnaie en fonction du pays détecté ») : quel pays, quelle monnaie ; comment elle s'écrit, se
// tape et se lit sur un ticket.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const D = await loadTs('src/lib/devise.ts')
const { lireTicket } = await loadTs('src/lib/ticket.ts')
const net = (t) => t.replace(/[\u00a0\u202f]/g, ' ')

test('le pays détecté donne la monnaie', () => {
  const v = [
    ['Europe/Paris', 'fr-FR', 'EUR'], ['Europe/London', 'en-GB', 'GBP'], ['America/New_York', 'en-US', 'USD'], ['America/Toronto', 'fr-CA', 'CAD'], ['America/Sao_Paulo', 'pt-BR', 'BRL'], ['America/Fortaleza', 'pt-BR', 'BRL'],
    ['Africa/Dakar', 'fr-FR', 'XOF'], ['Africa/Abidjan', 'fr-FR', 'XOF'], ['Africa/Douala', 'fr-FR', 'XAF'], ['Africa/Casablanca', 'fr-FR', 'MAD'], ['Africa/Algiers', 'fr-FR', 'DZD'], ['Africa/Tunis', 'fr-FR', 'TND'],
    ['Europe/Zurich', 'fr-CH', 'CHF'], ['Europe/Lisbon', 'pt-PT', 'EUR'], ['Europe/Madrid', 'es-ES', 'EUR'], ['Europe/Berlin', 'de-DE', 'EUR'], ['Europe/Rome', 'it-IT', 'EUR'], ['Europe/Brussels', 'fr-BE', 'EUR'],
    ['Indian/Reunion', 'fr-FR', 'EUR'], ['Pacific/Noumea', 'fr-FR', 'XPF'], ['America/Mexico_City', 'es-MX', 'MXN'], ['America/Martinique', 'fr-FR', 'EUR'], ['Asia/Tokyo', 'ja-JP', 'JPY'],
    ['Lune/Mer', 'fr-FR', 'EUR'], ['Lune/Mer', 'en-GB', 'GBP'], ['Lune/Mer', 'fr', 'EUR'],
  ]
  for (const [f, r, d] of v) assert.equal(D.deviseDetectee(f, r, null), d, `${f} ${r}`)
  // le pays qu'on a confirmé passe devant : en vacances à Marrakech, une maison de Paris reste en euros
  assert.equal(D.deviseDetectee('Africa/Casablanca', 'fr-FR', 'FR'), 'EUR')
  assert.equal(D.deviseDetectee('Europe/Paris', 'fr-FR', 'GB'), 'GBP')
  assert.equal(D.deviseDetectee('America/Toronto', 'fr-CA', 'US'), 'CAD')
})

test('un montant dans sa monnaie', () => {
  const v = [['EUR', 'fr', 8420, '84,20 €'], ['EUR', 'en', 8420, '€84.20'], ['EUR', 'de', 8420, '84,20 €'], ['GBP', 'en', 124005, '£1,240.05'], ['GBP', 'fr', 8420, '84,20 £'], ['BRL', 'pt', 8420, 'R$ 84,20'], ['BRL', 'fr', 8420, '84,20 R$'],
    ['XOF', 'fr', 1250000, '12 500 F CFA'], ['XOF', 'en', 1250000, '12,500 F CFA'], ['TND', 'fr', 1235, '12,350 DT'], ['MAD', 'fr', 8420, '84,20 DH'], ['EUR', 'fr', -2500, '−25,00 €'], ['GBP', 'en', -2500, '−£25.00'], ['JPY', 'en', 98000, '¥980']]
  for (const [d, l, c, t] of v) assert.equal(net(D.prix(c, false, d, l)), t, `${d} ${l}`)
  assert.equal(net(D.prix(41250, true, 'EUR', 'fr')), '413 €')
})

test('un montant tapé', () => {
  D.mettreDevise('XOF')
  for (const [t, c] of [['12500', 1250000], ['12.500', 1250000], ['12 500', 1250000], ['12 500 F CFA', 1250000], ['2000000', 200000000], ['0', null], ['-3', null]]) assert.equal(D.lirePrix(t), c, t)
  assert.equal(net(D.ecrireChamp(1250000)), '12 500')
  assert.equal(net(D.taper('450000')), '450 000')
  assert.equal(net(D.taper('450\u202f00')), '45 000')
  assert.equal(D.taper(''), '')
  assert.equal(D.lirePrix(D.taper('450000')), 45000000)
  assert.ok(D.pasDuMois() === 2500000 && !D.signeDevant())
  D.mettreDevise('TND')
  assert.equal(D.lirePrix('12,350'), 1235)
  D.mettreDevise('GBP')
  assert.equal(D.lirePrix('£84.20'), 8420)
  D.mettreDevise(null)
  assert.equal(D.devise(), 'EUR')
  assert.equal(D.lirePrix('99999999'), null)
})

const lire = (l, maison) => { const r = lireTicket(l, '2026-12-27', 'fr', maison); return [r.total, r.devise ?? maison] }
test('un ticket dans la monnaie de la maison', () => {
  // Dakar : pas de centimes
  assert.deepEqual(lire(['AUCHAN MERMOZ DAKAR', 'Tel : 33 869 12 00', 'Le 26/12/2026 a 18:42', 'RIZ PARFUME 5KG     4 500', 'HUILE 1L     1 750', 'LAIT POUDRE 400G     2 900', 'SAVON     850', 'TOTAL     10 000 FCFA', 'ESPECES     10 000', 'MERCI DE VOTRE VISITE'], 'XOF'), [1000000, 'XOF'])
  assert.deepEqual(lire(['SUPER U COCODY', 'Abidjan', '26/12/2026 11:05', '2 x 1.250 ATTIEKE     2.500', 'POULET FERMIER     6.500', 'TOMATES     1.200', 'TOTAL TTC     10.200', 'CARTE BANCAIRE     10.200'], 'XOF'), [1020000, 'XOF'])
  // Casablanca, Tunis, Montréal
  assert.deepEqual(lire(['MARJANE CASABLANCA', '26/12/2026 17:20', 'THE VERT     24,50', 'PAIN     6,00', 'POULET     58,90', 'TOTAL     89,40 DH', 'CARTE     89,40'], 'MAD'), [8940, 'MAD'])
  assert.deepEqual(lire(['MONOPRIX TUNIS', '26/12/2026 10:12', 'HUILE OLIVE 1L     18,500', 'THON     4,350', 'LAIT 1L     1,500', 'TOTAL     24,350', 'ESPECES     25,000', 'RENDU     0,650'], 'TND'), [2435, 'TND'])
  assert.deepEqual(lire(['METRO PLUS MONTREAL', '2026-12-26 14:03', 'LAIT 2L     4,99', 'PAIN     3,79', 'SOUS-TOTAL     8,78', 'TOTAL     8,78 $', 'INTERAC     8,78'], 'CAD'), [878, 'CAD'])
  // un ticket d'ailleurs se reconnaît
  assert.equal(lire(['MARJANE MARRAKECH', '26/12/2026 17:20', 'THE VERT     24,50 DH', 'PAIN     6,00 DH', 'TOTAL     30,50 DH', 'CARTE     30,50 DH'], 'EUR')[1], 'MAD')
  assert.equal(lire(['TESCO EXPRESS', '26/12/2026', 'MILK     £1.45', 'BREAD     £1.20', 'TOTAL     £2.65', 'CARD     £2.65'], 'EUR')[1], 'GBP')
  // et rien ne change à Paris
  assert.deepEqual(lire(['MONOPRIX', '26/12/2026 17:20', 'LAIT     1,45 €', 'PAIN     1,20 €', 'TOTAL     2,65 €', 'CB     2,65 €'], 'EUR'), [265, 'EUR'])
})

// ───── « Rien n'est converti… Corrige » (Elisa, 27 déc.) ─────
const C = await loadTs('src/lib/change.ts'), { deviseDuLieu } = await loadTs('src/lib/ticketPays.ts')
test('convertir au taux du jour : sans centimes, jamais zéro, et l’aller-retour tombe juste au centime', () => {
  assert.equal(C.convertir(1475, 'EUR', 'EUR'), 1475)
  assert.equal(C.convertir(65595700, 'XOF', 'EUR'), 100000, 'le franc CFA est fixe : 655,957 pour un euro')
  assert.equal(C.convertir(1000, 'EUR', 'XOF') % 100, 0)
  assert.equal(C.convertir(100, 'VND', 'EUR'), 1, 'une dépense ne disparaît pas')
  assert.equal(C.convertir(-2500, 'EUR', 'GBP'), -C.convertir(2500, 'EUR', 'GBP'))
  assert.ok(Math.abs(C.convertir(C.convertir(6245, 'EUR', 'GBP'), 'GBP', 'EUR') - 6245) <= 1)
  for (const d of Object.keys(D.DEVISES)) assert.ok(C.taux('EUR', d) > 0, d)
})
test('le prix des recettes : à la française en euros, au niveau du pays ailleurs', () => {
  assert.equal(C.prixIci(2.4, 'EUR'), 240)
  assert.equal(C.plafondIci(2, 'EUR'), 200)
  assert.equal(C.prixIci(2.4, 'XOF') % 10000, 0, 'deux chiffres suffisent : 1 100 F CFA')
  for (const d of Object.keys(D.DEVISES)) assert.ok(C.plafondIci(2, d) >= C.prixIci(1.99, d) * 0.97, `« moins de » dit vrai : ${d}`)
  // (moins cher à Dakar et à Casablanca qu'à Paris, plus cher à Genève et à Nouméa)
  for (const [d, moins] of [['XOF', true], ['MAD', true], ['CHF', false], ['XPF', false]]) assert.equal(C.convertir(C.prixIci(10, d), d, 'EUR') < 1000, moins, d)
})
test('un ticket sans signe : le pays se lit ailleurs', () => {
  const v = [
    ['GBP', ['GREENHAY FOODS', 'Unit 4, Mill Road', 'Leeds LS1 4AP', 'TOTAL 14.75']], ['GBP', ['THE CROWN', '12 High Street', 'LONDON', 'TOTAL 24.50']], ['GBP', ['CAFE', 'Tel +44 20 7946 0958', 'TOTAL 5.20']], ['USD', ['JOE S DINER', '245 W 45th St', 'New York, NY 10036', 'TOTAL 24.50']],
    ['CAD', ['DEPANNEUR', 'TPS 5% 0,50', 'TVQ 1,00', 'TOTAL 11,50']], ['CHF', ['BOULANGERIE', 'Rue du Rhône 12', '1204 Genève', 'TOTAL 12.40']], ['MAD', ['EPICERIE', '20 bd Zerktouni', '20000 CASABLANCA', 'TOTAL 24,50']], ['TND', ['SUPERETTE', 'Av Bourguiba', 'TUNIS', 'TOTAL 12,400']], ['XOF', ['BOUTIQUE', 'DAKAR PLATEAU', 'TOTAL 5 500']], ['MXN', ['OXXO TULUM', 'TOTAL 52.00']],
    // à Paris, un nom qui voyage ne suffit pas
    [null, ['RESTAURANT CASABLANCA', 'Tel 01 45 67 89 10', 'TAJINE 12,00']], [null, ['LITTLE TOKYO', 'SUSHI 12,00']], [null, ['CAFE DE GENEVE', 'CAFE 2,00']], [null, ['EPICERIE DU MONDE', 'VIN SUISSE', 'AVOCAT PEROU 1,20']], [null, ['ISTANBUL KEBAB', '4 BD DE STRASBOURG', 'TOTAL 8,50']], [null, ['PNEUS SERVICE 91', 'OR 77120', 'MONTAGE 30,00']],
    ['EUR', ['LE MARRAKECH', '12 rue des Lilas', '69003 LYON', 'COUSCOUS 14,50']], ['EUR', ['BOULANGERIE DUPONT', '14 RUE DE LONDRES', '75009 PARIS']], ['EUR', ['PIZZERIA NAPOLI', '8 PLACE D’ALGER', '30000 NIMES']], ['EUR', ['LONDRES COIFFURE', '3 AVENUE DE NEW YORK', 'PARIS']],
  ]
  for (const [d, l] of v) assert.equal(deviseDuLieu(l), d, l.join(' / '))
  // « $ » à Mexico est un peso ; et une gourde n'est pas une monnaie
  assert.equal(lire(['ABARROTES LUPITA', 'PUEBLA', '26/12/2026', 'LECHE     28.50', 'PAN     22.00', 'TOTAL     $50.50', 'EFECTIVO     $50.50'], 'EUR')[1], 'MXN')
  assert.equal(lireTicket(['DECATHLON', '26/12/2026', 'GOURDE INOX     12,00', 'TOTAL     12,00', 'CB     12,00'], '2026-12-27', 'fr', 'EUR').devise, null)
  // la monnaie choisie à la main l'emporte, et « 12 500 » devient un total
  const t = ['CHEZ AWA', '26/12/2026', 'THIEBOUDIENNE     3 500', 'BISSAP     1 000', 'TOTAL     4 500', 'ESPECES     5 000', 'RENDU     500']
  assert.equal(lireTicket(t, '2026-12-27', 'fr', 'EUR').total, null)
  assert.equal(lireTicket(t, '2026-12-27', 'fr', 'EUR', 'XOF').total, 450000)
})
