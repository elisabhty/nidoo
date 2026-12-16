// Dans tous les champs, on doit pouvoir dire « j'ai fini » (Elisa, 16 déc.) : la touche du bas du clavier le dit, ou un
// « OK » juste au-dessus. Un champ sans l'un ni l'autre ferait rater ce test.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { loadTs } from './loadTs.mjs'

const { veutOk, gesteEntree } = await loadTs('src/lib/validerChamp.ts')
const champ = (o = {}) => ({ tagName: 'INPUT', type: 'text', inputMode: '', enterKeyHint: '', readOnly: false, dataset: {}, form: null, ...o })

test('un « OK » au-dessus du clavier, seulement quand le clavier n’a pas de touche pour finir', () => {
  assert.equal(veutOk(champ({ tagName: 'TEXTAREA' })), true)
  assert.equal(veutOk(champ({ tagName: 'TEXTAREA', enterKeyHint: 'done' })), false)
  assert.equal(veutOk(champ({ tagName: 'TEXTAREA', readOnly: true })), false)
  assert.equal(veutOk(champ({ tagName: 'TEXTAREA', dataset: { sansOk: '' } })), false)
  assert.equal(veutOk(champ({ inputMode: 'decimal' })), true)
  assert.equal(veutOk(champ({ inputMode: 'numeric' })), true)
  assert.equal(veutOk(champ({ type: 'tel', enterKeyHint: 'done' })), true)
  assert.equal(veutOk(champ({ enterKeyHint: 'done' })), false)
  assert.equal(veutOk(champ({ type: 'email', inputMode: 'email', enterKeyHint: 'done' })), false)
})

test('la touche du clavier fait ce qu’elle dit, sans envoyer une fiche à moitié remplie', () => {
  assert.equal(gesteEntree(champ({ enterKeyHint: 'done' })), 'ranger')
  assert.equal(gesteEntree(champ({ enterKeyHint: 'next' })), 'suite')
  for (const h of ['go', 'send', 'search', '']) assert.equal(gesteEntree(champ({ enterKeyHint: h })), null)
  // un formulaire à une seule case : elle l'envoie, comme avant ; à plusieurs (data-ok) : elle finit le champ
  assert.equal(gesteEntree(champ({ enterKeyHint: 'done', form: { dataset: {} } })), null)
  assert.equal(gesteEntree(champ({ enterKeyHint: 'done', form: { dataset: { ok: 'true' } } })), 'ranger')
  // un texte sur plusieurs lignes n'envoie jamais rien : la touche finit, ou va à la ligne
  assert.equal(gesteEntree(champ({ tagName: 'TEXTAREA', enterKeyHint: 'done', form: { dataset: {} } })), 'ranger')
  assert.equal(gesteEntree(champ({ tagName: 'TEXTAREA' })), null)
})

const fichiers = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? fichiers(p) : /\.tsx$/.test(n) ? [p] : [] })
/** La balise ouvrante entière, accolades JSX comprises. */
function balise(s, debut) {
  let prof = 0
  for (let i = debut; i < s.length; i++) {
    if (s[i] === '{') prof++
    else if (s[i] === '}') prof--
    else if (s[i] === '>' && prof === 0) return s.slice(debut, i + 1)
  }
  return s.slice(debut)
}

test('aucun champ d’une ligne sans sa touche pour finir', () => {
  const fautes = []
  let vus = 0
  for (const f of fichiers('src')) {
    const s = readFileSync(f, 'utf8')
    for (const m of s.matchAll(/^(?!\s*(?:\/\/|\*|\/\*)).*?<input\b/gm)) {
      const b = balise(s, m.index + m[0].length - 6)
      if (/type=["'](?:checkbox|radio|range|file|hidden|color|date|time)["']/.test(b)) continue
      vus++
      // (un clavier de chiffres n'a pas cette touche : il a l'« OK »)
      if (!/enterKeyHint=/.test(b) && !/inputMode="(?:numeric|decimal|tel)"/.test(b)) fautes.push(`${f}:${s.slice(0, m.index).split('\n').length}`)
    }
  }
  assert.deepEqual(fautes, [])
  assert.ok(vus > 60, `${vus} champs vus`)
})
