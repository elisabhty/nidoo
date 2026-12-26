import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { piecesParEvenement, nomPiece, pieceDeCarte } = await loadTs('src/lib/piecesAgenda.ts')

test('une image, un PDF et un format inconnu gardent un libellé fidèle au type, quel que soit le nom', () => {
  const pieces = piecesParEvenement([
    { event_id: 'photo', type: 'image/jpeg', nom: 'Billet' },
    { event_id: 'capture', type: 'image/png', nom: 'QR' },
    { event_id: 'convocation', type: 'application/pdf' },
    { event_id: 'autre', type: 'application/octet-stream' },
  ])
  assert.equal(pieces.get('photo').libelle, 'Image')
  assert.equal(pieces.get('capture').format, 'image')
  assert.equal(pieces.get('convocation').libelle, 'PDF')
  assert.equal(pieces.get('autre').libelle, 'Fichier')
  assert.equal(pieces.get('absent'), undefined)
})

test('plusieurs pièces ouvrent la fiche, dans les deux ordres, sans mélanger les événements', () => {
  const image = { event_id: 'a', type: 'image/webp' }
  const pdf = { event_id: 'a', type: 'application/pdf' }
  for (const lot of [[image, pdf], [pdf, image], [image, image]]) {
    const pieces = piecesParEvenement([...lot, { ...pdf, event_id: 'b' }])
    assert.deepEqual(pieces.get('a'), { format: 'fichiers', nombre: 2, libelle: '2 fichiers' })
    assert.equal(pieces.get('b').libelle, 'PDF')
  }
  assert.equal(piecesParEvenement([]).size, 0)
})

test('la visionneuse conserve un nom lisible et un libellé de secours adapté', () => {
  assert.equal(nomPiece({ nom: 'Plan_de%20table.PDF', type: 'application/pdf' }), 'Plan de table')
  assert.equal(nomPiece({ nom: 'Mon_QR_code.png', type: 'image/png' }), 'Mon QR code')
  assert.equal(nomPiece({ nom: '', type: 'image/jpeg' }), 'Image')
  assert.equal(nomPiece({ nom: '', type: 'application/pdf' }), 'PDF')
})

test('sur la carte, « Billet » seulement quand le nom le dit ; sinon les mots de la fiche', () => {
  const pdf = (nom) => [{ type: 'application/pdf', nom }], image = (nom) => [{ type: 'image/jpeg', nom }]
  for (const nom of ['Billet', 'e-billet SNCF', 'eticket_42', 'TICKETS concert', 'Carte d’embarquement', 'boarding-pass']) assert.equal(pieceDeCarte(pdf(nom)), 'billet', nom)
  assert.equal(pieceDeCarte(pdf('Ordonnance Léa')), 'pdf')
  assert.equal(pieceDeCarte(image('IMG_4328')), 'image')
  assert.equal(pieceDeCarte(image(null)), 'image')
  assert.equal(pieceDeCarte([{ type: 'application/octet-stream', nom: 'plan' }]), 'fichier')
  assert.equal(pieceDeCarte([...pdf('Ordonnance'), ...image('')]), 'fichiers')
  assert.equal(pieceDeCarte([...pdf('Plan'), ...image('Ticket')]), 'billet')
  assert.equal(pieceDeCarte([]), null)
})
