// Les cinq points laissés à décider après la visite de l'appli (Elisa, 26 déc. 2026 : « Oui les 5 »).
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const C = await loadTs('src/lib/cours.ts')
const L = await loadTs('src/lib/lienImport.ts', { sansReact: true })
const { iconeDe, coinsDuRayon } = await loadTs('src/lib/courses.ts', { sansReact: true })
const { SPECIES } = await loadTs('src/lib/data.ts', { sansReact: true })
const { estBebe } = await loadTs('src/lib/personnes.ts', { sansReact: true })

test('emploi du temps : le dimanche se choisit, et ne se montre que s’il sert', () => {
  assert.deepEqual([C.JOURS.length, C.JOURS_COURTS.length, C.JOURS[6]], [7, 7, 'Dimanche'])
  const cours = (jour) => ({ id: `c${jour}`, member_id: 'moi', jour, debut: '10:00', fin: '11:00', titre: 'Yoga', salle: null, semaine: 'toutes', preparatifs: [] })
  const d = (...j) => ({ cours: j.map(cours), enfants: [], seances: [], prets: [], zone: null })
  assert.equal(C.joursMontres(d(), 'moi'), 5)
  assert.equal(C.joursMontres(d(1, 6), 'moi'), 6)
  assert.equal(C.joursMontres(d(7), 'moi'), 7)
  assert.equal(C.joursMontres(d(7), 'papa'), 5)
  // dimanche 27 décembre 2026
  assert.equal(C.creneauxDuJour(d(7), 'moi', new Date(2026, 11, 27)).length, 1)
  // la base et la lecture d'une photo l'acceptent aussi
  assert.match(lire('supabase/migrations/20261226221500_cours_dimanche.sql'), /jour between 1 and 7/)
  assert.match(lire('supabase/functions/lire-emploi-du-temps/index.ts'), /jour >= 1 && jour <= 7/)
})

test('partager › NIDOO : le lien arrive entier, et rien d’autre qu’un vrai lien', () => {
  const code = (t) => 'partage/' + Buffer.from(t, 'utf8').toString('base64url')
  for (const u of ['https://vm.tiktok.com/ZNd4xyz/', 'https://www.exemple.fr/p%C3%A2tes?a=1&b=2#c', `https://exemple.fr/${'a'.repeat(1500)}`]) assert.equal(L.partageDuChemin(code(u)), u)
  for (const u of ['javascript:alert(1)', 'https://nom:secret@exemple.fr/', 'bonjour', `https://exemple.fr/${'a'.repeat(3000)}`]) assert.equal(L.partageDuChemin(code(u)), '', u.slice(0, 40))
  assert.equal(L.partageDuChemin('partage/%%%'), '')
  assert.equal(L.partageDuChemin('agenda/abc'), null)
})

test('l’extension est dans l’appli, avec la même clé de coffre des deux côtés', () => {
  const projet = lire('ios/App/App.xcodeproj/project.pbxproj')
  assert.match(projet, /NidooPartager\.appex in Embed Foundation Extensions/)
  assert.equal(projet.match(/PRODUCT_BUNDLE_IDENTIFIER = com\.getupworkspace\.nidoo\.partager;/g).length, 2)
  assert.match(lire('ios/App/NidooPartager/PartagerViewController.swift'), /Coffre\.ecrire\("partage"/)
  assert.match(lire('ios/App/App/NidooPlugin.swift'), /Coffre\.lire\("partage"\)/)
  assert.match(lire('ios/App/NidooPartager/Info.plist'), /com\.apple\.share-services/)
})

test('rayon Bébé : chaque article a sa vraie image', () => {
  const attendu = { 'Body bébé': 'body-bebe', Hochet: 'hochet', 'Sérum physiologique': 'serum-dosettes', Bavoirs: 'bavoir', 'Céréales bébé': 'cereales-bebe', Veilleuse: 'veilleuse', Doudou: 'doudou', Gigoteuse: 'gigoteuse', 'Mouche-bébé': 'mouche-bebe', 'Lait infantile': 'lait-poudre', 'Gourdes bébé': 'gourde-bebe', 'Assiette bébé': 'assiette-bebe' }
  for (const [nom, icone] of Object.entries(attendu)) {
    assert.equal(iconeDe(nom), icone)
    assert.ok(existsSync(new URL(`../public/art/courses/${icone}.webp`, import.meta.url)), icone)
  }
  // ce qui ne change pas : une ampoule, des chaussettes, un torchon
  assert.deepEqual(['Ampoules', 'Chaussettes', 'Torchons', 'Doliprane'].map(iconeDe), ['ampoule', 'chaussettes', 'torchon', 'medicaments'])
  assert.deepEqual(coinsDuRayon('bebe').map((c) => c.titre), ['Le change', 'Les repas', 'Le bain et les soins', 'Dodo, habits et jeux'])
})

test('le panda à adopter ne porte plus le prénom de Mochi', () => {
  assert.equal(SPECIES.find((s) => s.key === 'panda').prenom, 'Bambou')
  assert.equal(SPECIES.some((s) => s.prenom === 'Mochi' || s.idees.includes('Mochi')), false)
})

test('une tâche ne se confie pas à un bébé', () => {
  assert.equal(estBebe({ user_id: null, avatar: 'perso:a3' }), true)
  assert.equal(estBebe({ user_id: null, avatar: 'perso:a2' }), false)
  assert.equal(estBebe({ user_id: 'u', avatar: 'perso:a3' }), false)
  assert.match(lire('src/components/choixQui.tsx'), /members\.filter\(\(m\) => !estBebe\(m\) \|\| qui\.includes\(m\.id\)\)/)
})
