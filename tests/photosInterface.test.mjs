import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lire = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')
test('budget et fin des courses passent par l’appareil Nidoo avant le scanner système', () => {
  const s = lire('components/budget.tsx')
  assert.match(s, /const ticket = async \(\) => \{[\s\S]*?const r = await prendrePhoto\(\{[^}]*document: true[^}]*\}\)[\s\S]*?if \(r instanceof File\) await fichiers\(\[r\], true\)[\s\S]*?else if \(r === 'natif'\) await scannerNatif\(\)/)
  assert.match(s, /onReprendre=\{\(\) => void ticket\(\)\}/)
  assert.match(s, /<Btn kind="teinte" onClick=\{ajout.ticket\}>/)
  assert.match(s, /accept="image\/\*,application\/pdf" multiple/)
  assert.doesNotMatch(s, /<Fichiers photo/)
})
test('recette et emploi du temps : photographie Nidoo, fichier et page supplémentaire conservés', () => {
  const c = lire('components/cours.tsx'), r = lire('components/importerRecette.tsx')
  assert.match(c, /unDocument \? champ.current\?\.click\(\) : void photographier\(\)/)
  assert.match(c, /await prendrePhoto\(\{[^}]*document: true[^}]*\}\)[\s\S]*?if \(r instanceof File\) await lire\(r\)/)
  assert.match(r, /if \(champ !== appareil\) \{ ouvrirChoixPhoto\(champ.current\); return \}/)
  assert.match(r, /await prendrePhoto\(\{[^}]*document: true[^}]*\}\)[\s\S]*?await lirePages\(\[r\], enPlus \? pages : \[\]\)/)
  assert.match(r, /const autrePage = \(\) => donner\(source.current, true\)/)
})
test('les choix d’image génériques proposent Nidoo et la photothèque, sans toucher au défi', () => {
  const s = lire('components/choisirPhotoNidoo.ts')
  assert.match(s, /label: 'Prendre une photo'/)
  assert.match(s, /label: 'Choisir dans la photothèque', fichier: champ/)
  assert.match(s, /if \(r instanceof File\) deposerDansChamp\(input, \[r\]\)/)
  assert.match(s, /else if \(r === 'natif'\) input.click\(\)/)
  for (const chemin of ['components/housePhotos.tsx','components/ressemblance.tsx','screens/Onboarding.tsx','components/Envies.tsx','components/sourcesDocument.tsx','components/importerEvenement.tsx','components/folderSouvenirs.tsx']) {
    assert.match(lire(chemin), /void choisirPhotoNidoo\(/, chemin)
  }
  assert.match(lire('components/sheets.tsx'), /prendrePhoto\(\{ titre: 'Défi du jour', consigne: challenge, galerie: false/)
  assert.match(lire('components/appareil.tsx'), /demande.document \? 2048 : 1280/)
})
