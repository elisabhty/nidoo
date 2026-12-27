import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { DEMOS, planDe } = await loadTs('src/lib/demos.ts')
const ICI = new URL('..', import.meta.url).pathname

test('chaque étape d’une démonstration a ses vraies images, et le doigt se pose dedans', () => {
  for (const [nom, d] of Object.entries(DEMOS)) {
    assert.ok(d.etapes.length >= 1 && d.etapes.length <= 4, `${nom} : de une à quatre étapes`)
    assert.equal(new Set(d.etapes.map((e) => e.dit)).size, d.etapes.length, nom)
    for (const e of d.etapes) {
      assert.ok(e.plans.length, `${nom} : ${e.dit}`)
      assert.ok(e.dit.length <= 92, `${nom} : phrase trop longue (« rien de plus, c’est trop long »)`)
      for (const id of e.plans) {
        const p = planDe(nom, id)
        assert.ok(existsSync(`${ICI}public/${p.img}`), `${nom} ${id}`)
        for (const v of [...(p.doigt ?? []), ...(p.vers ?? [])]) assert.ok(v > 0 && v < 1, `${nom} ${id} : le doigt est hors de l’image`)
      }
    }
  }
})
test('aucune image en trop, et chacune reste légère', () => {
  const utiles = new Set(Object.entries(DEMOS).flatMap(([nom, d]) => d.etapes.flatMap((e) => e.plans.map((id) => planDe(nom, id).img.replace('./', '')))))
  const la = readdirSync(`${ICI}public/art/demo`).flatMap((d) => readdirSync(`${ICI}public/art/demo/${d}`).map((f) => `art/demo/${d}/${f}`))
  assert.deepEqual(la.filter((f) => !utiles.has(f)), [])
  for (const f of la) assert.ok(statSync(`${ICI}public/${f}`).size < 130_000, f)
})
test('la garde alternée montre la bonne couleur à chacun', () => {
  assert.match(DEMOS['lire-a'].etapes[0].dit, /En lilas, les nuits chez toi/)
  assert.match(DEMOS['lire-b'].etapes[0].dit, /En vert, les nuits chez toi/)
  const s = readFileSync(`${ICI}src/components/deuxAide.tsx`, 'utf8')
  for (const k of [...s.matchAll(/\{ k: '(\w+)'/g)].map((m) => m[1])) { assert.ok(DEMOS[`${k}-a`], k); if (k !== 'code') assert.ok(DEMOS[`${k}-b`], k) }
})

const LANGUES = ['en', 'es', 'pt', 'it', 'de']
const prisesDe = (l) => ({ brut: JSON.parse(readFileSync(`${ICI}demos/${l}/plans.json`, 'utf8')), base: `demos/${l}/` })
test('chaque langue a toutes ses démonstrations, filmées dans la langue (Elisa, 27 déc. : « Pareil pour vidéos guide »)', async () => {
  const { filmee } = await loadTs('src/lib/demos.ts')
  for (const l of LANGUES) {
    const prises = prisesDe(l), utiles = new Set()
    for (const [nom, d] of Object.entries(DEMOS)) {
      assert.ok(filmee(nom, prises), `${l} : ${nom} n’est pas filmée en entier`)
      for (const id of d.etapes.flatMap((e) => e.plans)) {
        const p = planDe(nom, id, prises)
        utiles.add(p.img)
        assert.ok(existsSync(`${ICI}${p.img}`), `${l} ${nom} ${id}`)
        assert.ok(statSync(`${ICI}${p.img}`).size < 130_000, p.img)
        for (const v of [...(p.doigt ?? []), ...(p.vers ?? [])]) assert.ok(v > 0 && v < 1, `${l} ${nom} ${id} : le doigt est hors de l’image`)
      }
    }
    const la = readdirSync(`${ICI}demos/${l}`).filter((d) => d !== 'plans.json').flatMap((d) => readdirSync(`${ICI}demos/${l}/${d}`).map((f) => `demos/${l}/${d}/${f}`))
    assert.deepEqual(la.filter((f) => !utiles.has(f)), [])
  }
})
test('les phrases des démonstrations se disent dans chaque langue', async () => {
  const { parole } = await import('./langueNode.mjs')
  const phrases = new Set(Object.values(DEMOS).flatMap((d) => d.etapes.map((e) => e.dit)))
  for (const l of LANGUES) {
    await parole.changerLangue(l)
    for (const t of phrases) assert.ok(parole.exact(t), `${l} : ${t}`)
  }
  await parole.changerLangue('fr')
})
test('les prises des autres langues restent sur le site : ni dans l’appli, ni dans ses mises à jour', () => {
  const y = readFileSync(`${ICI}.github/workflows/pages.yml`, 'utf8')
  assert.ok(y.indexOf('cp -r demos dist/art/demos') > y.indexOf('maj-paquet.mjs'))
  assert.ok(!existsSync(`${ICI}public/art/demos`))
})
