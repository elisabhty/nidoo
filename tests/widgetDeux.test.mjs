import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
import { FICHIER, fabriquer } from '../ci/deux/fabriquer.mjs'

const lire = (f) => readFileSync(f, 'utf8')
const SQL = 'supabase/migrations/20261226020000_widgets_deux.sql'
const VUES = 'ios/App/NidooWidgets/VuesDeux.swift'

test('les cas donnés au widget sont ceux des règles de l’appli (sinon : node ci/deux/fabriquer.mjs)', async () => {
  const texte = await fabriquer()
  assert.equal(lire(FICHIER), texte)
  assert.ok(JSON.parse(texte).cas.length > 100)
})

test('le lien du widget ouvre la page de cet enfant, et rien d’autre', async () => {
  const { deuxDuChemin, enfantDuChemin } = await loadTs('src/lib/enfantRecu.ts', { sansReact: true })
  assert.equal(deuxDuChemin('deux/m1'), 'm1')
  for (const c of ['deux', 'maison', 'enfant/m1', 'deuxieme/m1', `enfant/${'a'.repeat(64)}`]) assert.equal(deuxDuChemin(c), null)
  assert.equal(enfantDuChemin('deux/m1'), null)
})

test('le widget, la page et le serveur parlent de la même chose', () => {
  assert.ok(lire('ios/App/Partage/DeuxDirect.swift').includes('"widget_deux"'))
  assert.ok(/create function public\.widget_deux\(p_key text\)/.test(lire(SQL)))
  assert.ok(/grant execute on function public\.widget_deux\(text\)/.test(lire(SQL)))
  assert.ok(lire('ios/App/App/NidooPlugin.swift').includes('CAPPluginMethod(name: "deux"'))
  assert.ok(lire('src/lib/deuxDirect.ts').includes("pontSait('deux')"))
  assert.ok(lire('src/components/catalogueWidgets.tsx').includes("NidooDeux: 'deux'"))
})

test('le planning reste privé : au parent qui décide, ou à sa maison s’il l’a montré ; ni lien, ni code, ni motif', () => {
  const sql = lire(SQL)
  assert.ok(/and \(c\.moi or \(c\.montre and e\.rythme is not null\)\)/.test(sql))
  assert.ok(/'demandes', case when c\.moi then/.test(sql))
  assert.ok(!/'jeton'|'agenda|'code'|'motif/.test(sql), 'rien de ce qui doit rester dans l’appli')
  assert.ok(!/\b(insert|update|delete)\b/i.test(sql.replace(/--.*/g, '')), 'le widget ne change rien')
  // ni île dynamique, ni écran verrouillé : ce planning ne se montre pas à qui passe
  const vues = lire(VUES)
  assert.ok(vues.includes('.supportedFamilies([.systemSmall, .systemMedium])'))
  assert.ok(!/ActivityKit|ActivityAttributes|accessoryRectangular/.test(vues))
  // changer de compte, quitter la maison ou se déconnecter efface ce que le téléphone gardait (tests/widgetMaisons.test.mjs)
  assert.equal(lire('ios/App/App/NidooPlugin.swift').split('DeuxMemoire.oublier()').length - 1, 1)
})

test('les mots du widget : « le relais », jamais « garde » ni « échange », et aucun compte à rebours (Elisa, 24 et 25 déc.)', () => {
  const dits = [...lire(VUES).replace(/^\s*\/\/.*$/gm, '').matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).filter((t) => /[A-Za-zÀ-ÿ]{3,} /.test(t))
  assert.ok(dits.length > 10)
  for (const t of dits) assert.ok(!/\bgarde\b|échang|dodo|plus que|encore \d|dans \d/i.test(t), t)
})

test('ses images et ses fichiers sont dans le projet', () => {
  const p = lire('ios/App/App.xcodeproj/project.pbxproj')
  const cibles = (f) => p.split('\n').filter((l) => l.includes(`/* ${f} in Sources */ = {`)).length
  assert.equal(cibles('DeuxRegles.swift'), 2)
  assert.equal(cibles('DeuxDirect.swift'), 2)
  assert.equal(cibles('VuesDeux.swift'), 1)
  for (const n of ['maison-maison', 'maison-appartement', 'maison-chalet', 'autre-maison', 'autre-appartement']) assert.ok(existsSync(`ios/App/NidooWidgets/Assets.xcassets/${n}.imageset/${n}.png`), n)
  assert.ok(existsSync('public/art/deux-maisons.webp'))
})
