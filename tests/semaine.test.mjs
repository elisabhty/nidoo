import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { laSemaine, resumeSemaine, momentDeLaSemaine, cleSemaine } = await loadTs('src/lib/semaine.ts')
// un dimanche soir
const now = new Date(2026, 10, 29, 19, 0)

test('compte seulement ce qui est arrivé dans les 7 jours', () => {
  const s = laSemaine(
    {
      moments: [
        { id: 'a', member_id: 'lea', created_at: new Date(2026, 10, 28, 10).toISOString(), image_url: 'p1.jpg', image_path: 'p1' },
        { id: 'b', member_id: 'lea', created_at: new Date(2026, 10, 27, 10).toISOString(), body: 'Coucou' },
        { id: 'c', member_id: 'mamie', created_at: new Date(2026, 10, 27, 11).toISOString(), body: 'Bravo', reply_to: 'a' },
        { id: 'd', member_id: 'mamie', created_at: new Date(2026, 10, 10, 11).toISOString(), image_url: 'vieux.jpg', image_path: 'v' },
      ],
      folderItems: [{ author_id: 'mamie', created_at: new Date(2026, 10, 26, 9).toISOString(), kind: 'photo', image_url: 'alb.jpg' }],
      thoughts: [
        { from_member: 'mamie', created_at: new Date(2026, 10, 29, 9).toISOString() },
        { from_member: 'mamie', created_at: new Date(2026, 10, 25, 9).toISOString() },
      ],
      drawings: [],
    },
    now,
  )
  assert.equal(s.photos, 2)
  assert.equal(s.nouvelles, 1)
  assert.equal(s.calins, 2)
  assert.equal(s.total, 5)
  assert.deepEqual(s.actifs, ['mamie', 'lea'])
  assert.deepEqual(s.images, ['p1.jpg', 'alb.jpg'])
  assert.equal(resumeSemaine(s), '2 photos · 2 câlins · 1 nouvelle')
})

test('se montre le dimanche et le lundi matin, une fois par semaine', () => {
  assert.equal(momentDeLaSemaine(now), true)
  assert.equal(momentDeLaSemaine(new Date(2026, 10, 30, 9)), true)
  assert.equal(momentDeLaSemaine(new Date(2026, 10, 30, 14)), false)
  assert.equal(momentDeLaSemaine(new Date(2026, 10, 26, 14)), false)
  // le dimanche et le lundi matin qui suit regardent la même semaine
  assert.equal(cleSemaine(now), '2026-11-23')
  assert.equal(cleSemaine(new Date(2026, 10, 30, 9)), '2026-11-23')
})
