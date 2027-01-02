import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { LES_RECETTES, PAYS, REGIONS, chercherRecettes, recettesDuMonde, lignesDe, occasionsAVenir, occasionProche, portionsFamille, recetteDe, recettesAvec, recettesDe, recettesDuMoment } = await loadTs('src/lib/recettes.ts')
const { estVague, fiche, iconeDe, pourAllerAvec, precisions, souvent } = await loadTs('src/lib/courses.ts')
const r = (id) => LES_RECETTES.find((x) => x.id === id)
const ligne = (res, nom) => res.lignes.find((l) => l.nom === nom)

test('257 recettes et 6 listes, chaque ingrédient connu du référentiel, aucun nom vague', () => {
  assert.equal(LES_RECETTES.filter((x) => x.cat !== 'liste').length, 257)
  assert.equal(new Set(LES_RECETTES.map((x) => x.id)).size, LES_RECETTES.length)
  for (const x of LES_RECETTES) for (const i of x.ingredients) assert.ok(!estVague(i.nom), `${x.nom} : ${i.nom} est trop vague`)
  assert.equal(LES_RECETTES.filter((x) => x.cat === 'liste').length, 6)
  for (const x of LES_RECETTES) for (const i of x.ingredients) assert.ok(fiche(i.nom), `${x.nom} : ${i.nom}`)
})

test('la bolognaise de la recherche : 2 adultes et 2 enfants', () => {
  const fam = portionsFamille([0, 0, 2, 2])
  assert.deepEqual(fam, { personnes: 4, parts: 3.2 })
  const res = lignesDe(r('Q01'), 4, fam.parts / fam.personnes)
  assert.equal(ligne(res, 'Spaghetti').besoin, '350 g')
  assert.equal(ligne(res, 'Spaghetti').achat, '1 paquet de 500 g')
  assert.equal(ligne(res, 'Viande hachée').qte, '350 g')
  assert.equal(ligne(res, 'Tomates concassées').achat, '1 boîte de 400 g')
  assert.equal(ligne(res, 'Sel').coche, false)
})

test('raclette pour 4, quiche pour 7, burgers, crêpes', () => {
  const rac = lignesDe(r('W08'), 4)
  assert.equal(ligne(rac, 'Fromage à raclette').qte, '800 g')
  assert.equal(ligne(rac, 'Pommes de terre').qte, '1 kg')
  const q = lignesDe(r('Q05'), 7)
  assert.equal(q.plats, 1)
  assert.equal(ligne(q, 'Œufs').qte, '6')
  assert.equal(ligne(q, 'Lait').coche, false)
  assert.equal(lignesDe(r('Q05'), 13).plats, 2)
  const b = lignesDe(r('Q23'), 4)
  assert.equal(ligne(b, 'Steak haché').qte, '4')
  assert.equal(ligne(b, 'Pains burger').achat, '1 sachet de 4')
  const c = lignesDe(r('Q02'), 4)
  assert.equal(ligne(lignesDe(r('Q02'), 2), 'Œufs').coche, false) // 2 œufs : on en a sûrement
  assert.equal(ligne(c, 'Œufs').coche, true) // 4 œufs : à acheter
  // la vraie carbonara : la sauce, c'est les œufs, le fromage et l'eau des pâtes (pas de crème)
  assert.equal(ligne(c, 'Crème fraîche'), undefined)
})

test('trouver une recette', () => {
  assert.equal(recetteDe('soirée raclette').id, 'W08')
  assert.equal(recetteDe('bolo').id, 'Q01')
  assert.equal(recetteDe('pâtes'), null)
  assert.equal(recettesAvec(['Pâtes', 'Lardons'])[0].recette.id, 'Q02')
  assert.ok(recettesDuMoment(new Date(2026, 10, 21), 10).some((x) => x.id === 'W08'))
})

test('par occasion : Noël, Nouvel An, Épiphanie, rangés entrées, plats, desserts', () => {
  const noel = recettesDe('noel')
  assert.ok(noel.length >= 10)
  assert.ok(noel.some((x) => x.id === 'F01') && noel.some((x) => x.id === 'D14') && noel.some((x) => x.id === 'E01'))
  const rang = (x) => (x.cat === 'entree' ? 0 : x.cat === 'dessert' ? 2 : x.cat === 'boisson' ? 3 : 1)
  assert.deepEqual(noel.map(rang), [...noel.map(rang)].sort())
  assert.ok(recettesDe('epiphanie').some((x) => x.id === 'D12'))
  assert.ok(recettesDe('nouvelan').length >= 8)
  for (const o of ['chandeleur', 'saintvalentin', 'mardigras', 'paques', 'parents', 'halloween', 'anniversaire']) assert.ok(recettesDe(o).length >= 3, o)
  // le 21 novembre 2026 : Noël d'abord (dans 33 jours, le réveillon), puis le Nouvel An, l'Épiphanie (3 janvier 2027)
  const a = occasionsAVenir(new Date(2026, 10, 21, 10))
  assert.deepEqual(a.slice(0, 3).map((o) => o.key), ['noel', 'nouvelan', 'epiphanie'])
  assert.equal(a[0].dans, 33)
  assert.equal(a[a.length - 1].key, 'anniversaire')
  assert.equal(occasionProche(new Date(2026, 10, 21, 10)).key, 'noel')
  assert.equal(occasionProche(new Date(2026, 8, 1, 10)), null)
})

