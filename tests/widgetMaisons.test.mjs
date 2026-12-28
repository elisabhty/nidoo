// Une maison précise par widget (Elisa, 28 déc. : « ceux qui ont 2 maisons, les widgets, c'est comment ? »). Ce que le téléphone garde :
// ci/maisons/essais.swift, sur un Mac.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const { fichesDesMaisons, cheminChez } = await loadTs('src/lib/maisonsWidgets.ts')
const cercle = (id, name, house_type = 'maison') => ({ family: { id, name, house_type }, me: { id: `moi-${id}` } })

test('chaque maison garde son toit : violet pour la première, vert pour la deuxième', () => {
  assert.deepEqual(fichesDesMaisons([cercle('a', ' Les Martin '), cercle('b', 'Chez Mamie', 'chalet'), cercle('c', 'Au bureau', 'autre')]), [
    { id: 'a', n: 'Les Martin', m: 'maison', t: 0, moi: 'moi-a' }, { id: 'b', n: 'Chez Mamie', m: 'chalet', t: 1, moi: 'moi-b' }, { id: 'c', n: 'Au bureau', m: 'maison', t: 0, moi: 'moi-c' }])
  for (const m of ['maison', 'appartement', 'chalet']) for (const t of ['maison', 'autre']) assert.ok(existsSync(new URL(`../ios/App/NidooWidgets/Assets.xcassets/${t}-${m}.imageset/${t}-${m}.png`, import.meta.url)), `${t}-${m}`)
})
test('le lien d’un widget dit sa maison, puis où aller ; sans maison, rien ne change', () => {
  assert.deepEqual(cheminChez('chez/b-1/agenda/evt/y-aller'), { maison: 'b-1', chemin: 'agenda/evt/y-aller' })
  assert.deepEqual(cheminChez('chez/b-1/maison'), { maison: 'b-1', chemin: 'maison' })
  for (const c of ['maison', 'budget/maison/photo', 'chez/', 'chez/b-1', 'partage/chez/b/c']) assert.equal(cheminChez(c), null)
})
test('tous les widgets de la maison proposent de la choisir ; « Urgences » est à la personne', () => {
  const dossier = 'ios/App/NidooWidgets/', tout = readdirSync(new URL(`../${dossier}`, import.meta.url)).filter((f) => f.endsWith('.swift')).map((f) => lire(dossier + f)).join('\n')
  const fixes = [...tout.matchAll(/StaticConfiguration\(kind: "(\w+)"/g)].map((m) => m[1])
  assert.deepEqual(fixes, ['NidooUrgences'])
  const reglables = [...tout.matchAll(/ AppIntentConfiguration\(kind: "(\w+)", intent: (\w+)\.self/g)]
  assert.equal(reglables.length, 16)
  for (const [, , intent] of reglables) assert.ok(new RegExp(`struct ${intent}: WidgetConfigurationIntent \\{[^}]*var maison: MaisonChoisie\\?`).test(tout), intent)
  // un bouton ou un lien qui oublierait sa maison agirait dans la dernière ouverte
  const vues = tout.replace(/^\s*\/\/.*$/gm, '')
  assert.deepEqual([...vues.matchAll(/(?<!\w)(?:Button|Toggle)\([^\n]*intent: (?!intent\.chez)[^\n]*/g)].map((m) => m[0]), [])
  assert.deepEqual([...vues.matchAll(/Link\(destination: Partage\.lien\("([^"]+)"\)/g)].map((m) => m[1].split('/')[0]).filter((x) => x !== 'urgences'), [])
})
test('un compte, une clé ou une maison qui change : rien de l’ancien ne reste dans l’iPhone', () => {
  const p = lire('ios/App/App/NidooPlugin.swift'), m = lire('ios/App/Partage/Maisons.swift')
  assert.ok(/func oublier\([\s\S]{0,700}Tiroir\.vider\(\)/.test(p))
  assert.ok(p.includes('Tiroir.vider(sauf: Set(fiches.map(\\.id))'))
  for (const k of ['nuits', 'budgets', 'deux', 'mois', '"etat"', '"cle"', '"local"', '"photos_vues"']) assert.ok(m.slice(m.indexOf('private static let siennes'), m.indexOf('static func sienne')).includes(k.replace(/^(\w+)$/, '"$1"')), k)
  // personne ne lit le groupe d'apps en passant à côté du tiroir
  for (const d of ['ios/App/NidooWidgets/', 'ios/App/Partage/', 'ios/App/App/']) for (const f of readdirSync(new URL(`../${d}`, import.meta.url)).filter((x) => x.endsWith('.swift') && x !== 'Partage.swift')) {
    assert.ok(!/UserDefaults\(suiteName/.test(lire(d + f)), f)
  }
})
