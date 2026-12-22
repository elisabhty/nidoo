import { test } from 'node:test'
import { strict as assert } from 'node:assert'

test('plus de série : ni flamme, ni jours de suite, ni widget (Elisa, 22 déc.)', async () => {
  const { readdirSync, readFileSync, statSync } = await import('node:fs')
  const lire = (d) => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? lire(`${d}/${f}`) : /\.(tsx?|swift)$/.test(f) ? [`${d}/${f}`] : []))
  for (const f of [...lire('src'), ...lire('ios/App/NidooWidgets')]) {
    const s = readFileSync(f, 'utf8')
    assert.ok(!/NidooSerie|VueSerie|joursEtoiles|jours? de suite['’"<`]|Ta série|Notre série|jours d’affilée/.test(s), f)
  }
})

test('les vidéos de Panda existent et se posent sur son dessin', async () => {
  const { readFileSync, existsSync } = await import('node:fs')
  const clips = JSON.parse(readFileSync(new URL('../src/lib/clipsPanda.json', import.meta.url)))
  for (const [nom, c] of Object.entries(clips)) {
    assert.ok(['coucou', 'victoire', 'regal', 'anniv', 'bienvenue', 'minuteur', 'photo'].includes(nom), nom)
    assert.ok(existsSync(new URL(`../public/${c.src}`, import.meta.url)), c.src)
    // sa dernière image gardée à part (bon appétit : la toque et la cuillère)
    if (c.fin) assert.ok(existsSync(new URL(`../public/${c.fin}`, import.meta.url)), c.fin)
    const [l, t, w, h] = c.dessin
    assert.ok(w > 0.3 && w <= 1 && h > 0.3 && h <= 1 && l >= -0.01 && t >= -0.01 && l + w <= 1.01 && t + h <= 1.01, `${nom} : ${c.dessin}`)
    assert.ok(c.images > 24 && c.fps > 0, nom)
  }
})