test('jamais « Légumes » : on précise (de saison), et chaque suggestion a sa vraie icône', () => {
  assert.ok(estVague('Légumes') && estVague('fruits') && estVague('Viande') && !estVague('Carottes'))
  assert.deepEqual(precisions('légumes', 1).slice(0, 4), ['Carottes', 'Avocats', 'Poireaux', 'Endives'])
  assert.ok(precisions('fruits', 7).includes('Pêches'))
  for (const n of [1, 4, 7, 10]) for (const k of ['légumes', 'fruits']) for (const x of precisions(k, n)) assert.ok(fiche(x), x)
  assert.equal(iconeDe('Pommes de terre'), 'pomme-de-terre')
  assert.equal(iconeDe('Pommes'), 'pomme')
  assert.equal(iconeDe('Choux de Bruxelles'), 'choux-bruxelles')
  assert.equal(iconeDe('Pain d’épices'), 'pain-epices')
  assert.equal(iconeDe('Jus d’orange'), 'jus-orange')
  assert.equal(iconeDe('Essuie-tout'), 'essuie-tout')
  assert.equal(iconeDe('Mouchoirs'), 'mouchoirs')
  assert.equal(iconeDe('Papier toilette'), 'papier-toilette')
  assert.ok(!souvent('famille-test', [], []).some((x) => estVague(x)))
})

test('aucune suggestion générale (Elisa, 21 novembre : « mes avocats, mes carottes, mais pas légumes »)', () => {
  for (const x of ['Légumes', 'Légumes verts', 'Fruits de saison', 'Viande', 'Poisson', 'Fromage', 'Charcuterie', 'Boissons', 'Surgelés', 'Légumes surgelés', 'Conserves', 'Desserts', 'Laitages', 'Produits laitiers', 'Féculents', 'Crudités'])
    assert.ok(estVague(x), x)
  for (const x of ['Carottes', 'Avocats', 'Fruits rouges', 'Bouillon de légumes', 'Fromage râpé', 'Poisson pané', 'Crème dessert', 'Jus d’orange'])
    assert.ok(!estVague(x), x)
  // ce qu'on propose à la place : du concret, connu du référentiel, au moins trois vraies icônes différentes
  for (const k of ['légumes', 'fruits', 'viande', 'poisson', 'fromage', 'charcuterie', 'boissons', 'surgelés', 'légumes surgelés', 'conserves', 'desserts', 'laitages', 'féculents', 'crudités'])
    for (const n of [1, 4, 7, 11]) {
      const p = precisions(k, n)
      for (const x of p) assert.ok(fiche(x) && !estVague(x), `${k} : ${x}`)
      assert.ok(new Set(p.map(iconeDe).filter(Boolean)).size >= 3, k)
    }
  // « pour aller avec » : jamais un mot général non plus
  const liste = ['Pain', 'Baguette', 'Fromage à raclette', 'Cornichons', 'Citron', 'Madeleines', 'Pâtes', 'Riz', 'Poulet', 'Yaourt nature', 'Lait']
  for (const g of pourAllerAvec(liste, 20)) for (const x of g.idees) assert.ok(!estVague(x), `${g.avec} : ${x}`)
  assert.ok(precisions('légumes', 11).includes('Avocats'))
})

test('du monde : chaque région, ses pays, les plats que tout le monde connaît', () => {
  for (const r of REGIONS) {
    const g = recettesDuMonde(r.key)
    assert.ok(g.length >= 2, r.key)
    for (const x of g) assert.ok(PAYS[x.pays], x.pays)
  }
  const tous = REGIONS.flatMap((r) => recettesDuMonde(r.key).flatMap((g) => g.recettes.map((x) => x.id)))
  assert.equal(new Set(tous).size, tous.length, 'une recette dans un seul pays de sa région')
  for (const mot of ['yassa', 'mafe', 'thieboudienne', 'tchep', 'attieke', 'moambe', 'pondu', 'harira', 'pastilla', 'chorba', 'bourek', 'brick', 'carbonnade', 'waterzooi', 'currywurst', 'fish and chips', 'empanadas', 'feijoada', 'nems', 'bo bun', 'pad thai', 'couscous', 'paella', 'fajitas'])
    assert.ok(recetteDe(mot), mot)
  assert.equal(recetteDe('fajitas').id, 'MX1')
  for (const x of LES_RECETTES) for (const p of x.pays) assert.ok(PAYS[p], `${x.nom} : ${p}`)
})

test('tout le monde compte, les tout-petits pour une petite part', () => {
  assert.deepEqual(portionsFamille([0, 3]), { personnes: 2, parts: 1.3 })
  assert.deepEqual(portionsFamille([0, 0, 0]), { personnes: 3, parts: 3 })
})

