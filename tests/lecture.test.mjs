// Lire un document dans le téléphone (src/lib/lecture) : ce que disent les mots trouvés sur l'image. documentsLus.json : les mots et leur place,
// tels que le lecteur de l'appli les a vus sur des documents inventés pour l'essai (certains photographiés de travers).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

process.env.TZ = 'Europe/Paris'
const lus = JSON.parse(readFileSync(new URL('./documentsLus.json', import.meta.url), 'utf8'))
const doc = (n) => lus[n].map(([t, x, y, w, h, a]) => ({ t, x, y, w, h, a, page: 0 }))
const LE = new Date(2026, 11, 26, 21)
const { lireEvenement } = await loadTs('src/lib/lecture/evenement.ts')
const { lireEnvie } = await loadTs('src/lib/lecture/envie.ts')
const { lireRecette, auTutoiement, ingredientDe } = await loadTs('src/lib/lecture/recette.ts')
const { lireEmploi } = await loadTs('src/lib/lecture/emploi.ts')
const { enNom, sansCrier } = await loadTs('src/lib/lecture/texte.ts')
const { decoupe, reduire, tourner } = await loadTs('src/lib/lecture/pixels.ts')
const { cadre } = await loadTs('src/lib/lecture/lettres.ts')
const { photoDansPage } = await loadTs('src/lib/lecture/plat.ts')
const { repondre, lireVisage, lab } = await loadTs('src/lib/lecture/visage.ts')
const evt = (s) => { const r = lireEvenement(typeof s === 'string' && lus[s] ? doc(s) : s, LE); return [r.genre, r.titre, r.date, r.heure, r.heure_fin, r.date_fin, r.lieu] }

test('un billet, une convocation, une invitation : le bon jour, la bonne heure, le bon endroit', () => {
  assert.deepEqual(evt('e01-concert'), ['sortie', 'Concert d’Angèle', '2027-02-13', '20:00', '', '', 'Accor Arena, 8 boulevard de Bercy, 75012 Paris'])
  assert.deepEqual(evt('e02-train').slice(0, 5), ['vacances', 'Train pour Lyon', '2027-03-05', '14:02', '16:04'])
  assert.deepEqual(evt('e05-anniv-photo').slice(0, 5), ['evenement', 'Anniversaire de Tom', '2027-01-24', '14:30', '17:30'])
  assert.deepEqual(evt('e09-hotel').slice(1, 6), ['Séjour à Annecy', '2027-02-13', '15:00', '', '2027-02-20'])
  assert.deepEqual(evt('n25-hopital-photo'), ['rdv', 'Cardiologue, Dr Lefebvre', '2027-03-22', '08:20', '', '', 'Centre Hospitalier Sud Francilien, 40 avenue Serge Dassault - 91100 Corbeil-Essonnes'])
  assert.deepEqual(evt('n09-coiffeur').slice(0, 4), ['rdv', 'Coiffeur, Les Ciseaux d\'Or', '2027-01-09', '10:30'])
})
test('une lettre, un message : c’est une phrase qui dit de quoi il s’agit', () => {
  assert.deepEqual(evt('n07-sortie-scolaire-photo'), ['sortie', 'Visite de la Cité des Sciences', '2027-03-09', '08:30', '16:45', '', 'Cité des Sciences'])
  assert.deepEqual(evt('n21-whatsapp'), ['evenement', 'Anniversaire de Lina', '2027-01-16', '15:00', '', '', '8 rue des Lilas à Ris-Orangis'])
  assert.deepEqual(evt('n29-inventaire-pdf'), ['evenement', 'Visite de l\'appartement rue Montmartre', '2027-01-07', '12:45', '', '', '31 rue Montmartre, 91000 Évry'])
  assert.deepEqual(evt('n03-piscine-photo').slice(0, 6), ['activite', 'Stage de natation - Vacances d\'hiver', '2027-02-22', '09:00', '10:00', '2027-02-26'])
})
test('un texte collé se lit pareil', () => {
  assert.deepEqual(evt('Bonjour, votre rendez-vous avec le Dr Morel, dentiste, est confirmé le mardi 2 février à 9h15.').slice(0, 4), ['rdv', 'Dentiste, Dr Morel', '2027-02-02', '09:15'])
  assert.deepEqual(evt('La réunion du conseil syndical est fixée au 14/01/2027 à 19h dans le hall du bâtiment C.').slice(0, 4), ['rdv', 'Réunion du conseil syndical', '2027-01-14', '19:00'])
})
test('ce qui n’est pas écrit reste vide, et un texte quelconque ne devient pas un événement', () => {
  assert.equal(lireEvenement('Penser à racheter du pain et du lait', LE).genre, 'rien')
  assert.equal(lireEvenement('', LE).genre, 'rien')
  const r = lireEvenement('Kermesse de l’école\nSamedi 19 juin 2027', LE)
  assert.equal(r.date, '2027-06-19')
  assert.equal(r.heure, '')
})
test('la date de l’événement, pas celle de l’achat, de la réponse ou de la lettre', () => {
  assert.equal(lireEvenement('Imprimé le 12/12/2026\nConcert de Zaho\nVendredi 19 mars 2027 à 20h', LE).date, '2027-03-19')
  assert.equal(lireEvenement('Baptême de Noé le dimanche 16 mai 2027 à 11h. Réponse avant le 20 avril.', LE).date, '2027-05-16')
})

