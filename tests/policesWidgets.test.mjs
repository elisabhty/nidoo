import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const DOSSIER = 'ios/App/NidooWidgets'
const swift = readdirSync(DOSSIER).filter((f) => f.endsWith('.swift')).map((f) => readFileSync(`${DOSSIER}/${f}`, 'utf8')).join('\n')
const declarees = [...readFileSync(`${DOSSIER}/Info.plist`, 'utf8').split('UIAppFonts')[1].split('</array>')[0].matchAll(/<string>(.+)<\/string>/g)].map((m) => m[1])

test('les widgets : chaque police écrite dans le code est livrée avec eux (sinon iOS en met une autre, sans rien dire)', () => {
  const projet = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8')
  assert.equal(declarees.length, 5)
  for (const f of declarees) {
    assert.ok(existsSync(`${DOSSIER}/Polices/${f}`), f)
    assert.ok(projet.includes(`/* ${f} in Resources */,`), `${f} : absente des ressources de l'extension`)
  }
  for (const [, nom] of swift.matchAll(/\.custom\("([^"\\]+)(?:\\\(style\))?"/g)) assert.ok(declarees.some((f) => f.startsWith(nom)), nom)
  for (const [, style] of swift.matchAll(/\? "(ExtraBold|Bold|SemiBold)"/g)) assert.ok(declarees.includes(`NidooTexte-${style}.ttf`), style)
})

test('l’écriture à la main (Elisa, 25 déc.) : seulement les légendes de « Photos et dessins », et pas une police d’Apple', () => {
  // le matin : « j'aime pas du tout la police » (celle d'Apple, sur les petits mots) ; le soir : « une petite légende manuscrite sous la photo »
  assert.doesNotMatch(swift, /Noteworthy|Bradley|Marker Felt|Snell/)
  assert.doesNotMatch(readFileSync('src/components/scenesGestes.tsx', 'utf8'), /Noteworthy|cursive/)
  for (const f of readdirSync(DOSSIER).filter((f) => f.endsWith('.swift') && !['Theme.swift', 'VuesPhotos.swift'].includes(f)))
    assert.doesNotMatch(readFileSync(`${DOSSIER}/${f}`, 'utf8'), /manuscrit\(|ALaMain|NidooMain/, f)
})
