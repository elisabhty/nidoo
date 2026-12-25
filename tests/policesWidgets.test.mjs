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

test('plus d’écriture à la main (Elisa, 25 déc.), ni dans les widgets ni dans l’appli', () => {
  assert.doesNotMatch(swift, /Noteworthy|Bradley|Marker Felt|Snell/)
  assert.doesNotMatch(readFileSync('src/components/scenesGestes.tsx', 'utf8'), /Noteworthy|cursive/)
})