test('une recette de livre, de magazine ou de cahier devient une vraie recette', () => {
  const g = lireRecette(doc('r01-livre-photo'))
  assert.deepEqual([g.nom, g.parts, g.minutes, g.ingredients.length, g.etapes.length], ['Gratin dauphinois', 6, 95, 8, 5])
  assert.deepEqual(g.ingredients[0], { nom: 'Pommes de terre', qty: 1.2, unit: 'kg', placard: false })
  const t = lireRecette(doc('q02-magazine-photo'))
  assert.deepEqual([t.nom, t.parts, t.minutes, t.ingredients.length, t.etapes.length], ['Tajine de poulet aux abricots', 4, 80, 8, 4])
  const q = lireRecette(doc('q23-cahier-photo'))
  assert.deepEqual(q.ingredients.map((i) => i.nom), ['Pâte brisée', 'Lardons', 'Œufs', 'Crème', 'Lait', 'Gruyère râpé', 'Muscade'])
  // des ingrédients écrits à la suite, séparés par des virgules
  assert.deepEqual(lireRecette(doc('q22-thermo')).ingredients.map((i) => [i.nom, i.qty, i.unit]), [['Farine T65', 430, 'g'], ['Levure sèche', 0.25, 'cac'], ['Sel', 1.5, 'cac'], ['Eau tiède', 345, 'ml']])
  assert.equal(lireRecette('Voici ma recette, elle est très bonne'), null)
})
test('les étapes parlent comme l’appli', () => {
  assert.equal(auTutoiement('Laver les courgettes et les couper en rondelles. Les faire revenir 10 minutes.'), 'Lave les courgettes et coupe-les en rondelles. Fais-les revenir 10 min.')
  assert.equal(auTutoiement('Épluchez les pommes, coupez-les en dés et faites-les cuire.'), 'Épluche les pommes, coupe-les en dés et fais-les cuire.')
  assert.equal(auTutoiement('Verser le lait et laisser reposer 1 heure.'), 'Verse le lait et laisse reposer 1 h.')
  assert.equal(auTutoiement('Enfourner 40 min à 180 C'), 'Fais cuire 40 min au four à 180 °C')
  assert.deepEqual(ingredientDe('- 1/2 litre de lait'), { nom: 'Lait', qty: 0.5, unit: 'l', placard: false })
  assert.deepEqual(ingredientDe('1 boîte de tomates concassées (400 g)'), { nom: 'Tomates concassées', qty: 400, unit: 'g', placard: false })
})

test('une envie : un cadeau et son prix, un resto, un lieu', () => {
  const l = (n) => { const r = lireEnvie(doc(n)); return [r.genre, r.titre, r.prix, r.adresse] }
  assert.deepEqual(l('v01-lego'), ['cadeau', 'LEGO Botanical - Le bouquet de fleurs sauvages 10313', '49,99 €', ''])
  assert.deepEqual(l('w01-livre'), ['cadeau', 'Le Loup en slip', '11,99 €', ''])
  assert.deepEqual(l('v02-insta'), ['resto', 'Holybelly', '', '5 rue Lucien Sampaix, 75010 Paris'])
  assert.equal(l('w23-insta-lieu')[1], 'Le Jardin d\'Acclimatation')
  assert.equal(lireEnvie('Bonjour, à demain').genre, 'rien')
})

