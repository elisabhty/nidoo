import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

test('chaque demande d’autorisation a son texte dans toutes les langues, le français compris (Apple, 27 déc.)', () => {
  const { strings } = JSON.parse(readFileSync('ios/App/App/InfoPlist.xcstrings', 'utf8')), plist = readFileSync('ios/App/App/Info.plist', 'utf8')
  const demandes = [...plist.matchAll(/<key>(NS\w+UsageDescription)<\/key>/g)].map((m) => m[1])
  assert.ok(demandes.length > 8)
  for (const k of demandes) for (const l of ['fr', 'en', 'es', 'pt', 'pt-BR', 'it', 'de']) {
    const v = strings[k]?.localizations?.[l]?.stringUnit?.value
    assert.ok(v && v !== k && v.length > 30, `${k} en ${l}`)
  }
})