test('les farcis : tomates, poivrons, courgettes, chou, petits farcis, dinde farcie (Elisa, 21 novembre)', () => {
  const noms = chercherRecettes('farci').map((x) => x.nom)
  for (const n of ['Tomates farcies', 'Poivrons farcis au bœuf', 'Courgettes farcies', 'Chou farci', 'Petits farcis niçois', 'Dinde farcie aux marrons', 'Dinde farcie aux pommes']) assert.ok(noms.includes(n), n)
  assert.equal(chercherRecettes('dinde farcie')[0].id, 'F07')
  assert.ok(r('F07').occasions.includes('noel') && r('F14').occasions.includes('noel'))
  // la farce porc + bœuf des tomates farcies pour 4
  const tom = lignesDe(r('Q42'), 4)
  assert.equal(ligne(tom, 'Chair à saucisse').besoin, '300 g')
  assert.equal(ligne(tom, 'Viande hachée').besoin, '200 g')
  assert.equal(ligne(tom, 'Tomates').besoin, '8 pièces')
  // une dinde entière pour 8, la farce à la chair à saucisse et aux marrons
  const dinde = lignesDe(r('F07'), 8)
  assert.equal(ligne(dinde, 'Chair à saucisse').besoin, '400 g')
  assert.equal(ligne(dinde, 'Marrons').achat, '2 × bocal de 400 g')
  assert.equal(ligne(lignesDe(r('F14'), 8), 'Cidre').achat, '1 bouteille')
})

test('les régimes : déduits des ingrédients, donnés à la main, et cumulables', async () => {
  const { convient, desAge } = await loadTs('src/lib/regimes.ts')
  // le dahl : végétarien, vegan, sans gluten, sans lactose, sans sucres ajoutés (lus) ; fibres, équilibré (donnés)
  assert.deepEqual(r('Q32').regimes.slice(0, 6), ['vegetarien', 'vegan', 'pescetarien', 'sansporc', 'sansgluten', 'sanslactose'])
  assert.ok(r('Q32').objectifs.includes('sanssucre') && r('Q32').objectifs.includes('fibres'))
  // la carbonara : ni végétarienne, ni sans gluten, ni sans lactose, ni sans porc (les lardons)
  assert.deepEqual(r('Q02').regimes, [])
  // le saumon en papillote : pescétarien ; le couscous (merguez, poulet) : sans porc, pas pescétarien
  assert.ok(r('Q14').regimes.includes('pescetarien') && !r('Q14').regimes.includes('vegetarien'))
  assert.ok(r('W01').regimes.includes('sansporc') && !r('W01').regimes.includes('pescetarien'))
  // l'omelette : végétarienne, sans gluten, cétogène (donc low carb aussi), mais du beurre
  assert.ok(['vegetarien', 'sansgluten', 'keto', 'lowcarb'].every((k) => r('Q07').regimes.includes(k)) && !r('Q07').regimes.includes('sanslactose'))
  // le tamari garde la salade de concombre sans gluten ; la sauce soja du riz cantonais, non
  assert.ok(r('VG02').regimes.includes('sansgluten') && !r('Q13').regimes.includes('sansgluten'))
  // le miel n'est pas vegan, les dattes sucrent
  assert.ok(!r('E10').regimes.includes('vegan') && !r('VG16').objectifs.includes('sanssucre'))
  // les saucisses : prudence pour le gluten
  assert.ok(!r('Q27').regimes.includes('sansgluten'))
  // pour bébé : ni sel ni poivre, et l'âge
  for (const x of LES_RECETTES.filter((y) => y.cat === 'bebe')) assert.ok(!x.ingredients.some((i) => i.nom === 'Sel' || i.nom === 'Poivre'), x.nom)
  assert.equal(desAge(r('DV01').age), '4–6 mois')
  assert.equal(desAge(r('DV10').age), '9 mois et +')
  assert.equal(desAge(r('BB01').age), '12 mois et +')
  // l'âge de bébé : à 9–11 mois, les recettes dès 4, 6, 8 et 9 mois, pas celles d'un an
  const { pourAge, pastillesDe } = await loadTs('src/lib/regimes.ts')
  assert.ok(pourAge(r('DV10'), '9-11') && pourAge(r('DV01'), '9-11') && !pourAge(r('BB01'), '9-11') && !pourAge(r('Q01'), '9-11'))
  // les pastilles sans redites : le dahl dit « vegan », pas « végétarien » ni « sans lactose »
  assert.ok(pastillesDe(r('Q32')).includes('vegan') && !pastillesDe(r('Q32')).includes('vegetarien') && !pastillesDe(r('Q32')).includes('sanslactose'))
  // sur la fiche (Elisa, 2 déc. : « en premier ceux qu'on a sélectionnés ») : sans filtre, les pastilles d'avant…
  const { pastillesFiche } = await loadTs('src/lib/regimes.ts')
  const cles = (x, c) => pastillesFiche(x, c).map((p) => (p.choisi ? '*' : '') + p.key)
  assert.deepEqual(cles(r('EQ01')), ['sansporc', 'reequilibrage', 'sansgluten', 'sanslactose', 'leger', 'proteines', 'equilibre', 'antiinflammatoire'])
  assert.deepEqual(pastillesFiche(r('Q32')).map((p) => p.key).filter((k) => ['vegan', 'vegetarien', 'sanslactose'].includes(k)), ['vegan'])
  // …avec des filtres : ceux qu'on a choisis d'abord (régimes puis préférences), les autres ensuite, chacun une fois
  assert.deepEqual(cles(r('EQ01'), { regimes: ['sansgluten', 'sanslactose'], objectifs: ['proteines', 'leger'] }), ['*sansgluten', '*sanslactose', '*leger', '*proteines', 'sansporc', 'reequilibrage', 'equilibre', 'antiinflammatoire'])
  // un filtre que la recette ne respecte pas n'y est pas ; un filtre qu'une autre pastille disait déjà se montre quand même
  assert.ok(!cles(r('EQ01'), { regimes: ['vegetarien'], objectifs: [] }).some((k) => k.endsWith('vegetarien')))
  assert.deepEqual(cles(r('Q32'), { regimes: ['vegetarien', 'sanslactose'], objectifs: [] }).slice(0, 3), ['*vegetarien', '*sanslactose', 'vegan'])
  // « sans sucres ajoutés » : un filtre, pas une pastille… sauf quand c'est le filtre qu'on a choisi
  assert.ok(r('EQ01').objectifs.includes('sanssucre') && !cles(r('EQ01')).includes('sanssucre'))
  assert.equal(cles(r('EQ01'), { regimes: [], objectifs: ['sanssucre'] })[0], '*sanssucre')
  // végétarien + sans gluten + riche en fibres : plusieurs, et tous les trois à la fois
  const vu = LES_RECETTES.filter((x) => convient(x, ['vegetarien', 'sansgluten'], ['fibres']))
  assert.ok(vu.length >= 6 && vu.every((x) => x.regimes.includes('vegetarien') && x.regimes.includes('sansgluten') && x.objectifs.includes('fibres')))
  // chaque régime et chaque objectif a au moins 7 recettes
  for (const k of ['vegetarien', 'vegan', 'bebe', 'reequilibrage', 'diversification', 'sansgluten', 'lowcarb', 'sanslactose', 'keto']) assert.ok(LES_RECETTES.filter((x) => x.regimes.includes(k)).length >= 7, k)
  for (const k of ['leger', 'proteines', 'fibres', 'equilibre', 'sanssucre']) assert.ok(LES_RECETTES.filter((x) => x.objectifs.includes(k)).length >= 7, k)
  // une préparation pour bébé : 4 portions ; deux préparations : tout double
  const deux = lignesDe(r('DV01'), 8)
  assert.equal(deux.plats, 2)
})

