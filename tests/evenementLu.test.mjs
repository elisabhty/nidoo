import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { evenementLu, RIEN, MOCHI_LIT, SOUCIS } = await loadTs('src/lib/evenementLu.ts')
const T = new Date(2026, 11, 26, 10, 0)
const lire = (l) => evenementLu(l, 'fam', T)
const local = (iso) => { const d = new Date(iso); return [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()].join('-') }

test('un billet complet : tout est rempli, rien à vérifier', () => {
  const { modele, aVerifier } = lire({ genre: 'sortie', titre: 'Concert', date: '2027-01-16', heure: '20:30', lieu: 'Zénith', note: 'Portes à 19 h', lien: 'https://x.fr' })
  assert.equal(local(modele.starts_at), '2027-1-16-20-30')
  assert.equal(modele.all_day, false)
  assert.equal(modele.description, 'Portes à 19 h\nhttps://x.fr')
  assert.deepEqual(aVerifier, { sansDate: false, mot: null })
})

test('pas de date : elle reste à choisir, plus de samedi inventé', () => {
  const a = lire({ genre: 'sortie', titre: 'Spectacle', heure: '15:00' })
  assert.deepEqual(a.aVerifier, { sansDate: true, mot: 'Date non trouvée. Choisis le jour.' })
  assert.equal(a.modele.all_day, false)
  const b = lire({ genre: 'sortie', titre: 'Spectacle' })
  assert.equal(b.aVerifier.mot, 'Date et heure non trouvées. Choisis le jour.')
  assert.equal(b.modele.all_day, true, 'et pas d’heure inventée non plus')
})

test('une expo dont on ne lit que la fin : la fin se note, on choisit le jour où on y va', () => {
  const { modele, aVerifier } = lire({ genre: 'sortie', titre: 'Monet', date_fin: '2027-05-01', lien: 'https://x.fr' })
  assert.deepEqual(aVerifier, { sansDate: true, mot: 'C’est jusqu’au 1er mai 2027. Choisis le jour où tu y vas.' })
  assert.equal(modele.ends_on, null)
  assert.equal(modele.description, 'Jusqu’au 1er mai 2027\nhttps://x.fr')
  assert.match(lire({ genre: 'sortie', titre: 'Monet', date_fin: '2026-05-01' }).aVerifier.mot, /^Date et heure non trouvées/, 'déjà finie : on n’en parle pas')
})

test('une heure manquante, une date passée : dit une fois, sans bloquer', () => {
  assert.equal(lire({ genre: 'rdv', titre: 'Dentiste', date: '2027-01-08' }).aVerifier.mot, 'Heure non trouvée. Ajoute-la si tu la connais.')
  assert.equal(lire({ genre: 'sortie', titre: 'Concert', date: '2025-01-16', heure: '20:30' }).aVerifier.mot, 'Cette date est déjà passée. Vérifie-la.')
  // sur plusieurs jours, ou commencé et pas fini : rien à dire
  assert.equal(lire({ genre: 'vacances', titre: 'Ski', date: '2027-02-06' }).aVerifier.mot, null)
  assert.equal(lire({ genre: 'sortie', titre: 'Expo', date: '2026-12-01', date_fin: '2027-02-01' }).aVerifier.mot, null)
  assert.equal(lire({ genre: 'sortie', titre: 'Aujourd’hui', date: '2026-12-26', heure: '08:00' }).aVerifier.mot, null)
})

test('« Le créer à la main », sans rien : la date à choisir, et pas de reproche', () => {
  const { modele, aVerifier } = lire({})
  assert.equal(modele.title, '')
  assert.deepEqual(aVerifier, { sansDate: true, mot: null })
  assert.equal(modele.kind, 'sortie')
  assert.equal(lire({ genre: 'rien', titre: 'Page' }).modele.kind, 'sortie')
})

test('jamais d’impasse : chaque source a son conseil et son geste ; rien ne parle de « Panda » ni d’IA', () => {
  for (const s of ['lien', 'photo', 'pdf', 'texte', 'qr']) assert.ok(MOCHI_LIT[s].startsWith('Mochi') && RIEN[s].conseil && RIEN[s].bouton && RIEN[s].reprise)
  const tout = JSON.stringify([RIEN, MOCHI_LIT, SOUCIS])
  assert.doesNotMatch(tout, /Panda|\bIA\b|manuellement|analyse/i)
  for (const c of ['reseau', 'lien', 'page', 'document', 'gros', 'limite', 'indisponible']) assert.ok(SOUCIS[c].titre.length <= 34, c)
})

test('l’heure de fin lue se garde dans les notes', () => {
  const lu = (o) => evenementLu({ genre: 'evenement', titre: 'Anniversaire de Léo', date: '2027-01-16', heure: '14:30', heure_fin: '17:30', ...o }, 'f', new Date(2026, 11, 27)).modele.description
  assert.equal(lu({}), 'Jusqu’à 17h30')
  assert.equal(lu({ note: 'Prendre un maillot' }), 'Jusqu’à 17h30\nPrendre un maillot')
  assert.equal(lu({ date_fin: '2027-01-18' }), null)
  assert.equal(lu({ heure: '' }), null)
})

test('une facture à payer : le jour, et pour soi d’abord', () => {
  const { modele, aVerifier } = evenementLu({ genre: 'evenement', titre: 'Facture Rivoire Plomberie', date: '2027-01-13', argent: 'facture', note: '292,50 €' }, 'f', new Date(2026, 11, 27))
  assert.equal(modele.visibilite, 'prive')
  assert.equal(aVerifier.mot, 'C’est le jour où payer. Personne d’autre ne le voit.')
})
