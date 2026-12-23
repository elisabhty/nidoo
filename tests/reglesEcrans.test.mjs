import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync } from 'node:fs'

// Le 22 décembre, une règle de l'onboarding (« [data-vue] > * { pointer-events: none } ») touchait aussi le fil et les
// albums, qui ont le même attribut : on ne pouvait plus y défiler ni ouvrir un lien (Elisa, 23 déc.).
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '')
const couper = (s) => {
  const out = []
  let n = 0, ici = ''
  for (const c of s) {
    if (c === '(' || c === '[') n++
    if (c === ')' || c === ']') n--
    if (c === ',' && !n) { out.push(ici); ici = '' } else ici += c
  }
  return [...out, ici].map((x) => x.trim())
}

test('la feuille d’un écran ne coupe le toucher que chez elle', () => {
  for (const dossier of ['src/components', 'src/screens']) {
    for (const f of readdirSync(new URL(`../${dossier}`, import.meta.url)).filter((x) => x.endsWith('.css'))) {
      const s = sansCommentaires(readFileSync(new URL(`../${dossier}/${f}`, import.meta.url), 'utf8'))
      for (const m of s.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (!/pointer-events\s*:\s*none|touch-action\s*:\s*none/.test(m[2])) continue
        for (const sel of couper(m[1])) assert.ok(/[.#]/.test(sel), `${f} : « ${sel} » touche toute l'appli`)
      }
    }
  }
})

test('une page qui défile vers le bas ne glisse jamais de côté', async () => {
  const { readFileSync } = await import('node:fs')
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
  assert.match(css, /\.overflow-y-auto:not\(\.overflow-x-auto\)\s*\{\s*overflow-x:\s*hidden/)
})
