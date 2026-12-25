import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
import { FICHIER, fabriquer } from '../ci/nuits/fabriquer.mjs'

const lire = (f) => readFileSync(f, 'utf8')
const SQL = 'supabase/migrations/20261226010000_widgets_nuits.sql'

test('les cas donnés au widget sont ceux des règles de l’appli (sinon : node ci/nuits/fabriquer.mjs)', async () => {
  const texte = await fabriquer()
  assert.equal(lire(FICHIER), texte)
  assert.ok(JSON.parse(texte).length > 60)
})

test('le lien du widget et de l’île ouvre les nuits de ce bébé', async () => {
  const { nuitsDuChemin, demandeDuChemin, photoDuChemin } = await loadTs('src/lib/demandes.ts', { sansReact: true })
  assert.deepEqual(nuitsDuChemin('nuits/b1'), { bebe: 'b1' })
  assert.deepEqual(nuitsDuChemin('nuits'), { bebe: null })
  for (const c of ['maison', 'agenda/1', 'nuitsdorees']) assert.equal(nuitsDuChemin(c), null)
  assert.equal(demandeDuChemin('nuits/b1'), null)
  assert.equal(photoDuChemin('nuits/b1'), null)
})

test('le widget et la page parlent de la même chose : fonctions, refus, méthode du pont', () => {
  const direct = lire('ios/App/Partage/NuitsDirect.swift'), sql = lire(SQL)
  for (const f of ['widget_nuits', 'widget_nuit_noter', 'widget_nuit_retirer']) {
    assert.ok(direct.includes(`"${f}"`), f)
    assert.ok(new RegExp(`create function public\\.${f}\\(`).test(sql), f)
    assert.ok(new RegExp(`grant execute on function[^;]*public\\.${f}\\(`).test(sql), f)
  }
  for (const r of ['NUIT_REFUSEE', 'REVEIL_INVALIDE', 'HEURE_REFUSEE']) assert.ok(direct.includes(`"${r}"`) && sql.includes(`'${r}'`), r)
  assert.ok(lire('ios/App/App/NidooPlugin.swift').includes('CAPPluginMethod(name: "nuits"'))
  assert.ok(lire('src/lib/nuitsDirect.ts').includes("pontSait('nuits')"))
})

test('les nuits restent aux deux parents : le serveur ne rend que celles que la clé partage', () => {
  const sql = lire(SQL)
  assert.ok(/where n\.family_id = p_family and p_me = any\(n\.parents\)/.test(sql))
  assert.ok(/k\.member_id = any\(n\.parents\)/.test(sql))
  assert.ok(/r\.member_id = k\.member_id/.test(sql), 'on ne retire que les siens')
})

test('chaque fichier des nuits est dans les bonnes cibles du projet Xcode', () => {
  const p = lire('ios/App/App.xcodeproj/project.pbxproj')
  const cibles = (f) => p.split('\n').filter((l) => l.includes(`/* ${f} in Sources */ = {`)).length
  assert.equal(cibles('NuitsRegles.swift'), 2)
  assert.equal(cibles('NuitsDirect.swift'), 2)
  assert.equal(cibles('VuesNuits.swift'), 1)
  // rien n'est parti avec (Siri, la photothèque, la télé, les sons des nuits)
  for (const f of ['NidooPhotos.swift', 'NidooTele.swift', 'NidooNuit.swift', 'SiriListe.swift']) assert.ok(p.includes(f), f)
  assert.ok(p.includes('NidooSiri'))
})
