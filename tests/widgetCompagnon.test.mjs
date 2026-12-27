import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

// Le compagnon dans son widget : il réagit avant la réponse du serveur (Elisa, 27 déc.), donc il compte comme lui.
const { LOVE, SHOP } = await loadTs('src/lib/data.ts')
const { MEMBRES_ANIMAUX } = await loadTs('src/lib/membresAnimaux.ts')
const { HABITS } = await loadTs('src/lib/habitsAnimaux.ts')
const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const swift = lire('ios/App/NidooWidgets/Compagnon.swift')
const image = (n) => existsSync(new URL(`../ios/App/NidooWidgets/Assets.xcassets/${n}.imageset/${n}.png`, import.meta.url))

test('chaque animal a toutes ses réactions, et chaque jouet son dessin', () => {
  const poses = [...new Set([...swift.matchAll(/"(-[a-z]+)"/g)].map((m) => m[1]))]
  assert.deepEqual(poses.sort(), ['-content', '-joue', '-mange', '-ravi'])
  for (const espece of Object.keys(MEMBRES_ANIMAUX)) for (const p of ['', ...poses]) assert.ok(image(`pet-${espece}${p}`), `pet-${espece}${p}`)
  // et avec chaque tenue de la boutique (Elisa, 27 déc.)
  const tenues = JSON.parse(`[${/let t = c\.tenue, \[(.*?)\]/.exec(swift)[1]}]`)
  assert.deepEqual([...tenues].sort(), [...HABITS].sort())
  assert.deepEqual(SHOP.filter((i) => i.key.startsWith('habit:')).map((i) => i.key).sort(), [...HABITS].sort())
  for (const espece of Object.keys(MEMBRES_ANIMAUX)) for (const t of tenues) for (const p of ['', ...poses]) assert.ok(image(`pet-${espece}-${t.slice(6)}${p}`), `pet-${espece} ${t} ${p}`)
  const jouets = SHOP.filter((i) => i.key.startsWith('jeu:')).map((i) => i.key.slice(4))
  assert.deepEqual(JSON.parse(`[${/static let jouets = \[(.*?)\]/.exec(swift)[1]}]`), jouets)
  for (const n of [...jouets.map((j) => `jouet-${j}`), 'gamelle', 'brosse', 'friandises', 'main-exemple']) assert.ok(image(n), n)
})

test('l’amour gagné : le même que dans l’appli', () => {
  const compter = swift.slice(swift.indexOf('static func compter('))
  const gain = (g) => Number(new RegExp(`case "${g}":[\\s\\S]*?gain = (\\d)`).exec(compter)[1])
  assert.equal(gain('friandise'), LOVE.treat)
  assert.equal(gain('repas'), LOVE.feed)
  const [, jeu, autre] = /gain = g == "jeu" \? (\d) : (\d)/.exec(swift)
  assert.deepEqual([Number(jeu), Number(autre), Number(autre)], [LOVE.play, LOVE.pet, LOVE.brush])
})

test('la base connaît les gestes du widget', () => {
  const sql = lire('supabase/migrations/20261227200000_widget_compagnon.sql')
  for (const g of ['caresse', 'brosse', 'jeu', 'repas', 'friandise']) assert.match(sql, new RegExp(`v_txt = '${g}' then perform public\\.`))
  for (const c of ['repas', 'croquettes', 'jouets', 'faits']) assert.match(sql, new RegExp(`'${c}', `))
})
