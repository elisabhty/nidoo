import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { SECOURS, UTILES, URGENCES, lienUrgence, libelleUrgence, lienPrevenir, messagePrevenir, messageDernierePosition, messageSms114, lienCarte, urgenceDuChemin } = await loadTs('src/lib/urgences.ts')
const { numeroValable, afficherNational } = await loadTs('src/lib/telephone.ts')
const { texteBan, textePhoton, coordonnees, phraseSms } = await loadTs('src/lib/adresseExacte.ts')
const { enregistrerContact, retirerContact, roleContact, initiale, doublonDe, sousTitreContact, LIENS, manqueContact, numeroContactValable } = await loadTs('src/lib/contactsUrgence.ts')

test('les secours d’abord, le 112 en tête ; tous les numéros composables', () => {
  assert.deepEqual(SECOURS.map((u) => u.numero), ['112', '15', '17', '18', '114'])
  assert.deepEqual(UTILES.map((u) => u.numero), ['0140054848', '3237', '119', '3018', '3919', '3114', '115'])
  for (const u of URGENCES) assert.ok(numeroValable(u.numero), u.numero)
  assert.equal(new Set(URGENCES.map((u) => u.numero)).size, URGENCES.length)
})

test('un appel, sauf le 114 qui ouvre Messages, l’adresse déjà écrite', () => {
  assert.equal(lienUrgence(SECOURS[1]), 'tel:15')
  const sms = SECOURS.find((u) => u.numero === '114')
  assert.equal(lienUrgence(sms), `sms:114&body=${encodeURIComponent(messageSms114(null))}`)
  assert.equal(lienUrgence(sms, 'Mon adresse : 3 Rue des Lilas, 74000 Annecy. '), 'sms:114&body=Mon%20adresse%20%3A%203%20Rue%20des%20Lilas%2C%2074000%20Annecy.%20')
  assert.equal(lienUrgence(UTILES[0]), 'tel:0140054848')
})

test('le brouillon 114 existe sans position et contient les informations à compléter', () => {
  const sans = messageSms114(null)
  assert.match(sans, /Situation : /)
  assert.match(sans, /Lieu .* : /)
  assert.match(sans, /Étage \/ accès : /)
  assert.match(sans, /Nom et âge de la victime : /)
  assert.doesNotMatch(sans, /GPS/)
  const avec = messageSms114({ adresse: '3 Rue des Lilas, 74000 Annecy', lat: 45.9029, lon: 6.1269 })
  assert.match(avec, /3 Rue des Lilas, 74000 Annecy/)
  assert.match(avec, /45\.90290, 6\.12690/)
  assert.match(messageSms114({ adresse: null, lat: 0, lon: 0 }), /0\.00000, 0\.00000/)
  const sms = SECOURS.find((u) => u.numero === '114')
  assert.equal(decodeURIComponent(lienUrgence(sms, avec).split('&body=')[1]), avec)
  assert.equal(lienUrgence(SECOURS[0], avec), 'tel:112')
})

test('ce que lit VoiceOver', () => {
  assert.equal(libelleUrgence(SECOURS[1], '15'), 'Appeler le 15, SAMU : urgence médicale')
  assert.equal(libelleUrgence(SECOURS[0], '112'), 'Appeler le 112, Urgence européenne : en cas de doute')
  assert.match(libelleUrgence(SECOURS[4], '114'), /^Écrire un SMS au 114/)
  assert.equal(libelleUrgence(UTILES[1], '3237'), 'Appeler le 3237, Pharmacie de garde : numéro payant, 0,35 € la minute')
  const ap = UTILES[0]
  assert.equal(libelleUrgence(ap, afficherNational(ap.numero)), 'Appeler le centre antipoison, 01 40 05 48 48 : produit, plante ou médicament avalé')
})

test('prévenir mes proches : Messages avec eux en destinataires, le message et ma position écrits', () => {
  const msg = messagePrevenir({ adresse: '3 Rue des Lilas, 74000 Annecy', lat: 45.9029, lon: 6.1269 })
  assert.equal(msg, 'J’ai besoin d’aide. Je suis ici : 3 Rue des Lilas, 74000 Annecy https://maps.apple.com/?ll=45.90290,6.12690&q=Ma%20position')
  assert.equal(messagePrevenir(null), 'J’ai besoin d’aide. Appelle-moi dès que tu peux.')
  assert.equal(lienPrevenir(['06 12 34 56 78'], 'Aide'), 'sms:0612345678&body=Aide')
  assert.equal(lienPrevenir(['06 12 34 56 78', '+33 6 98 76 54 32'], 'Aide'), 'sms://open?addresses=0612345678,+33698765432/&body=Aide')
  assert.equal(lienCarte(-21.1, 55.5), 'https://maps.apple.com/?ll=-21.10000,55.50000&q=Ma%20position')
})

test('ancienne position aux proches : horodatage et expiration au bout de cinq minutes', () => {
  const date = new Date(2026, 11, 3, 20, 24)
  const ancienne = { lat: 45.9029, lon: 6.1269, quand: date.toISOString() }
  const msg = messageDernierePosition(ancienne, date.getTime() + 299999)
  assert.match(msg, /Dernière position connue le 3 déc\. à 20 h 24/)
  assert.match(msg, /https:\/\/maps\.apple\.com/)
  assert.doesNotMatch(msg, /Je suis ici/)
  assert.equal(messageDernierePosition(ancienne, date.getTime() + 300000), messagePrevenir(null))
  assert.equal(messageDernierePosition(ancienne, date.getTime() - 1), messagePrevenir(null))
  assert.equal(messageDernierePosition({ ...ancienne, quand: '' }, date.getTime()), messagePrevenir(null))
  assert.equal(messageDernierePosition(null, date.getTime()), messagePrevenir(null))
})

