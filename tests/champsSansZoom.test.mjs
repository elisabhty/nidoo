// Un champ écrit en moins de 16 px fait zoomer l'iPhone quand on le touche : l'écran saute, puis reste agrandi.
// index.css donne 17 px à tous les champs, mais une classe de taille posée sur le champ (text-sous, text-note…)
// passe devant. Ici, aucun champ de l'appli n'en porte une trop petite (Elisa, 11 déc. : « vérifier les sauts
// clavier »).
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const PETITES = /(?:^|[\s"'`!:])(text-(?:sous|note|legende|mini|xs|sm|base|\[(?:1[0-5]|[0-9])(?:\.\d+)?px\]))(?=[\s"'`]|$)/g

function fichiers(dossier) {
  return readdirSync(dossier).flatMap((n) => {
    const p = join(dossier, n)
    return statSync(p).isDirectory() ? fichiers(p) : /\.tsx$/.test(n) ? [p] : []
  })
}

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

test('aucun champ de saisie en moins de 16 px (pas de zoom ni de saut au toucher)', () => {
  const fautes = []
  for (const f of fichiers('src')) {
    const s = readFileSync(f, 'utf8')
    for (const m of s.matchAll(/<(input|textarea|select)\b/g)) {
      const b = balise(s, m.index)
      if (/type=["'](?:checkbox|radio|range|file|hidden|color)["']/.test(b)) continue
      const petites = [...b.matchAll(PETITES)].map((x) => x[1])
      if (petites.length) fautes.push(`${f}:${s.slice(0, m.index).split('\n').length} <${m[1]}> ${petites.join(', ')}`)
    }
  }
  assert.deepEqual(fautes, [])
})
