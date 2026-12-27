// Soixante-treize papiers inventés pour l'essai (Elisa, 27 déc. : « fais passer 30 documents partout dans l'appli pour voir s'il est robuste ») :
// factures, tickets, invitations, recettes, envies, emplois du temps. papiers.json : les mots et leur place, tels que l'iPhone (« apple »)
// et le lecteur de l'appli (« appli », « mots ») les ont vus sur la photo ou le PDF ; et ce qu'il fallait comprendre.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

process.env.TZ = 'Europe/Paris'
const P = JSON.parse(readFileSync(new URL('./papiers.json', import.meta.url), 'utf8'))
const mots = (l) => l.map(([t, x, y, w, h, a, page = 0]) => ({ t, x, y, w, h, a, page }))
const JOUR = '2026-12-27', LE = new Date(2026, 11, 27, 9), net = (t) => t.replace(/[’‘]/g, "'").replace(/–/g, '-').toLowerCase()
const { lireTicket } = await loadTs('src/lib/ticket.ts')
const { papierDe, dArgent } = await loadTs('src/lib/facture.ts')
const { lireEvenement } = await loadTs('src/lib/lecture/evenement.ts')
const { lireEnvie } = await loadTs('src/lib/lecture/envie.ts')
const { lireRecette } = await loadTs('src/lib/lecture/recette.ts')
const { lireEmploi } = await loadTs('src/lib/lecture/emploi.ts')
const { dejaNote } = await loadTs('src/lib/budget.ts')
const factures = Object.entries(P).filter(([, d]) => d.vrai), autres = Object.entries(P).filter(([, d]) => !d.vrai)

for (const [nom, d] of factures) for (const lecteur of ['apple', 'appli']) if (d[lecteur]) test(`${nom} (${lecteur}) : combien, quand, à qui, pour quoi`, () => {
  const r = lireTicket(mots(d[lecteur]), JOUR), v = d.vrai
  if (v.total !== null) assert.equal(r.total, v.total)
  else assert.equal(r.sur, false) // (mal imprimé : il ne s'est pas trompé sans le dire)
  assert.equal(r.jour, v.jour)
  assert.equal(net(r.ou), net(v.ou))
  if (v.poste) assert.equal(r.poste, v.poste)
  // le nom de celui qui reçoit la facture, ou de son enfant, ne se garde nulle part
  assert.ok(!/FONTAINE|KERMAREC|BERTIER|CORDIER|HADDAD/i.test(JSON.stringify(r)), JSON.stringify(r))
})

