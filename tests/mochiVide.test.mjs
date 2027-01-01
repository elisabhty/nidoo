import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const src = readFileSync('src/components/mochiVide.tsx', 'utf8')
const poses = [...src.slice(src.indexOf('const POSES'), src.indexOf('} as const')).matchAll(/^ {2}(\w+): '([^']+)'/gm)].map(([, nom, image]) => ({ nom, image }))
const pages = ['src/components', 'src/screens'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.tsx')).map((f) => `${d}/${f}`))

test('chaque pose de Mochi a son image dans l’appli, et sert quelque part', () => {
  assert.ok(poses.length > 10)
  const tout = pages.filter((f) => !f.endsWith('mochiVide.tsx')).map((f) => readFileSync(f, 'utf8')).join('\n')
  for (const { nom, image } of poses) {
    assert.ok(existsSync(`public/art/${image}.webp`), image)
    assert.match(tout, new RegExp(`(pose|mochi)=(["']${nom}["']|\\{[^}]*'${nom}')`), nom)
  }
})
test('« Tout est fait ! » n’est plus un mot seul au milieu de la page (Elisa, 27 déc. : « ça fait triste ici »)', () => {
  assert.match(readFileSync('src/screens/Organize.tsx', 'utf8'), /<MochiVide[^>]*pose="fait"[^>]*titre="Tout est fait pour l’instant !"/)
})
test('la garde alternée et les personnes bloquées restent sobres', () => {
  for (const f of ['deuxEcrans', 'securiteMaison', 'nuits']) assert.doesNotMatch(readFileSync(`src/components/${f}.tsx`, 'utf8'), /mochiVide/)
})
