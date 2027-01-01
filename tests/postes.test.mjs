// Beaucoup plus de catégories, chacune avec son Mochi (Elisa, 2 janv. : « il en faudrait beaucoup plus […] là c'est shopping »).
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readdirSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const B = await loadTs('src/lib/budget.ts'), { lireTicket, posteDit } = await loadTs('src/lib/ticket.ts'), { posteDeLaMarque } = await loadTs('src/lib/postes.ts')

test('le ticket New Balance d’Elisa : Shopping, et le nom du magasin, pas « Spécimen »', () => {
  const r = lireTicket(['SPÉCIMEN', 'ACHAT FICTIF', 'NEW BALANCE', 'PARIS', '02/01/2027 15:12', 'NB 574 GRIS T39      110,00', 'TOTAL TTC      110,00', 'CB      110,00'], '2027-01-02')
  assert.deepEqual([r.ou, r.poste, r.total, r.jour], ['New Balance', 'shopping', 11000, '2027-01-02'])
})
test('les enseignes : en France et ailleurs', () => {
  const vus = { shopping: ['Zara', 'H&M', 'Vinted', 'Shein', 'Nike', 'C&A', 'El Corte Inglés'], deco: ['Zara Home', 'Ikea', 'Maisons du Monde'], beaute: ['Sephora', 'Nocibé'], telephone: ['Orange', 'SFR', 'Free Mobile'], abonnements: ['Netflix', 'Spotify', 'Disney+'], hightech: ['Fnac', 'Darty', 'Apple Store'],
    resto: ['McDo', 'Burger King', 'Uber Eats'], sport: ['Decathlon', 'Basic-Fit'], animaux: ['Maxi Zoo'], travaux: ['Leroy Merlin', 'Castorama'], carburant: ['TotalEnergies', 'Shell'], voiture: ['Norauto'], transports: ['SNCF'], vacances: ['Airbnb'], energie: ['EDF'], impots: ['Impôts'], courses: ['Lidl', 'Carrefour'] }
  for (const [k, l] of Object.entries(vus)) for (const n of l) assert.equal(posteDit(n), k, n)
  // « Oranges » s'achète au marché, « Zara » n'est pas dans « Zarata »
  assert.deepEqual(['ORANGES 1KG', 'ZARATA', 'TARGETTE', ''].map(posteDeLaMarque), [null, null, null, null])
})
test('ce qu’on écrit à la main, dans six langues', () => {
  const vus = { 'Vêtements': 'shopping', 'Chaussures de Tom': 'shopping', 'Clothes': 'shopping', 'Ropa': 'shopping', 'Roupas': 'shopping', 'Abbigliamento': 'shopping', 'Kleidung': 'shopping', 'Hairdresser': 'beaute', 'Peluquería': 'beaute', 'Friseur': 'beaute', 'Gym': 'sport', 'Palestra': 'sport',
    'Vétérinaire': 'animaux', 'Tierarzt': 'animaux', 'Électricité': 'energie', 'Plombier': 'travaux', 'Parking': 'voiture', 'Crèche': 'bebe', 'Judo': 'sport', 'Hôtel': 'vacances', 'Taxe foncière': 'impots', 'Pressing': 'menage', 'Travaux': 'travaux', 'Fleurs': 'cadeaux', 'Billets d’avion': 'vacances', 'iPhone': 'hightech', 'Cours de piano': 'loisirs' }
  for (const [n, k] of Object.entries(vus)) assert.equal(posteDit(n), k, n)
})
test('chaque catégorie a son Mochi, et un seul nom ; les huit d’avant gardent leur clé', () => {
  assert.ok(B.POSTES.length >= 35)
  assert.equal(new Set(B.POSTES.map((p) => p.nom)).size, B.POSTES.length)
  for (const p of B.POSTES) assert.ok(existsSync(`public/art/${p.art}.webp`), p.k)
  for (const k of ['courses', 'logement', 'enfants', 'transports', 'sante', 'sorties', 'cadeaux', 'autres']) assert.equal(B.posteDe(k).k, k)
  assert.equal(B.posteDe('venue-plus-tard').k, 'autres')
})
test('les plus utilisées d’abord, celle qui est choisie toujours là', () => {
  const d = (poste, jour) => ({ poste, jour })
  assert.deepEqual(B.postesFrequents([], null).slice(0, 3), ['courses', 'shopping', 'resto'])
  const l = [d('animaux', '2026-12-01'), d('animaux', '2026-12-08'), d('jardin', '2026-11-02'), d('impots', '2026-02-02'), d('autres', '2026-12-02')]
  assert.deepEqual(B.postesFrequents(l, null).slice(0, 3), ['animaux', 'jardin', 'courses'])
  assert.ok(!B.postesFrequents(l, null).includes('impots') && B.postesFrequents(l, 'impots').includes('impots'))
  assert.equal(B.postesFrequents(l, 'impots').length, B.postesFrequents(l, null).length)
})
test('tous les Mochi dessinés servent, et toutes les images demandées existent', async () => {
  const { CATEGORIES } = await loadTs('src/lib/categories.ts'), { ICONES_LISTE, iconeListe } = await loadTs('src/lib/envies.ts'), { MOCHIS, stickerUrl, nomSticker } = await loadTs('src/lib/stickers.ts')
  const la = (art) => assert.ok(existsSync(`public/art/${art}.webp`), art)
  for (const c of CATEGORIES) la(c.art)
  for (const i of ICONES_LISTE) la(i.art)
  assert.equal(new Set(ICONES_LISTE.map((i) => i.k)).size, ICONES_LISTE.length)
  assert.equal(iconeListe('autre:Liste|z')?.label, 'Vélo')
  for (const m of MOCHIS) { assert.ok(existsSync(`public/${stickerUrl(m).slice(2)}`), m); assert.match(m, /^[a-z][a-z0-9-]{0,39}$/); assert.notEqual(nomSticker(m), 'Sticker') }
  assert.ok(readdirSync('public/art/mochi').length >= 54)
})
