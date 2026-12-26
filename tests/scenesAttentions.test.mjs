import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { MOT_COURT, nombreDeScenes, prochaineScene, sceneDe, SCENES_PAR_GESTE } = await loadTs('src/lib/scenesRegles.ts')
const { cleDePose, posesAFaire, scenesPressees, scenesVoulues } = await loadTs('src/lib/posesVoulues.ts')
const lire = (f) => readFileSync(f, 'utf8')
const sql = lire('supabase/migrations/20261226160000_scenes_attentions.sql')
const swift = lire('ios/App/Partage/GesteDirect.swift')
const vivantes = lire('src/lib/scenesVivantes.ts')

const T = Date.parse('2026-12-26T10:00:00Z')
const envoyer = (gestes, de, a, kind, message = null) => {
  const scene = prochaineScene(gestes, de, a, kind, message, T)
  gestes.push({ from_member: de, to_member: a, kind, message, scene, created_at: new Date(T + gestes.length * 1000).toISOString() })
  return scene
}

test('les scènes passent chacune à leur tour : jamais deux fois la même de suite', () => {
  for (const [k, n] of Object.entries(SCENES_PAR_GESTE)) {
    const gestes = [], vues = Array.from({ length: n * 3 }, () => envoyer(gestes, 'moi', 'mamie', k, k === 'mot' ? 'Coucou' : null))
    assert.equal(new Set(vues.slice(0, n)).size, n, k)
    for (let i = 1; i < vues.length; i++) assert.notEqual(vues[i], vues[i - 1], k)
  }
})

test('chacun a son tour avec chacun, et chaque geste a le sien', () => {
  const g = []
  const a = envoyer(g, 'moi', 'mamie', 'calin')
  assert.equal(envoyer(g, 'moi', 'papa', 'calin'), a)
  assert.equal(envoyer(g, 'mamie', 'moi', 'calin'), a)
  envoyer(g, 'moi', 'mamie', 'bisou')
  assert.equal(envoyer(g, 'moi', 'mamie', 'calin'), (a + 1) % 3)
})

test('un petit mot long reste sur la lettre, où il se lit en entier', () => {
  assert.equal(nombreDeScenes('mot', 'a'.repeat(MOT_COURT)), 3)
  assert.equal(nombreDeScenes('mot', 'a'.repeat(MOT_COURT + 1)), 1)
  assert.equal(sceneDe({ kind: 'mot', message: 'a'.repeat(60), scene: 2 }), 0)
  const g = []
  envoyer(g, 'moi', 'mamie', 'mot', 'Coucou')
  assert.equal(envoyer(g, 'moi', 'mamie', 'mot', 'a'.repeat(60)), 0)
  // une attention d'avant, sans numéro
  assert.equal(sceneDe({ kind: 'calin', message: null }), 0)
})

test('l’appli, la base et l’iPhone comptent les mêmes scènes', () => {
  for (const [k, n] of Object.entries(SCENES_PAR_GESTE)) {
    const nom = { calin: 'CALINS', bisou: 'BISOUS', coeur: 'COEURS', courage: 'COURAGES', mot: 'MOTS' }[k]
    const bloc = vivantes.slice(vivantes.indexOf(`const ${nom}: Scene[]`)).split('\n]\n')[0]
    assert.equal([...bloc.matchAll(/^ {4}duree: /gm)].length, n, k)
  }
  const cas = sql.match(/select case p_kind when 'bisou' then (\d) when 'mot' then case when char_length\(coalesce\(p_mot, ''\)\) > (\d+) then 1 else (\d) end else (\d) end/)
  assert.deepEqual(cas.slice(1).map(Number), [SCENES_PAR_GESTE.bisou, MOT_COURT, SCENES_PAR_GESTE.mot, SCENES_PAR_GESTE.calin])
  assert.ok(['coeur', 'courage'].every((k) => SCENES_PAR_GESTE[k] === SCENES_PAR_GESTE.calin))
  assert.match(swift, new RegExp(`static let motCourt = ${MOT_COURT}\\b`))
  assert.match(swift, /case "bisou": return 2/)
  assert.match(swift, /case "mot": return \(mot \?\? ""\)\.unicodeScalars\.count > motCourt \? 1 : 3/)
  assert.match(swift, /default: return 3/)
})

const membres = ['moi', 'mamie', 'lea'].map((id) => ({ id, avatar: `a-${id}`, display_name: id }))
test('l’iPhone a l’image de chaque scène, avec chacun ; celles qu’on verra d’abord en premier', () => {
  const v = scenesVoulues(membres, 'moi'), noms = v.map(cleDePose)
  assert.equal(new Set(noms).size, noms.length)
  for (const n of ['calin0-mamie', 'calin2-lea', 'bisou1-mamie', 'bisou1a-mamie', 'coeur0-lea', 'coeur0a-lea', 'coeur1-moi', 'courage1a-lea', 'courage2-moi', 'mot1-mamie', 'mot2-lea', 'tient-moi', 'tient-mamie']) assert.ok(noms.includes(n), n)
  // on n'écrit pas de petit mot depuis le widget
  assert.ok(!noms.some((n) => /^mot.*moi$/.test(n)))
  const b = v.find((p) => cleDePose(p) === 'bisou1a-mamie')
  assert.deepEqual([b.de.id, b.a.id, b.scene], ['moi', 'mamie', { k: 'bisou', n: 1 }])

  const recu = { id: 'x', from_member: 'lea', to_member: 'moi', kind: 'bisou', message: null, scene: 1, created_at: '2026-12-26T09:00:00Z', seen_at: null }
  const pressees = scenesPressees([recu], membres, 'moi')
  assert.equal(pressees[0], 'bisou1-lea')
  // puis la suivante de Léa
  assert.ok(pressees.indexOf('bisou0-lea') > 0 && pressees.indexOf('bisou0-lea') < pressees.findIndex((n) => n.endsWith('-mamie')))
  for (const n of pressees) assert.ok(noms.includes(n), n)
  assert.equal(cleDePose(posesAFaire(v, {}, () => 's', ['lea'], pressees)[0]), 'bisou1-lea')
})
