import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'

// Elisa, 28 déc. : « En ouvrant Nidoo, il y a une page blanche. Après, ça met la page violette, mais au début c'est blanc. »
const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const page = lire('index.html'), lancement = lire('ios/App/App/Base.lproj/LaunchScreen.storyboard'), swift = lire('ios/App/App/NidooViewController.swift')
const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n;')
const ouvrir = ({ violet, garde = { 'nidoo.maison': 'x' }, a, largeur = 390 }) => {
  const dataset = {}, coffre = (o) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => { o[k] = String(v) } }), t = Date.parse(a)
  class Horloge extends Date { static now() { return t } }
  new Function('document', 'localStorage', 'sessionStorage', 'Date', 'innerWidth', 'nidooDepart', scripts)({ documentElement: { dataset, style: { setProperty() {} } } }, coffre(garde), coffre({}), Horloge, largeur, violet ? 'violet' : undefined)
  return dataset
}
const MIDI = '2026-12-28T12:00:00+01:00', SOIR = '2026-12-28T21:00:00+01:00'

test('l’image de lancement de l’iPhone est la page violette « nidoo », plus une page blanche vide', () => {
  for (const nom of ['Splash', 'SplashFond', 'SplashPoints']) {
    assert.match(lancement, new RegExp(`image="${nom}"`))
    const dossier = `ios/App/App/Assets.xcassets/${nom}.imageset`
    for (const { filename } of JSON.parse(lire(`${dossier}/Contents.json`)).images) assert.ok(existsSync(new URL(`../${dossier}/${filename}`, import.meta.url)), filename)
  }
  const [r, v, b] = /backgroundColor" red="([\d.]+)" green="([\d.]+)" blue="([\d.]+)"/.exec(lancement).slice(1).map((x) => Math.round(x * 255).toString(16))
  assert.equal(`#${r}${v}${b}`, '#2c1b70')
  assert.ok(page.includes('html[data-nuit] .demarrage { background: #2c1b70; }'), 'la même couleur dans la page')
  assert.match(page, /html\[data-nuit\] \.demarrage::before \{ opacity: 1; background: linear-gradient\(#2a1a6b, #2c1b70 38%, #38258a\)/, 'le dégradé de SplashFond (le refaire s’il change)')
})

test('l’image reste posée jusqu’à ce que la page soit peinte, et revient si la page se recharge', () => {
  for (const mot of ['peint', 'pret', 'recharge', 'commence']) { assert.ok(swift.includes(`dit('${mot}')`), mot); assert.ok(swift.includes(`case "${mot}":`), mot) }
  assert.match(swift, /asyncAfter\(deadline: \.now\(\) \+ 20\)/, 'et jamais plus de vingt secondes')
  assert.match(lire('capacitor.config.ts'), /SystemBars: \{ style: 'DARK' \}/)
  assert.match(lire('ios/App/App/Info.plist'), /<key>UIStatusBarStyle<\/key>\s*<string>UIStatusBarStyleLightContent<\/string>/)
})

test('la page prend la suite en violet, de jour comme de nuit ; une appli d’avant garde son départ clair le jour', () => {
  assert.deepEqual([ouvrir({ violet: true, a: MIDI }).nuit, ouvrir({ violet: true, a: SOIR }).nuit], ['depart', ''])
  assert.deepEqual([ouvrir({ a: MIDI }).nuit, ouvrir({ a: SOIR }).nuit], [undefined, ''])
  assert.ok('suite' in ouvrir({ violet: true, a: MIDI }) && !('suite' in ouvrir({ a: SOIR })))
  const premiere = ouvrir({ violet: true, garde: {}, a: MIDI })
  assert.ok('premiere' in premiere && !('nuit' in premiere))
  assert.match(lire('src/App.tsx'), /!demarrage && d\.nuit === 'depart'\) delete d\.nuit/, 'le violet du départ ne reste pas en plein jour')
})
