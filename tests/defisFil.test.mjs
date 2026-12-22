import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { sorteDeDefi, texteGrilleMot, lireGrilleMot, dejaPartage, MOT_DEFI } = await loadTs('src/lib/defisFil.ts')

test('chaque défi se reconnaît à son texte', () => {
  assert.equal(sorteDeDefi(null), null)
  assert.equal(sorteDeDefi('Ton petit-déjeuner du jour'), 'photo')
  assert.equal(sorteDeDefi('Quel plat te rappelle le plus la maison ?'), 'question')
  assert.equal(sorteDeDefi(MOT_DEFI), 'mot')
})

test('la grille du mot mystère part en carrés, sans les lettres, et se relit', () => {
  const t = texteGrilleMot(['01020', '22122', '22222'], true)
  assert.equal(t.split('\n')[0], 'Trouvé en 3 essais !')
  assert.equal(t.split('\n')[1], '⬜🟧⬜🟪⬜')
  assert.deepEqual(lireGrilleMot(t), { titre: 'Trouvé en 3 essais !', lignes: ['01020', '22122', '22222'] })
  assert.equal(texteGrilleMot(['22222'], true).split('\n')[0], 'Trouvé en 1 essai !')
  assert.equal(texteGrilleMot(['01020', '22222'], true, true).split('\n')[0], 'Trouvé ensemble en 2 essais !')
  assert.equal(texteGrilleMot(['00000'], false).split('\n')[0], 'Pas trouvé aujourd’hui')
  assert.equal(lireGrilleMot('Un petit mot\nsans grille'), null)
  assert.equal(lireGrilleMot('Trouvé\n🟪🟪🟪'), null, 'une ligne de 5 carrés, pas moins')
})

test('ce qui est déjà partagé aujourd’hui ne se propose plus', () => {
  const jourDe = (iso) => iso.slice(0, 10)
  const ms = [
    { member_id: 'moi', challenge: MOT_DEFI, reply_to: null, created_at: '2026-12-04T08:00:00Z' },
    { member_id: 'moi', challenge: MOT_DEFI, reply_to: 'x', created_at: '2026-12-05T08:00:00Z' },
  ]
  assert.equal(dejaPartage(ms, 'moi', MOT_DEFI, '2026-12-04', jourDe), true)
  assert.equal(dejaPartage(ms, 'moi', MOT_DEFI, '2026-12-05', jourDe), false, 'un commentaire ne compte pas')
  assert.equal(dejaPartage(ms, 'lui', MOT_DEFI, '2026-12-04', jourDe), false)
})
