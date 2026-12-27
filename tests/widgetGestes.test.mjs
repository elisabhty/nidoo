import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { gesteEnAttente, DUREE } = await loadTs('src/lib/gesteDirectRegles.ts')
const { posesVoulues, cleDePose, posesAFaire, imagesDesAutres } = await loadTs('src/lib/posesVoulues.ts')
const lire = (f) => readFileSync(f, 'utf8')

const T = Date.parse('2026-12-25T10:00:00Z')
const il = (min) => new Date(T - min * 60000).toISOString()
const geste = (id, de, a, min, plus = {}) => ({ id, from_member: de, to_member: a, created_at: il(min), seen_at: null, kind: 'calin', ...plus })

test('le geste montré dans l’île : le dernier reçu, pas vu, récent, resté sans réponse', () => {
  assert.equal(gesteEnAttente([geste('1', 'mamie', 'moi', 30), geste('2', 'lea', 'moi', 5)], 'moi', T)?.id, '2')
  assert.equal(gesteEnAttente([geste('1', 'mamie', 'moi', 30, { seen_at: il(1) })], 'moi', T), null)
  assert.equal(gesteEnAttente([geste('1', 'mamie', 'moi', DUREE / 60000 + 1)], 'moi', T), null)
  assert.equal(gesteEnAttente([geste('1', 'mamie', 'lea', 3), geste('2', 'moi', 'mamie', 2)], 'moi', T), null)
  // je lui ai déjà envoyé quelque chose depuis : plus rien à rendre
  assert.equal(gesteEnAttente([geste('1', 'mamie', 'moi', 30), geste('2', 'moi', 'mamie', 10)], 'moi', T), null)
  assert.equal(gesteEnAttente([geste('1', 'mamie', 'moi', 30), geste('2', 'moi', 'mamie', 40)], 'moi', T)?.id, '1')
})

const membres = ['moi', 'mamie', 'lea'].map((id) => ({ id, avatar: `a-${id}`, display_name: id }))
test('les images des gestes : avec chacun, dans les deux sens, et de chacun seul', () => {
  const v = posesVoulues(membres, 'moi')
  assert.equal(v.length, 3 + 2 * 6)
  assert.equal(new Set(v.map(cleDePose)).size, v.length)
  const bisoua = v.find((p) => cleDePose(p) === 'bisoua-mamie')
  assert.deepEqual([bisoua.pose, bisoua.de.id, bisoua.a.id], ['bisou', 'moi', 'mamie'])
  // les noms que Swift lit
  const swift = lire('ios/App/NidooWidgets/Gestes.swift') + lire('ios/App/NidooWidgets/VuesGestes.swift') + lire('ios/App/NidooWidgets/VuesDirect.swift')
  for (const nom of new Set(v.map((p) => p.nom))) assert.ok(swift.includes(`"${nom}"`), nom)
  assert.deepEqual(posesVoulues([membres[0]], 'moi'), [])
})

test('on ne redessine que ce qui a changé, en commençant par ceux qui viennent d’envoyer un geste', () => {
  const v = posesVoulues(membres, 'moi'), sig = (p) => p.de.avatar + (p.a?.avatar ?? '')
  const faits = Object.fromEntries(v.map((p) => [cleDePose(p), sig(p)]))
  assert.deepEqual(posesAFaire(v, faits, sig, []), [])
  assert.deepEqual(posesAFaire(v, { ...faits, 'calin-lea': 'avant' }, sig, []).map(cleDePose), ['calin-lea'])
  assert.equal(posesAFaire(v, {}, sig, ['lea'])[0].cle, 'lea')
})

test('passer dans une autre maison n’efface pas les visages de la première', () => {
  const listes = { 'cle.a.moi': 'nw_x', 'bustes.a': '{"mamie":"b4"}', 'poses.a': '{"calin-mamie":"p1"}', 'bustes.b': '{"leo":"b4"}', 'poses.b': 'pas du json', 'fuseau.a': 'Europe/Paris|x' }
  assert.deepEqual(imagesDesAutres(listes, 'b'), ['mamie', 'pied-mamie', 'coucou-mamie', 'main-mamie', 'calin-mamie'])
  assert.deepEqual(imagesDesAutres(listes, 'a'), ['leo', 'pied-leo', 'coucou-leo', 'main-leo'])
  assert.deepEqual(imagesDesAutres({}, 'a'), [])
})

test('le widget et l’appli disent la même chose de chaque geste, et rendent le même', () => {
  const ts = lire('src/components/scenesGestes.tsx'), swift = lire('ios/App/NidooWidgets/Gestes.swift')
  const bloc = (nom) => swift.slice(swift.indexOf(`static func ${nom}(`)).split('\n    }\n')[0]
  const cas = (nom, k) => (bloc(nom).match(new RegExp(`case "${k}": return "([^"]+)"`)) ?? bloc(nom).match(/default: return "([^"]+)"/))[1]
  const lignes = [...ts.slice(ts.indexOf('export const GESTE_DIT'), ts.indexOf('const gardees')).matchAll(/^ {2}(\w+): \{ fait: '([^']+)', rendre: '([^']+)', rendu: '([^']+)', retour: '(\w+)' \}/gm)]
  assert.equal(lignes.length, 5)
  for (const [, k, fait, rendre, , retour] of lignes) {
    assert.equal(cas('fait', k), fait)
    assert.equal(cas('rendre', k), rendre)
    assert.equal(retour, k === 'courage' ? 'bisou' : k === 'mot' ? 'coeur' : k)
  }
  assert.match(bloc('retour'), /k == "courage" \? "bisou" : tous\.contains\(k\) \? k : "coeur"/)
})

test('l’île s’ouvre à distance : le serveur envoie exactement ce que Swift attend', () => {
  const sql = lire('supabase/migrations/20261226160000_scenes_attentions.sql'), swift = lire('ios/App/Partage/GesteDirect.swift')
  const attributs = swift.slice(swift.indexOf('/// le geste, celui qui'), swift.indexOf('/// « Rendre le câlin »'))
  const champs = [...attributs.matchAll(/^ {4}var (\w+): String$/gm)].map((m) => m[1]).sort()
  const envoyes = [...sql.match(/'attributs', jsonb_build_object\(([^\n]+)\),/)[1].matchAll(/'(\w+)',/g)].map((m) => m[1]).sort()
  assert.deepEqual(envoyes, champs)
  assert.match(sql, /'type', 'GesteDirect'/)
  assert.match(swift, /struct GesteDirect: ActivityAttributes/)
  // (tout ce que le serveur n'envoie pas est facultatif)
  const etat = swift.slice(swift.indexOf('struct ContentState'), swift.indexOf('/// le geste, celui qui'))
  assert.deepEqual([...etat.matchAll(/var (\w+): \w+$/gm)].map((m) => m[1]), ['k'])
})
