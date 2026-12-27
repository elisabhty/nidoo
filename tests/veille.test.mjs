import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const tous = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? tous(p) : [p] })
const SRC = new URL('../src', import.meta.url).pathname

// Elisa, 27 déc. : « l'appli est lente en général et flash beaucoup »
test('au repos, l’accueil laisse le téléphone tranquille : rien ne s’abonne au tour d’une animation', () => {
  assert.match(lire('src/main.tsx'), /^import '\.\/lib\/veille'/, 'avant React')
  for (const f of tous(SRC)) if (/\.tsx?$/.test(f) && !f.endsWith('veille.ts')) assert.doesNotMatch(readFileSync(f, 'utf8'), /onAnimationIteration|['"]animationiteration['"]/, f)
})
test('un dessin SVG ne tourne pas sans fin sur l’accueil (sa boîte, oui)', () => {
  const s = lire('src/index.css')
  assert.doesNotMatch(s, /\.moment-(?:jour|nuit) svg \{[^}]*infinite/)
  assert.match(s, /\.moment-nuit \{ animation: luneBerce/)
})
test('les yeux se ferment à l’heure dite, sans animation qui dure', () => {
  for (const f of ['src/lib/animer.ts', 'src/components/PersoVivant.tsx', 'src/components/petVivant.tsx']) assert.doesNotMatch(lire(f), /animate\(\[\{ opacity: [01] \}, \{ opacity: [01]/, f)
})
test('chez soi, le fond de la page est clair, même la nuit', () => {
  assert.ok(lire('index.html').includes('html[data-nuit][data-chez] body { background: #f8f7fc; }'))
  assert.ok(lire('src/App.tsx').includes("d.chez = ''"))
})
test('changer de langue ne repasse pas par l’écran de démarrage', () => {
  const s = lire('src/App.tsx')
  assert.ok(s.includes("dejaOuverte && !chargeEncore ? null : 'la'"))
  assert.match(lire('src/components/langueSheet.tsx'), /fondreVers\(/)
})
