// L'appli reste fluide (Elisa, 27 déc. : « elle a mis du temps à charger et est moins fluide », « quand on passe d'onglet en
// onglet ça saute », « les micro-interactions, c'est au ralenti »). Ce qui l'avait ralentie ne doit pas revenir.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const feuilles = (d) => readdirSync(new URL(`../${d}`, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? feuilles(`${d}/${e.name}`) : e.name.endsWith('.css') ? [`${d}/${e.name}`] : []))

test('aucune règle « :has() » sur un bloc qui contient toute l’appli : un rien refaisait le style de toute la page', () => {
  for (const f of feuilles('src')) {
    const css = lire(f).replace(/\/\*[\s\S]*?\*\//g, '')
    const m = /(?:^|[\s,}>~+(])(?::root|html|body|#root|\.app-clavier|\.app-frame|\.nidoo-interieur|\.nidoo-panes|\.nidoo-screen-scroll|\.nidoo-home-scroll|\.nav-voile)[^\s,{>~+]*:has\(/.exec(css)
    assert.equal(m, null, `${f} : ${m && css.slice(m.index, m.index + 90)}`)
  }
})

test('dans le jardin, on marche par une transformation : jamais une mise en page refaite à chaque image', () => {
  const maison = lire('src/components/House.tsx')
  assert.match(maison, /<Marcheur\b/)
  assert.doesNotMatch(maison, /transition:[^\n]*(left|bottom|width) \$\{/)
  assert.doesNotMatch(lire('src/components/PersoVivant.tsx'), /animate\([^\n]*zIndex/)
})

test('les tenues et les membres se préparent à côté de l’écran, et la page sait encore le faire seule', () => {
  assert.match(lire('src/main.tsx'), /ouvrirAtelier\(\)/)
  const habille = lire('src/lib/habille.ts'), marionnettes = lire('src/lib/marionnettes.ts')
  assert.match(habille, /atelier\.tenue\?\.\(look\)\.catch\(\(\) => null\)/)
  assert.match(habille, /tour\(\(\) => rendre\(/)
  assert.match(marionnettes, /decoupe\.faire\?\.\(look, echelle\)\.catch\(\(\) => null\)/)
  // l'atelier ne connaît pas la page : ni document, ni window
  assert.doesNotMatch(lire('src/lib/atelier.worker.ts').replace(/\/\/.*$/gm, ''), /\b(document|window)\b/)
  assert.doesNotMatch(marionnettes.replace(/\/\/.*$/gm, ''), /document\./)
})

test('passer d’un onglet à l’autre ne recalcule pas les cinq pages', () => {
  const app = lire('src/App.tsx')
  for (const p of ['PageMaison', 'PageFil', 'PageOrganiser', 'PageEnvies', 'PageFamille']) {
    assert.match(app, new RegExp(`const ${p} = memo\\(`))
    const balise = new RegExp(`<${p} [^>]*(?:=>[^>]*)*>`).exec(app)?.[0] ?? ''
    assert.ok(balise, p)
    // une fonction écrite sur place est neuve à chaque fois : la page se recalculerait quand même
    assert.doesNotMatch(balise, /=\{\(/, balise)
  }
})
