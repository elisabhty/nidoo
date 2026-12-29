import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = readFileSync(new URL('../src/screens/WidgetAccueil.tsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/screens/widgetAccueil.css', import.meta.url), 'utf8')

test('le rappel agenda arrive après les autres widgets et se rejoue au toucher', () => {
  assert.match(source, /<RappelAgenda\/>/)
  assert.match(source, /className="pm-rdv" data-rejoue=\{rappel > 0 \|\| undefined\}/)
  assert.match(source, /onClick=\{\(\) => \{ tap\(\); rejouer\(n => n \+ 1\) \}\}/)
  assert.match(source, /key=\{\`icone-\$\{rappel\}\`\}/)
  assert.match(source, /key=\{\`jour-\$\{rappel\}\`\}/)
  assert.match(css, /animation:pm-rdv-arrive \.68s 1\.7s/)
  assert.match(css, /\.pm-rdv\[data-rejoue\] \{ --rdv-attente:0s \}/)
  assert.match(css, /animation:pm-rdv-calendrier 4s var\(--rdv-attente\) ease-in-out both/)
  assert.match(css, /animation:pm-rdv-jour 4s var\(--rdv-attente\) ease-in-out both/)
  assert.match(css, /@media \(prefers-reduced-motion:reduce\) \{\s*\.pm-rdv\[data-rejoue\] \.pm-rdv-jour/)
})