test('une facture ou un ticket donné ailleurs ne devient ni un cadeau, ni une recette, ni un cours', () => {
  for (const [nom, d] of factures) {
    const m = mots(d.apple), e = lireEnvie(m)
    assert.ok(e.genre === 'rien' || (nom === 'b08-restaurant' && e.genre === 'resto'), `${nom} : ${e.genre} ${e.titre}`)
    assert.equal(lireRecette(m), null, nom)
    assert.ok(lireEmploi(m).length < 2, nom)
  }
})
test('dans l’agenda, une facture est le jour où il faut la payer ; déjà payée ou passée, rien', () => {
  const a = (n) => { const r = lireEvenement(mots(P[n].apple), LE); return [r.titre, r.date, r.note.replace(/\s/g, ' '), r.argent] }
  assert.deepEqual(a('b01-electricite'), ['Prélèvement Voltéo Énergie', '2027-01-08', '124,83 €', 'facture'])
  assert.deepEqual(a('b04-cantine'), ['Facture Ville de Montfleury', '2026-12-28', '94,70 €', 'facture'])
  assert.deepEqual(a('b07-garage'), ['', '', '', 'facture'])
  assert.deepEqual(a('b09-supermarche'), ['', '', '', 'ticket'])
  // « prochain contrôle avant le 16/12/2028 » n'est pas une facture à payer
  assert.equal(a('d13-controle')[1], '')
  // un séjour réservé reste un séjour
  assert.equal(lireEvenement(mots(P['d04-gite'].apple), LE).date_fin, '2027-02-27')
})
test('ce qui n’est pas une facture reste ce que c’est', () => {
  for (const [nom, d] of autres) assert.equal(dArgent(d.mots.map((m) => m[0])), null, nom)
  const a = (n) => { const r = lireEvenement(mots(P[n].mots), LE); return [r.titre, r.date, r.heure, r.heure_fin] }
  assert.deepEqual(a('a01-parents-profs'), ['Rencontre parents-professeurs, classe de 5e B', '2027-01-21', '17:30', '20:00'])
  assert.deepEqual(a('a02-spectacle'), ['Le Petit Prince et l’Étoile', '2027-02-14', '15:00', ''])
  assert.deepEqual(a('a03-anniversaire'), ['Anniversaire de Jade', '2027-01-30', '14:00', '17:30'])
  assert.deepEqual(a('a05-judo'), ['Tournoi de judo', '2027-01-23', '08:45', ''])
  assert.deepEqual(a('f03-mariage').slice(0, 3), ['Mariage de Salomé et Bastien', '2027-06-12', '15:00'])
  const r = (n) => { const x = lireRecette(mots(P[n].mots)); return x && [x.nom, x.parts, x.minutes, x.ingredients.length, x.etapes.length] }
  assert.deepEqual(r('r01-livre'), ['Lasagnes aux courgettes et à la ricotta', 6, 75, 11, 5])
  assert.deepEqual(r('r02-mamie'), ['Gâteau au yaourt de Mamie', 4, 50, 7, 4])
  assert.deepEqual(r('r03-blog'), ['Curry de pois chiches express', 4, 25, 7, 4])
  assert.deepEqual(r('r04-fiche'), ['Soupe de potiron au gingembre', 4, 40, 6, 4])
  assert.deepEqual(r('f04-crepes'), ['Pâte à crêpes', 4, 75, 5, 3])
  assert.deepEqual(r('f05-chili'), ['Chili sin carne', 6, 60, 7, 3])
  // (une cuillère à café n'est pas une cuillère à soupe)
  assert.deepEqual(lireRecette(mots(P['r03-blog'].mots)).ingredients[4], { nom: 'Curry', qty: 2, unit: 'cac', placard: true })
  for (const n of ['a01-parents-profs', 'v02-jouet', 'v03-resto', 'f06-livre', 'f07-escape']) assert.equal(r(n), null, n)
  const e = (n) => { const x = lireEnvie(mots(P[n].mots)); return [x.genre, x.titre, x.prix] }
  assert.deepEqual(e('v02-jouet'), ['cadeau', 'Circuit à billes en bois, 86 pièces', '34,90 €'])
  assert.deepEqual(e('v03-resto').slice(0, 2), ['resto', 'Chez Marguerite'])
  assert.deepEqual(e('f07-escape').slice(0, 2), ['lieu', 'Mission Pharaon'])
  assert.equal(e('a04-train')[0], 'rien')
  assert.deepEqual(['t01-college', 't02-primaire', 't03-lycee', 't04-maternelle'].map((n) => lireEmploi(mots(P[n].mots)).length), [26, 18, 26, 20])
})
test('un acompte, un avoir, un devis, un chiffre mal lu', () => {
  assert.equal(papierDe(['Maison Verdier  AVOIR n° 12', 'Client : Zoé']), 'avoir')
  assert.equal(papierDe(['EPICERIE', 'PAIN  1,20', 'TOTAL  1,20', 'Vous pouvez avoir un sac']), 'ticket')
  assert.equal(lireTicket(mots(P['c16-devis'].apple), JOUR).papier, 'devis')
  // « З 272,50 » : le premier chiffre lu comme une lettre russe, ou perdu ; le total moins l'acompte le retrouve
  const solde = (x) => lireTicket(['Ateliers Brunel  Facture de solde F-3308', 'Le 18.12.2026', 'Total HT  4 250,00 €', 'TVA 10%  425,00 €', 'Total TTC  4 675,00 €', 'Acompte versé  1 402,50 €', `Solde à payer  ${x}`], JOUR)
  for (const x of ['3 272,50 €', 'З 272,50 €', '272,50 €']) assert.deepEqual([solde(x).total, solde(x).sur], [327250, true], x)
  // le total et la carte se sont lus pareil, mais les articles ne font pas ça : on demande de vérifier
  assert.equal(lireTicket(['AUX DEUX EPIS', 'BAGUETTE  2,40', 'BUCHE  36,80', 'TOTAL  39,28', 'CB  39,28'], JOUR).sur, false)
})
test('le loyer noté « chaque mois », puis sa quittance : déjà noté', () => {
  const l = [{ id: 'a', total: 72500, jour: '2026-12-05', mensuel: true }, { id: 'b', total: 4998, jour: '2026-11-12', mensuel: false }]
  assert.equal(dejaNote({ id: 'x', total: 72500, jour: '2026-12-31' }, l)?.id, 'a')
  assert.equal(dejaNote({ id: 'x', total: 72500, jour: '2027-01-05' }, l), undefined)
  assert.equal(dejaNote({ id: 'x', total: 4998, jour: '2026-12-05' }, l), undefined)
})