test('un emploi du temps : en tableau, ou sur une grille d’heures', () => {
  const j = (l, n) => l.filter((c) => c.jour === n).map((c) => `${c.debut}-${c.fin} ${c.titre}`)
  const t = lireEmploi(doc('t02-papier-photo'))
  assert.equal(t.length, 22)
  assert.deepEqual(j(t, 3), ['08:30-09:30 Anglais', '09:30-10:30 Maths', '10:45-11:45 Arts plastiques'])
  const e = lireEmploi(doc('u01-ecole'))
  assert.deepEqual(j(e, 4), ['08:45-09:15 Accueil', '09:15-10:15 Lecture', '10:45-12:00 Maths', '13:45-15:00 Anglais', '15:15-16:30 EPS'])
  assert.equal(e.some((c) => /cr[ée]ation/i.test(c.titre)), false)
  const p = lireEmploi(doc('t01-pronote'))
  assert.equal(p.length, 19)
  assert.deepEqual(p.filter((c) => c.jour === 5).map((c) => [c.debut, c.titre, c.salle]), [['08:30', 'Musique', 'MUS'], ['09:30', 'Maths', 'A04'], ['10:45', 'EPS', 'GYMNASE'], ['13:30', 'Anglais', 'C21']])
  assert.equal(lireEmploi(doc('u22-telephone')).length, 9)
  assert.deepEqual(lireEmploi(doc('e01-concert')), [])
})
test('la fin d’un cours se voit au bas de sa case', () => {
  // un cours de deux heures, dessiné : un fond gris de 8 h à 10 h
  const w = 900, h = 700, d = new Uint8ClampedArray(w * h * 4).fill(255), y = (t) => 60 + (t - 8) * 100
  for (let j = y(8); j < y(10) - 4; j++) for (let i = 105; i < 245; i++) d.set([225, 225, 240, 255], (j * w + i) * 4)
  const m = (t, x, yy, ww, hh = 18) => ({ t, x, y: yy, w: ww, h: hh, a: 0, page: 0 })
  const l = [...['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'].map((t, i) => m(t, 145 + i * 150, 30, 60)), ...[8, 9, 10, 11, 12].map((t) => m(`${t}h`, 20, y(t), 24)), m('EPS', 160, y(8) + 22, 30), m('Maths', 310, y(9) + 22, 45)]
  assert.deepEqual(lireEmploi(l, { w, h, d }).map((c) => [c.jour, c.debut, c.fin, c.titre]), [[1, '08:00', '10:00', 'EPS'], [2, '09:00', '10:00', 'Maths']])
})

test('les noms écrits en capitales', () => {
  assert.equal(enNom('99 JARDINS DE L\'ARCHE'), '99 Jardins de l\'Arche')
  assert.equal(enNom('PSG - OL LYONNES'), 'PSG - OL Lyonnes')
  assert.equal(sansCrier('GRANDE KERMESSE'), 'Grande kermesse')
})
test('les images : réduire, tourner, retrouver un rectangle penché', () => {
  const v = { w: 4, h: 2, d: new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 255, 200, 200, 200, 255, 200, 200, 200, 255, 0, 0, 0, 255, 0, 0, 0, 255, 200, 200, 200, 255, 200, 200, 200, 255]) }
  assert.deepEqual([...reduire(v, 2, 1).d], [0, 0, 0, 255, 200, 200, 200, 255])
  const t = tourner(v, 1)
  assert.deepEqual([t.w, t.h, t.d[0], t.d[(3 * 2 + 1) * 4]], [2, 4, 0, 200])
  assert.deepEqual([...tourner(tourner(v, 1), 3).d], [...v.d])
  assert.equal(decoupe(v, [2, 0], [4, 0], [2, 2], 2, 2).d[0], 200)
  const c = cadre([[0, 0], [10, 5], [8, 9], [-2, 4], [4, 4]])
  assert.ok(Math.abs(c.u[1] / c.u[0] - 0.5) < 0.01 && Math.abs(c.l - Math.hypot(10, 5)) < 0.01)
})
test('la photo du plat, sur la page d’un livre', () => {
  const w = 600, h = 800, d = new Uint8ClampedArray(w * h * 4).fill(255)
  for (let j = 40; j < 380; j++) for (let i = 50; i < 550; i++) d.set([(i * 7 + j * 3) % 200, (j * 5) % 180, 60, 255], (j * w + i) * 4)
  const r = photoDansPage([{ w, h, d }], [{ t: 'Lasagnes', x: 50, y: 440, w: 300, h: 40, page: 0 }])
  assert.equal(r.page, 1)
  assert.ok(Math.abs(r.boite[0] - 50) < 25 && Math.abs(r.boite[3] - 917) < 30)
  assert.equal(photoDansPage([{ w, h, d: new Uint8ClampedArray(w * h * 4).fill(255) }], []), null)
})

