import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
const lire = (f) => readFileSync(f, 'utf8')

test('la fin d’un jeu : la petite carte de Panda au bas de la page, plus d’écran violet (Elisa, 23 déc.)', () => {
  for (const f of ['jeux', 'parties', 'jeuxCompagnon', 'motmystere']) {
    const s = lire(`src/components/${f}.tsx`)
    assert.doesNotMatch(s, /VictoirePanda|EcranPanda/, f)
    assert.match(s, f === 'motmystere' ? /<CartePanda/ : /<CarteFin/, f)
  }
  const carte = lire('src/components/carteFin.tsx')
  assert.doesNotMatch(carte, /bg-black|absolute inset-0|surEcran/, 'elle ne recouvre jamais le plateau d’un voile')
})
test('la carte de fin : le plateau se voit en entier au-dessus, sans saut', () => {
  const css = lire('src/index.css')
  assert.match(css, /\.fin-place \{ position: sticky/)
  for (const x of ['morpion-cadre', 'p4-cadre', 'bataille-plateau', 'tour-boite']) assert.match(css, new RegExp(`\\.game-room:has\\(\\.fin-place\\) \\.${x} \\{`), x)
  assert.match(css, /\.p4-cadre, \.morpion-cadre, \.bataille-plateau \{ transition: max-width/)
})
