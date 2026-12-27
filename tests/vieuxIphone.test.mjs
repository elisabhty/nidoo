// Un iPhone d'avant iOS 16.4 ne connaît pas « (?<= » ni « (?<! » : une seule de ces écritures dans ce qui se charge au démarrage, et
// l'appli entière reste blanche (arrivé avec phrase.ts, puis avec le lecteur de tickets le 26 déc.). L'appli s'installe dès iOS 15.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readdirSync, readFileSync } from 'node:fs'

test('rien au démarrage qu’un iPhone d’avant iOS 16.4 ne sache lire', () => {
  const fichiers = readdirSync('src', { recursive: true }).filter((f) => /\.tsx?$/.test(f) && !f.startsWith('lib/lecture/'))
  assert.ok(fichiers.length > 300)
  for (const f of fichiers) for (const [i, l] of readFileSync(`src/${f}`, 'utf8').split('\n').entries()) {
    // (un commentaire peut en parler)
    if (/^\s*(?:\/\/|\*|\/\*\*)/.test(l)) continue
    assert.ok(!/\(\?<[=!]/.test(l), `src/${f}:${i + 1}`)
  }
})