test('la figurine : un seul visage, et ce qui est douteux ne se dit pas', async () => {
  const mots = { style: ['homme', 'femme'], age: ['0', '1', '2', '3', '4', '5', '6', '7', '8'], couvert: ['cheveux', 'voile', 'chauve', 'chapeau'], cheveux: ['blond', 'roux', 'brun', 'noir', 'gris'], longueur: ['ras', 'court', 'milong', 'long'], texture: ['raide', 'ondule', 'boucle', 'crepu'], coiffure: ['libre', 'attache', 'queue', 'tresses', 'locks', 'frange'], barbe: ['non', 'moustache', 'courte', 'longue'], lunettes: ['non', 'oui', 'soleil'], teint: ['0', '1', '2', '3', '4'] }
  // des têtes qui répondent toujours la même chose : la note de chaque réponse est dans b
  const tetes = (dit) => Object.fromEntries(Object.entries(mots).map(([k, m]) => [k, { mots: m, w: m.map(() => [0]), b: m.map((x) => (typeof dit[k] === 'object' ? dit[k][x] ?? 0 : dit[k] === x ? 6 : 0)) }]))
  const cases = (n, ou) => { const r = {}; for (const pas of [8, 16, 32]) { const c = (640 / pas) ** 2; r[`cls_${pas}`] = new Float32Array(c); r[`obj_${pas}`] = new Float32Array(c); r[`bbox_${pas}`] = new Float32Array(c * 4); r[`kps_${pas}`] = new Float32Array(c * 10) } for (const [i, j, t, sur = 0.95] of ou.slice(0, n)) { const q = j * 20 + i; r.cls_32[q] = r.obj_32[q] = sur; r.bbox_32.set([0.5, 0.5, Math.log(t / 32), Math.log(t / 32)], q * 4) } return r }
  const o = (dit, n = 1, ou = [[9, 9, 200]]) => ({ tetes: tetes(dit), regard: async () => ({ d: new Float32Array(512).fill(1), forme: [1, 512] }), visages: async () => cases(n, ou) })
  const v = { w: 640, h: 640, d: new Uint8ClampedArray(640 * 640 * 4).fill(120) }
  const femme = await lireVisage(o({ style: 'femme', age: '3', cheveux: 'brun', couvert: 'cheveux', longueur: 'long', texture: 'boucle', coiffure: 'libre', barbe: 'courte', lunettes: 'oui', teint: '2' }), v)
  assert.deepEqual([femme.style, femme.age, femme.cheveux, femme.longueur, femme.texture, femme.barbe, femme.lunettes, femme.teint], ['femme', 'jeune', 'brun', 'long', 'boucle', 'non', true, 2])
  // un doute : on propose des deux ; sous un chapeau, la coupe ne s'invente pas
  const doute = await lireVisage(o({ style: { femme: 0.5 }, age: '5', couvert: 'chapeau', cheveux: 'noir', teint: '3' }), v)
  assert.deepEqual([doute.style, doute.longueur, doute.coiffure], ['neutre', undefined, undefined])
  assert.equal(await lireVisage(o({}, 0), v), null)
  assert.equal(await lireVisage(o({}, 2, [[4, 9, 200], [15, 9, 190]]), v), null)
  assert.ok(await lireVisage(o({}, 2, [[6, 9, 220], [17, 9, 60]]), v))
  // un papi et son golden, joue contre joue : le museau, dont le réseau est bien moins sûr, ne compte pas (même plus grand)
  assert.ok(await lireVisage(o({}, 2, [[4, 9, 200], [15, 9, 210, 0.64]]), v))
  assert.equal(repondre({ mots: ['a', 'b'], w: [[1], [2]], b: [0, 0] }, new Float32Array([3])).mot, 'b')
  assert.ok(Math.abs(lab(255, 255, 255)[0] - 100) < 0.1)
})