test('mes contacts d’urgence : le principal en tête', () => {
  const a = { id: 'a', nom: 'Maman', numero: '06 12 34 56 78' }
  const b = { id: 'b', nom: 'Papa', numero: '0698765432' }
  let l = enregistrerContact([], a, true)
  assert.deepEqual(l, [{ id: 'a', nom: 'Maman', numero: '0612345678' }])
  l = enregistrerContact(l, b, false)
  assert.deepEqual(l.map((c) => c.id), ['a', 'b'])
  l = enregistrerContact(l, b, true)
  assert.deepEqual(l.map((c) => c.id), ['b', 'a'])
  // il n'est plus principal : il cède la tête au suivant
  l = enregistrerContact(l, { ...b, nom: 'Papa ' }, false)
  assert.deepEqual(l.map((c) => [c.id, c.nom]), [['a', 'Maman'], ['b', 'Papa']])
  assert.deepEqual(retirerContact(l, 'a').map((c) => c.id), ['b'])
  assert.equal(roleContact(0), 'Contact principal')
  assert.equal(roleContact(1), 'Contact secondaire')
  assert.equal(initiale(' julie'), 'J')
})

test('un contact d’urgence : son lien avec moi, et jamais deux fois le même numéro', () => {
  const a = { id: 'a', nom: 'Maman', numero: '0612345678', lien: ' Parent ' }
  let l = enregistrerContact([], a, true)
  assert.deepEqual(l, [{ id: 'a', nom: 'Maman', numero: '0612345678', lien: 'Parent' }])
  // sans lien : pas de champ vide gardé
  l = enregistrerContact(l, { id: 'b', nom: 'Julie', numero: '0698765432', lien: '  ' }, false)
  assert.deepEqual(l[1], { id: 'b', nom: 'Julie', numero: '0698765432' })
  assert.equal(sousTitreContact(l[0], 0), 'Contact principal · Parent')
  assert.equal(sousTitreContact(l[1], 1), 'Contact secondaire')
  assert.ok(LIENS.includes('Voisin(e)'))
  // « +33 6… » et « 06… » : le même numéro
  assert.equal(doublonDe(l, '+33612345678')?.id, 'a')
  assert.equal(doublonDe(l, '+33612345678', 'a'), null)
  assert.equal(doublonDe(l, '0711223344'), null)
  // un seul contact principal : celui de tête
  l = enregistrerContact(l, l[1], true)
  assert.deepEqual(l.map((c) => c.id), ['b', 'a'])
})

test('l’adresse à dire aux secours : le numéro de la rue et le code postal', () => {
  assert.deepEqual(texteBan({ type: 'housenumber', name: '3 Rue des Lilas', housenumber: '3', street: 'Rue des Lilas', postcode: '74000', city: 'Annecy' }), { rue: '3 Rue des Lilas', ville: '74000 Annecy' })
  assert.deepEqual(texteBan({ type: 'municipality', name: 'Annecy', postcode: '74000', city: 'Annecy' }), { rue: null, ville: '74000 Annecy' })
  assert.equal(texteBan(undefined), null)
  assert.deepEqual(textePhoton({ housenumber: '12', street: 'Via Roma', postcode: '10121', city: 'Torino' }), { rue: '12 Via Roma', ville: '10121 Torino' })
  assert.equal(coordonnees(45.9029, 6.1269), '45,90290° N · 6,12690° E')
  assert.equal(phraseSms({ rue: '3 Rue des Lilas', ville: '74000 Annecy' }), 'Mon adresse : 3 Rue des Lilas, 74000 Annecy. ')
  assert.equal(phraseSms(null), null)
})

test('le widget « Urgences » : chaque bouton ouvre ce qu’il faut', () => {
  assert.equal(urgenceDuChemin('urgences/appeler'), 'appeler')
  assert.equal(urgenceDuChemin('urgences'), 'appeler')
  assert.equal(urgenceDuChemin('urgences/prevenir'), 'prevenir')
  assert.equal(urgenceDuChemin('urgences/contact'), 'contact')
  assert.equal(urgenceDuChemin('urgences/autre'), 'appeler')
  assert.equal(urgenceDuChemin('ouest'), null)
  assert.equal(urgenceDuChemin('agenda/123'), null)
})


test('le formulaire exige un nom et un numéro personnel complet, sans doublon', () => {
  const liste = [{ id: 'a', nom: 'Julie', numero: '+33612345678' }]
  assert.equal(manqueContact(' ', '+33612345678', []), 'le nom du contact')
  assert.equal(manqueContact('Julie', '', []), 'son téléphone')
  assert.equal(manqueContact('Julie', '+33612', []), 'un numéro complet')
  assert.equal(manqueContact('Julie', '112', []), 'un numéro complet')
  assert.equal(manqueContact('Julie', '06 12 34 56 78', liste), 'un autre numéro')
  assert.equal(manqueContact('Julie', '+33 6 12 34 56 78', liste, 'a'), null)
  assert.equal(manqueContact('Julie', '+44 7911123456', []), null)
  assert.equal(numeroContactValable('+33 06 12 34 56 78'), true)
})
