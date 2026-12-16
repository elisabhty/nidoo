import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readdirSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const { sessionBatch } = await loadTs('src/lib/menus.ts', { sansReact: true })
const m = (id, jour, recette = 'Q09', x = {}) => ({ id, family_id: 'f', jour, repas: 'soir', recette, titre: null, ordre: 0, portions: 2, batch: true, pret: false, conservation: null, added_by: null, ...x })

test('batch : au-delà de 3 jours au frais, au congélateur, sauf si on en a décidé autrement', () => {
  const s = sessionBatch([m('a', '2026-12-17'), m('b', '2026-12-19'), m('c', '2026-12-20'), m('d', '2026-12-17', 'Q01', { conservation: 'congelateur' }), m('e', '2026-12-20', 'Q02', { conservation: 'frigo' })], 2, '2026-12-16')
  assert.equal(s.limite, '2026-12-19')
  assert.deepEqual(s.congeler.map((x) => x.id).sort(), ['c', 'd'])
})

test('chaque chose qu’on change sur un repas a son droit dans la base (Elisa, 16 déc. : frigo et congélo revenaient en arrière)', () => {
  // les colonnes que l'appli modifie (types.ts, changerMenu)
  const champs = /changerMenu\([^)]*Pick<Menu, ([^>]*)>/.exec(readFileSync('src/lib/types.ts', 'utf8'))[1].match(/'(\w+)'/g).map((x) => x.slice(1, -1))
  assert.ok(champs.includes('conservation') && champs.includes('portions'))
  const sql = readdirSync('supabase/migrations').sort().map((f) => readFileSync(`supabase/migrations/${f}`, 'utf8').replace(/--.*$/gm, '')).join('\n')
  const permis = new Set([...sql.matchAll(/grant update\s*\(([^)]*)\)\s*on public\.menus to authenticated/gi)].flatMap((x) => x[1].split(',').map((c) => c.trim())))
  assert.deepEqual(champs.filter((c) => !permis.has(c)), [])
})
