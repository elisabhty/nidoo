import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('Modifier déplie tous les rayons sans écraser les préférences de lecture', () => {
  const code = readFileSync(new URL('../src/screens/Organize.tsx', import.meta.url), 'utf8')
  assert.match(code, /const \[repliesEdition, setRepliesEdition\] = useState<string\[\]>\(\[\]\)/)
  assert.match(code, /if \(!editing\) setRepliesEdition\(\[\]\)\s+setEditing\(!editing\)/)
  assert.match(code, /const ferme = \(editing \? repliesEdition : replies\)\.includes\(r.key\)/)
  assert.match(code, /if \(editing\) \{\s+setRepliesEdition\([^\n]*\)\s+return\s+\}\s+setReplies\(/)
  assert.match(code, /localStorage\.setItem\(CLE_REPLIES, JSON.stringify\(n\)\)/)
  assert.match(code, /<Volet ouvert=\{!ferme\} guider="cadre">/)
})
