import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { recus, duNouveau, marquesDe } = await loadTs('src/lib/absence.ts')

const h = (n) => `2026-12-25T${String(n).padStart(2, '0')}:00:00Z`
const vide = { me: { id: 'moi' }, thoughts: [], moments: [], folders: [], folderItems: [], items: [], games: [], parties: [] }
const depuis = (n) => ({ a: Date.parse(h(n)), b: Date.parse(h(n)) })
const geste = (id, de, quand, kind = 'calin', plus = {}) => ({ id, from_member: de, to_member: 'moi', kind, message: null, created_at: h(quand), seen_at: null, ...plus })
const post = (id, de, quand, plus = {}) => ({ id, member_id: de, body: null, challenge: null, image_path: null, created_at: h(quand), ...plus })
const court = (l) => l.map((x) => [x.de.join('+'), x.dit, x.detail])

test('une ligne par proche pour les attentions, la plus récente d’abord, et ce qu’il y a dedans', () => {
  const s = { ...vide, thoughts: [geste('1', 'mamie', 9), geste('2', 'mamie', 10, 'mot'), geste('3', 'mamie', 11), geste('4', 'papa', 12, 'courage'), geste('5', 'lea', 12, 'bisou', { seen_at: h(13) })] }
  assert.deepEqual(court(recus(s, [], depuis(8))), [
    ['papa', 't’encourage', undefined],
    ['mamie', 'pense à toi', '2 câlins et un petit mot'],
  ])
})

test('une photo pour moi, un dessin pour toute la famille', () => {
  const dessins = [{ id: 'd1', from_member: 'papa', to_member: 'moi', photo_path: 'x.jpg', created_at: h(10) }, { id: 'd2', from_member: 'lea', to_member: null, created_at: h(9) }]
  const l = recus(vide, dessins, depuis(8))
  assert.deepEqual(court(l), [['papa', 't’a envoyé une photo', undefined], ['lea', 'a envoyé un dessin à la famille', undefined]])
  assert.deepEqual(l[0].ou, { k: 'attentions', dessin: 'd1' })
})

test('les défis, les photos et les réponses à ce que j’ai publié ; jamais ce que j’ai fait moi-même, ni ce que j’ai déjà vu', () => {
  const s = {
    ...vide,
    moments: [
      post('vieux', 'papa', 7, { image_path: 'v.jpg', image_url: 'v.jpg' }),
      post('mien', 'moi', 9, { image_path: 'm.jpg', image_url: 'm.jpg' }),
      post('defi', 'papa', 10, { challenge: 'Une photo en levant les yeux', image_path: 'd.jpg', image_url: 'd.jpg', hors_fil: true }),
      post('deux', 'lea', 11, { image_path: 'a.jpg', image_url: 'a.jpg', photos: ['b.jpg'], photo_urls: ['b.jpg'] }),
      post('jete', 'lea', 11, { body: 'oups', deleted_at: h(12) }),
      post('r1', 'papa', 12, { reply_to: 'mien', body: 'Trop\nbeau' }),
      post('r2', 'papa', 12, { reply_to: 'vieux', body: 'pas pour moi' }),
    ],
  }
  const l = recus(s, [], depuis(8))
  assert.deepEqual(court(l), [
    ['papa', 'a commenté ta photo', '« Trop beau »'],
    ['lea', 'a partagé 2 photos', undefined],
    ['papa', 'a relevé le défi du jour', 'Une photo en levant les yeux'],
  ])
  assert.deepEqual(l.map((x) => x.ou.k), ['publication', 'publication', 'defi'])
})

test('plusieurs publications du même proche tiennent en une ligne, et plusieurs réponses aussi', () => {
  const s = { ...vide, moments: [post('mien', 'moi', 9), post('a', 'papa', 10), post('b', 'papa', 11), post('r1', 'papa', 11, { reply_to: 'mien' }), post('r2', 'mamie', 12, { reply_to: 'mien' })] }
  assert.deepEqual(court(recus(s, [], depuis(8))), [
    ['mamie+papa', 'ont commenté ta publication', '2 commentaires'],
    ['papa', 'a partagé 2 publications', undefined],
  ])
})

test('les tâches qu’on me confie, les parties où c’est à moi, les photos ajoutées à un album', () => {
  const tache = (id, plus) => ({ id, kind: 'tache', title: id, done: false, created_by: 'papa', assigned_to: 'moi', created_at: h(10), ...plus })
  const partie = (id, plus) => ({ id, kind: 'morpion', p1: 'lea', p2: 'moi', turn: 'moi', status: 'en_cours', created_at: h(9), updated_at: h(9), ...plus })
  const s = {
    ...vide,
    items: [tache('Pain'), tache('Vaisselle', { assigned_to: 'lea', aussi_a: ['moi'] }), tache('À Léa', { assigned_to: 'lea' }), tache('La mienne', { created_by: 'moi' }), tache('Faite', { done: true })],
    games: [partie('neuve'), partie('suite', { p1: 'moi', p2: 'lea', created_at: h(2) }), partie('pas-a-moi', { turn: 'lea' }), partie('finie', { status: 'fini' })],
    folders: [{ id: 'f', name: 'Vacances' }],
    folderItems: [1, 2].map((n) => ({ id: `i${n}`, folder_id: 'f', author_id: 'mamie', kind: 'photo', image_url: `${n}.jpg`, created_at: h(10) })),
  }
  const l = recus(s, [], depuis(8))
  assert.deepEqual(court(l), [
    ['papa', 't’a confié 2 tâches', 'Pain, Vaisselle'],
    ['lea', 'te lance un défi', 'Morpion'],
    ['lea', 'a joué, à toi !', 'Morpion'],
    ['mamie', 'a ajouté 2 photos', 'Album « Vacances »'],
  ])
  assert.equal(l[3].plus, 1)
})

test('rien de nouveau : rien ne s’ouvre ; une attention remise à plus tard ne rouvre pas le récap toute seule', () => {
  const s = { ...vide, thoughts: [geste('1', 'mamie', 9)], moments: [post('a', 'papa', 10)] }
  const vu = marquesDe(s, [])
  assert.deepEqual(vu, { a: Date.parse(h(9)), b: Date.parse(h(10)) })
  assert.equal(duNouveau(recus(s, [], vu), vu), false)
  // une autre nouvelle : le récap s'ouvre, et l'attention y est encore
  const apres = { ...s, moments: [...s.moments, post('b', 'lea', 11)] }
  assert.equal(duNouveau(recus(apres, [], vu), vu), true)
  assert.deepEqual(recus(apres, [], vu).map((l) => l.de[0]), ['mamie', 'lea'])
  // une nouvelle attention l'ouvre aussi, même si tout le reste est vu
  assert.equal(duNouveau(recus({ ...s, thoughts: [...s.thoughts, geste('2', 'papa', 12)] }, [], vu), vu), true)
})
