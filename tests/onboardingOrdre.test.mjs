import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = readFileSync(new URL('../src/screens/Onboarding.tsx', import.meta.url), 'utf8')

test('après le film : widgets, moments, maison ; le parcours revient dans l’ordre inverse', () => {
  assert.match(source, /return \['bonjour', 'widget', 'moments', 'nid', \.\.\.profil,/)
  assert.match(source, /<IntroVideo commencer=\{\(\) => \{ setFilmRevu\(true\); setPath\('creer'\); aller\('widget'\) \}/)
  assert.match(source, /aller\(flow\[i \+ 1\]\)/)
  assert.match(source, /aller\(flow\[i - 1\], true\)/)
  assert.match(source, /if \(rejoint\) return \['bonjour', 'code', \.\.\.profil, \.\.\.fin\]/)
})
