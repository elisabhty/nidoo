import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const ici = (f) => new URL(`../${f}`, import.meta.url)

test('chaque compagnon a son dessin debout, et ses mesures (Elisa, 29 déc.)', async () => {
  const { DEBOUT } = await loadTs('src/lib/compagnonDebout.ts')
  const { SPECIES } = await loadTs('src/lib/data.ts')
  for (const { key } of SPECIES) {
    assert.ok(existsSync(ici(`public/art/debout-${key}.webp`)), key)
    const d = DEBOUT[key]
    assert.ok(d && d.mains > 0.25 && d.mains < 0.55 && d.large < 1, key)
  }
})

test('dans les jeux, c’est le compagnon de la maison, avec son prénom : jamais Mochi (Elisa, 29 déc.)', () => {
  const jeux = readdirSync(ici('src/components')).filter((f) => /^(jeux|porte|parties|tourJeu|carteFin|motmystere|gamePresentation|avecQui)\w*\.tsx$/.test(f))
  assert.ok(jeux.length >= 10)
  for (const f of jeux) {
    const code = readFileSync(ici(`src/components/${f}`), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n')
    assert.doesNotMatch(code, /['"`>][^'"`\n]*\bMochi\b[^'"`\n]*['"`<]\B|porte-panda|stickers\/panda-/, f)
  }
})