test('les étapes : chaque recette a sa préparation, au tutoiement, et « rapide » = 30 min sans repos (Elisa, 2 déc.)', async () => {
  const { preparationDe, duree, idsAvecEtapes } = await loadTs('src/lib/etapes/index.ts')
  const { estRapide, recettesRapides } = await loadTs('src/lib/recettes.ts')
  const ids = new Set(LES_RECETTES.map((x) => x.id))
  for (const id of idsAvecEtapes()) assert.ok(ids.has(id), `${id} : des étapes pour une recette inconnue`)
  for (const x of LES_RECETTES.filter((y) => y.cat !== 'liste')) {
    const p = preparationDe(x.id)
    assert.ok(p, `${x.nom} : pas d'étapes`)
    assert.ok(p.minutes > 0 && p.minutes <= 300, `${x.nom} : ${p.minutes} min`)
    assert.ok(p.etapes.length >= 2, `${x.nom} : une seule étape`)
    for (const e of p.etapes) {
      assert.ok(!/\b(vous|votre|vos)\b/i.test(e), `${x.nom} : « ${e} » vouvoie`)
      assert.ok(/[.!]$/.test(e), `${x.nom} : « ${e} » sans point final`)
    }
    if (x.cat === 'bebe') {
      // Santé publique France (« Pas à pas ») : sans sel ni sucre, l'huile crue hors du feu, tout bien cuit à cœur
      assert.ok(!p.etapes.some((e) => /\bsale\b|\bsucre\b/i.test(e) && !/sans sel|sans sucre|sans ajouter de sucre/i.test(e)), `${x.nom} : du sel ou du sucre pour bébé`)
      const a = (n) => x.ingredients.some((i) => i.nom === n)
      if (a('Huile de colza') && !p.etapes.some((e) => /dans un peu d'huile/.test(e))) assert.ok(p.etapes.some((e) => /crue( par portion)?, hors du feu/.test(e)), `${x.nom} : l'huile pas crue`)
      if (['Saumon', 'Colin', 'Cabillaud', 'Blanc de poulet', 'Viande hachée'].some(a)) assert.ok(p.etapes.some((e) => /à\scœur/.test(e)), `${x.nom} : pas « à cœur »`)
      if (['Saumon', 'Colin', 'Cabillaud'].some(a)) assert.ok(p.etapes.some((e) => /arêtes/.test(e)), `${x.nom} : les arêtes`)
    }
  }
  assert.equal(preparationDe('LISTE'), null)
  assert.equal(duree(45), '45\u00a0min')
  assert.equal(duree(60), '1h')
  assert.equal(duree(90), '1h30')
  assert.ok(preparationDe('W04').etapes.some((e) => e.includes('2h30')))
  assert.equal(estRapide(r('Q09')), true)
  assert.equal(estRapide(r('D09')), false) // la mousse au chocolat : 3 h au frais
  assert.ok(recettesRapides().every((x) => x.cat !== 'bebe'))
  // les repos à part (marinade, trempage, repos de pâte) ; « conseillé » ou « facultatif » n'empêchent pas « rapide »
  assert.equal(preparationDe('SN1').repos, 'Marinade 2h à 1 nuit')
  assert.equal(preparationDe('W04').reposFacultatif, true)
  assert.equal(estRapide(r('D01')), true)
  assert.equal(estRapide(r('VN2')), false)
  assert.equal(preparationDe('SN2').minutes, 120)
  assert.equal(preparationDe('BE1').minutes, 210)
  assert.ok(r('SN2').ingredients.some((i) => i.nom === 'Riz brisé'))
  assert.ok(r('TH1').ingredients.some((i) => i.nom === 'Pâte de tamarin') && !r('TH1').ingredients.some((i) => i.nom === 'Sauce soja'))
  // pas pour tout le monde : œufs crus, poisson cru, mayonnaise maison
  const { attentionDe } = await loadTs('src/lib/etapes/index.ts')
  assert.match(attentionDe(r('D09')), /^Œufs crus/)
  assert.match(attentionDe(r('SG02')), /^Poisson cru/)
  assert.match(attentionDe(r('KT07')), /^Mayonnaise maison/)
  assert.equal(attentionDe(r('Q01')), null)
  // des espaces insécables : rien ne part seul à la ligne
  assert.ok(preparationDe('SG02').etapes[0].includes('«\u00a0à consommer cru\u00a0»'))
})

test('les étapes en même temps : jamais la première, et pas de « pendant ce temps » en double (Elisa, 2 déc.)', async () => {
  const { preparationDe } = await loadTs('src/lib/etapes/index.ts')
  let n = 0
  for (const x of LES_RECETTES.filter((y) => y.cat !== 'liste')) {
    const p = preparationDe(x.id)
    assert.equal(p.ensemble.length, p.etapes.length)
    assert.equal(p.ensemble[0], false, `${x.nom} : la première étape ne peut pas être « en même temps »`)
    p.ensemble.forEach((e, i) => e && (n++, assert.ok(!/^pendant ce temps|en même temps/i.test(p.etapes[i]), `${x.nom} : « ${p.etapes[i]} »`)))
  }
  assert.ok(n >= 50, `${n} étapes en même temps`)
  assert.deepEqual(preparationDe('Q01').ensemble, [false, false, false, true, false])
})

test('les attentes : mijoter, four, au frais, avec leur minuteur ; le temps aux fourneaux et ce qui cuit seul (Elisa, 2 déc.)', async () => {
  const { preparationDe, attenteDe, tempsDe, fourDe, chrono } = await loadTs('src/lib/etapes/index.ts')
  const w04 = preparationDe('W04')
  assert.deepEqual({ ...w04.attentes[3] }, { minutes: 150, libelle: '2h30', sans: 'Couvre et laisse mijoter à feu très doux.', genre: 'mijote' })
  assert.deepEqual(tempsDe(w04), { actif: 60, passif: 150, genre: 'mijote' })
  assert.equal(attenteDe('Laisse cuire 45 min à 1h15 à feu très doux.').minutes, 45)
  assert.equal(attenteDe('Mets au frais 3 à 6h.').minutes, 180)
  assert.equal(attenteDe('Mets au frais 3 à 6h.').genre, 'frais')
  assert.equal(attenteDe('Fais-le rôtir environ 15 min par livre, en l’arrosant.'), null)
  assert.equal(attenteDe('Fais revenir l’oignon 5 min.'), null)
  assert.equal(preparationDe('D24').attentes[3].genre, 'four')
  assert.equal(preparationDe('D09').attentes[4].genre, 'frais')
  assert.equal(tempsDe(preparationDe('D09')).passif, 0) // le repos au frais est dans sa pastille
  assert.equal(fourDe(preparationDe('Q05')), 180)
  assert.equal(fourDe(preparationDe('Q02')), null)
  for (const x of LES_RECETTES.filter((y) => y.cat !== 'liste')) {
    const p = preparationDe(x.id)
    const t = tempsDe(p)
    assert.ok(t.actif >= 5 && t.actif + t.passif <= Math.max(p.minutes, 5) + 0.5, `${x.nom} : ${JSON.stringify(t)} pour ${p.minutes} min`)
    for (const a of p.attentes) if (a) assert.ok(a.minutes >= 5 && a.sans.length > 8 && !a.sans.includes(a.libelle) && /[.!]$/.test(a.sans), `${x.nom} : « ${a.sans} »`)
  }
  assert.equal(chrono(65e3), '1:05')
  assert.equal(chrono(3723e3), '1:02:03')
})

test('le feu : dit ou sous-entendu, au plus deux, jamais pour le four (Elisa, 2 déc.)', async () => {
  const { preparationDe, feuxDe } = await loadTs('src/lib/etapes/index.ts')
  assert.deepEqual(feuxDe('Couvre et laisse mijoter 2h30 à feu très doux.'), ['tres-doux'])
  assert.deepEqual(feuxDe('Fais revenir l’oignon, ajoute la viande puis les tomates ; laisse mijoter 15 min.'), ['moyen', 'doux'])
  assert.deepEqual(feuxDe('Saisis le bœuf 2 min à feu vif.'), ['vif'])
  assert.deepEqual(feuxDe('Fais dorer 10 min au four.'), [])
  assert.deepEqual(feuxDe('Épluche les pommes.'), [])
  assert.deepEqual(preparationDe('W04').feux[3], ['tres-doux'])
  assert.deepEqual(preparationDe('Q05').feux[4], []) // la quiche au four
  let n = 0
  for (const x of LES_RECETTES.filter((y) => y.cat !== 'liste')) for (const f of preparationDe(x.id).feux) (n += f.length ? 1 : 0, assert.ok(f.length <= 2))
  assert.ok(n > 120, `${n} étapes avec un feu`)
})

test('anti-inflammatoire : poissons gras, légumes, légumes secs, épices… et ni charcuterie, ni viande rouge, ni sucre (Elisa, 2 déc.)', () => {
  const ai = (id) => r(id).objectifs.includes('antiinflammatoire')
  for (const id of ['Q14', 'Q32', 'VG04', 'VG21', 'SG08', 'EQ02', 'EQ06']) assert.ok(ai(id), id)
  for (const id of ['Q02', 'W04', 'D03', 'Q23', 'CD1', 'KT02', 'DV06', 'BB01']) assert.ok(!ai(id), id)
  const n = LES_RECETTES.filter((x) => x.objectifs.includes('antiinflammatoire')).length
  assert.ok(n >= 20 && n <= 45, `${n} recettes`)
})

test('le petit + Nidoo : le texte relu par Elisa, accroché à une vraie étape, 3 au plus, et rien d’interdit pour bébé (Elisa, 2 déc.)', async () => {
  const { preparationDe } = await loadTs('src/lib/etapes/index.ts')
  const { astucesBrutes, astucesPour, etapeDeLAncre, LIBELLE_ASTUCE } = await loadTs('src/lib/etapes/astuces.ts')
  const ids = new Set(LES_RECETTES.map((x) => x.id))
  let n = 0
  for (const [id, l] of astucesBrutes()) {
    assert.ok(ids.has(id), `${id} : des astuces pour une recette inconnue`)
    const p = preparationDe(id)
    assert.ok(l.length >= 1 && l.length <= 3, `${id} : ${l.length} astuces`)
    for (const a of l) {
      n++
      assert.ok(etapeDeLAncre(a.ancre, p.etapes) >= 0, `${id} : « ${a.ancre} » ne trouve pas son étape`)
      assert.ok(LIBELLE_ASTUCE[a.cat], `${id} : catégorie inconnue`)
      assert.ok(!/\b(vous|votre|vos)\b/i.test(a.texte), `${id} : « ${a.texte} » vouvoie`)
      assert.ok(/[.!]$/.test(a.texte), `${id} : « ${a.texte} » sans point final`)
      assert.ok(a.texte.split(/\s+/).length <= 60, `${id} : « ${a.texte} » trop long`)
      if (r(id).cat === 'bebe')
        assert.ok(!/\bsel\b|\bsucre\b|\bsucrer\b|miel|\bcube\b/i.test(a.texte.replace(/sans (ajouter de )?(sel|sucre)( ni de sirop)?/g, '')), `${id} : « ${a.texte} » pas pour bébé`)
    }
  }
  assert.ok(n >= 280, `${n} astuces`)
  // le texte du document « Le petit + Nidoo », mot pour mot
  assert.ok(astucesPour('Q01', preparationDe('Q01').etapes).some((a) => a.texte.startsWith('En fin de cuisson, ajoute une petite cuillère de nuoc-mâm')))
  assert.ok(astucesPour('SG02', preparationDe('SG02').etapes).some((a) => a.cat === 'securite' && a.texte.startsWith('Le citron ne suffit pas')))
  assert.ok(astucesBrutes().size >= 210)
  // la moutarde sur le fond de la quiche, sous la première étape, et à ajouter aux courses
  const q = astucesPour('Q05', preparationDe('Q05').etapes)
  assert.ok(q.some((a) => a.etape === 0 && /moutarde/.test(a.texte) && a.ajouts.includes('Moutarde')))
  // le poisson cru : vendu « à consommer cru », ou 7 jours au congélateur à −18 °C (ANSES)
  assert.ok(/7 jours à −18\s°C/.test(preparationDe('SG01').etapes[0]))
})

test('les ustensiles : on sait toujours dans quoi fouetter, battre ou faire revenir (Elisa, 2 déc. : « fouetter dans quoi ? »)', async () => {
  const { preparationDe, idsAvecEtapes } = await loadTs('src/lib/etapes/index.ts')
  for (const id of idsAvecEtapes())
    for (const e of preparationDe(id).etapes) {
      if (/^(fouette|bats)\b/i.test(e)) assert.fail(`${id} : « ${e} » sans récipient`)
      if (/^Mélange (la farine|le beurre|les œufs)/.test(e)) assert.fail(`${id} : « ${e} » sans saladier`)
    }
  assert.ok(preparationDe('Q05').etapes.some((e) => e.startsWith('Dans un saladier, fouette les œufs')))
})

test('les quantités en cuisine : 4,5 plutôt que 4½ (Elisa, 5 déc.)', async () => {
  const { fraction } = await loadTs('src/lib/recettes.ts')
  assert.equal(fraction(0.5), '0,5')
  assert.equal(fraction(1.5), '1,5')
  assert.equal(fraction(4.5), '4,5')
  assert.equal(fraction(2), '2')
  assert.equal(fraction(0.25), '0,25')
  const bolo = lignesDe(r('Q01'), 1, 1)
  assert.ok(bolo.lignes.every((l) => !/[½¼¾⅓⅔]/.test(l.besoin)), bolo.lignes.map((l) => l.besoin).join(' / '))
})

test('grossesse : ni lait cru, ni charcuterie crue, ni poisson cru ou fumé, ni œufs peu cuits, ni alcool (Elisa, 2 déc.)', async () => {
  const { grossesseDe } = await loadTs('src/lib/regimes.ts')
  const avec = (id) => r(id).regimes.includes('grossesse')
  for (const id of ['Q01', 'Q09', 'Q05', 'W01', 'D03', 'VG04', 'F09']) assert.ok(avec(id), id)
  for (const id of ['Q02', 'W04', 'W07', 'W08', 'D08', 'D09', 'D24', 'E01', 'E02', 'E03', 'SG01', 'SG02', 'F13', 'TH1']) assert.ok(!avec(id), id)
  assert.ok(LES_RECETTES.filter((x) => x.cat === 'bebe').every((x) => !x.regimes.includes('grossesse')))
  // ce qui se fait enceinte, avec une précaution écrite dans la fiche
  assert.match(grossesseDe(r('Q12')).note, /vin par du bouillon/)
  assert.match(grossesseDe(r('MA3')).note, /jaune compris/)
  assert.match(grossesseDe(r('D01')).note, /sans le rhum/)
  assert.equal(grossesseDe(r('Q01')).note, null)
  assert.ok(LES_RECETTES.filter((x) => x.regimes.includes('grossesse')).length >= 170)
})

test('le brunch : le sucré et le salé d’un brunch, en un filtre (Elisa, 2 déc.)', () => {
  const brunch = LES_RECETTES.filter((x) => x.regimes.includes('brunch'))
  assert.ok(brunch.length >= 25, `${brunch.length}`)
  for (const id of ['F04', 'D01', 'D11', 'Q05', 'Q07', 'VG13', 'E03']) assert.ok(r(id).regimes.includes('brunch'), id)
  for (const id of ['W04', 'Q01', 'F01']) assert.ok(!r(id).regimes.includes('brunch'), id)
  // un filtre, pas une pastille de plus sur la fiche
  assert.ok(brunch.every((x) => x.regimes.includes('brunch')))
})

test('« Ce soir, on mange quoi ? » : un plat de saison par jour, faisable un soir de semaine (Elisa, 2 déc.)', async () => {
  const { ideesDuSoir, estDeSaison } = await loadTs('src/lib/recettes.ts')
  const { preparationDe, tempsDe } = await loadTs('src/lib/etapes/index.ts')
  const mercredi = new Date(2026, 11, 2, 19)
  const idees = ideesDuSoir(mercredi)
  assert.ok(idees.length >= 20, `${idees.length}`)
  // la même idée pour toute la famille, toute la journée
  assert.equal(ideesDuSoir(new Date(2026, 11, 2, 8))[0].id, idees[0].id)
  // un plat (ni dessert, ni entrée, ni recette pour bébé), de saison d'abord, jamais hors saison
  assert.ok(idees.every((x) => x.cat === 'quotidien' && x.mois.includes(12)))
  assert.ok(estDeSaison(idees[0], mercredi))
  const k = idees.findIndex((x) => !estDeSaison(x, mercredi))
  assert.ok(idees.slice(k).every((x) => !estDeSaison(x, mercredi)), 'les plats de saison viennent tous avant les autres')
  // un soir de semaine : 30 min au plus aux fourneaux, sans repos obligé
  for (const x of idees) {
    const p = preparationDe(x.id)
    assert.ok(tempsDe(p).actif <= 30 && p.minutes <= 75 && (!p.repos || p.reposFacultatif), x.nom)
  }
  // le samedi, les plats du week-end aussi
  assert.ok(ideesDuSoir(new Date(2026, 11, 5, 19)).some((x) => x.cat === 'weekend'))
  // d'un jour à l'autre, l'idée change ; on fait le tour des plats de saison avant d'y revenir
  const semaine = [7, 8, 9, 10, 11].map((j) => ideesDuSoir(new Date(2026, 11, j, 19))[0].id)
  assert.ok(new Set(semaine).size >= 4, semaine.join(' '))
})

test('le mode cuisine à voix haute : les heures et les fractions se disent, les quantités suivent l’étape (Elisa, 2 déc.)', async () => {
  const { pourLaVoix, dosesDites } = await loadTs('src/lib/etapes/voix.ts')
  assert.equal(pourLaVoix('Laisse mijoter 20\u00a0min (1h30 si tu as le temps), puis 2h au frais.'), 'Laisse mijoter 20 min (1 heure 30 si tu as le temps), puis 2 heures au frais.')
  assert.equal(pourLaVoix('Oignons, 1½ ; Beurre, ½ ; Farine, 2¾ ; Eau, ⅓'), 'Oignons, 1 et demi ; Beurre, un demi ; Farine, 2 et trois quarts ; Eau, un tiers')
  // « 6 pièces » se dit « 6 » ; ce qui n'a pas de quantité (la moutarde, le sel) ne se dit pas
  assert.equal(dosesDites([{ nom: 'Steak', besoin: '6 pièces' }, { nom: 'Frites', besoin: '1 kg' }, { nom: 'Moutarde', besoin: '' }]), ' Il te faut : Steak, 6 ; Frites, 1 kg.')
  assert.equal(dosesDites([{ nom: 'Sel', besoin: '' }]), '')
  // toutes les étapes de toutes les recettes passent sans laisser un signe que la voix lirait mal
  const { preparationDe, idsAvecEtapes } = await loadTs('src/lib/etapes/index.ts')
  for (const id of idsAvecEtapes()) for (const e of preparationDe(id).etapes) assert.doesNotMatch(pourLaVoix(e), /[½¼¾⅓⅔\u00a0\u202f]|\dh\d|\dh\b/, `${id} : ${e}`)
})

test('une recette mal tapée se trouve quand même (Elisa, 3 déc.)', () => {
  const lasagnes = chercherRecettes('lasagnes')[0]
  assert.ok(lasagnes, 'des lasagnes dans les recettes')
  assert.ok(chercherRecettes('lazagnes').includes(lasagnes))
  assert.equal(chercherRecettes('zorglub').length, 0)
  const tapee = recetteDe('lasagnes')
  if (tapee) assert.equal(recetteDe('lazagnes')?.id, tapee.id)
})


test('« Le petit + Nidoo » apporte une vraie info en plus : il ne redit pas son étape (une relecture UX, 5 déc.)', async () => {
  const { preparationDe } = await loadTs('src/lib/etapes/index.ts')
  const { astucesPour } = await loadTs('src/lib/etapes/astuces.ts')
  const plat = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  const VIDES = new Set('dans avec pour plus sans tout tous toute toutes elle elles leur leurs puis pendant avant apres quand bien tres peu fais faire fait ajoute ajouter mets mettre cette cela comme encore aussi minutes environ quelques petit petite'.split(' '))
  const mots = (t) => new Set(plat(t).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((m) => m.length >= 4 && !VIDES.has(m)).map((m) => m.replace(/(es|s|x)$/, '')))
  for (const r of LES_RECETTES) {
    const p = preparationDe(r.id)
    if (!p) continue
    for (const a of astucesPour(r.id, p.etapes)) {
      const ma = mots(a.texte)
      const me = mots(p.etapes[a.etape])
      const commun = [...ma].filter((m) => me.has(m)).length
      assert.ok(ma.size < 5 || commun / ma.size < 0.7, `${r.id} : « ${a.texte} » redit « ${p.etapes[a.etape]} »`)
    }
  }
})

test('les cuillères se disent en cuillères, pas en centilitres (Elisa, 5 déc. : « Graines de chia — 2 cl »)', async () => {
  const { cuilleres } = await loadTs('src/lib/recettes.ts')
  assert.equal(cuilleres(1, 'cas'), '1 cuillère à soupe')
  assert.equal(cuilleres(1.5, 'cac'), '1,5 cuillère à café')
  assert.equal(cuilleres(4, 'cas'), '4 cuillères à soupe')
  const skyr = lignesDe(r('EQ04'), 4).lignes.find((l) => l.nom === 'Graines de chia')
  assert.equal(skyr.besoin, '4 cuillères à café')
  for (const x of LES_RECETTES) for (const l of lignesDe(x, 4).lignes) {
    const ing = x.ingredients.find((i) => i.nom === l.nom)
    if (ing?.unit === 'cas' || ing?.unit === 'cac') assert.match(l.besoin, /cuillères? à (soupe|café)$/, `${x.id} ${l.nom} : ${l.besoin}`)
  }
})

test('le mode cuisine dit les quantités en clair : « 1,25 kg de pommes de terre », « 2,5 oignons », « 1 oignon » (relecture du 5 déc.)', async () => {
  const { enClair, qteAcote, auNombre } = await loadTs('src/lib/recettes.ts')
  const t = lignesDe(r('W07'), 5).lignes
  const dit = (nom) => { const c = enClair(ligne({ lignes: t }, nom)); return `${c.qte} ${c.reste}` }
  assert.equal(dit('Pommes de terre'), '1,25 kg de pommes de terre')
  assert.equal(dit('Reblochon'), '1,5 reblochon')
  assert.equal(dit('Oignons'), '2,5 oignons')
  assert.equal(qteAcote(ligne({ lignes: t }, 'Oignons')), '2,5')
  assert.equal(auNombre('Oignons', 1), 'oignon')
  assert.equal(auNombre('Poireaux', 1), 'poireau')
  assert.equal(auNombre('Steak haché', 6), 'steaks hachés')
  assert.equal(auNombre('Saumon', 3), 'pavés de saumon')
  assert.equal(auNombre('Saucisses de Toulouse', 1), 'saucisse de Toulouse')
  assert.equal(auNombre('Céleri', 1), null)
  // « d'huile », « de haricots »
  for (const x of LES_RECETTES) for (const l of lignesDe(x, 4).lignes) {
    const c = enClair(l)
    if (!c) continue
    assert.doesNotMatch(c.reste, /^de [aeiouœéèêâîô]/i, `${x.id} : ${c.qte} ${c.reste}`)
    assert.doesNotMatch(`${c.qte} ${c.reste}`, /pièces? de (?!céleri|pak)/, `${x.id} : ${c.qte} ${c.reste}`)
  }
})

test('un minuteur dit ce qui cuit, et la mise en place les ustensiles (relecture du 5 déc.)', async () => {
  const { preparationDe, ceQuiCuit, ustensilesDe } = await loadTs('src/lib/etapes/index.ts')
  const p = preparationDe('W07')
  assert.deepEqual(ceQuiCuit(p, 0), { titre: 'Cuisson des pommes de terre', court: 'Pommes de terre' })
  assert.equal(ceQuiCuit(p, 4).titre, 'Cuisson au four')
  assert.deepEqual(ustensilesDe(p), ['Four 200 °C', 'Cuit-vapeur', 'Poêle', 'Plat'])
  // les moules-frites n'ont pas de moule à gâteau
  assert.ok(!ustensilesDe(preparationDe('W11')).includes('Moule'))
  for (const x of LES_RECETTES) {
    const q = preparationDe(x.id)
    if (!q) continue
    q.attentes.forEach((a, i) => a && assert.ok(ceQuiCuit(q, i).titre.length < 40, `${x.id} ${i}`))
  }
})
