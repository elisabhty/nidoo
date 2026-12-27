import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { photosDuJour, origine, noms, verbe } = await loadTs('src/lib/photosDuJour.ts')
const { POUR_TOUS, sortePourTous, sorteDeDefi, MOT_DEFI } = await loadTs('src/lib/defisFil.ts')
const { PHOTO_CHALLENGES, QUESTIONS } = await loadTs('src/lib/data.ts')

const T = Date.parse('2026-12-25T15:00:00Z')
const m = (id, h, x = {}) => ({ id, member_id: 'papa', created_at: new Date(T - h * 3600e3).toISOString(), challenge: null, image_url: 'u', ...x })

test('la carte montre le défi, le widget et ce qu’on envoie à tous, vingt-quatre heures, la dernière d’abord', () => {
  const l = [
    m('defi', 3, { challenge: PHOTO_CHALLENGES[0] }),
    m('horsFil', 2, { challenge: PHOTO_CHALLENGES[0], hors_fil: true }),
    m('dessin', 1, { challenge: POUR_TOUS.dessin, hors_fil: true }),
    m('fil', 5, { widget: true }),
    m('hier', 23.9, { widget: true }),
    m('avant', 24.1, { widget: true }),
    m('filSeul', 1),
    m('maison', 1, { hors_fil: true }),
    m('question', 1, { challenge: QUESTIONS[0].text, widget: true }),
    m('reponse', 1, { widget: true, reply_to: 'fil' }),
    m('retiree', 1, { widget: true, deleted_at: 'x' }),
    m('texte', 1, { challenge: MOT_DEFI, image_url: null }),
  ]
  assert.deepEqual(photosDuJour(l, T).map((x) => x.id), ['dessin', 'horsFil', 'defi', 'fil', 'hier'])
})

test('« pour toute la famille » n’est pas un défi, et le widget de l’iPhone connaît les mêmes mots', () => {
  const swift = readFileSync('ios/App/NidooWidgets/Modeles.swift', 'utf8')
  for (const [k, mot] of Object.entries(POUR_TOUS)) {
    assert.equal(sorteDeDefi(mot), null)
    assert.equal(sortePourTous(mot), k)
    assert.ok(swift.includes(`case "${mot}": return "${k}"`), mot)
  }
  assert.equal(sortePourTous(PHOTO_CHALLENGES[0]), null)
  assert.equal(origine({ challenge: POUR_TOUS.dessin }), 'Dessin')
  assert.equal(origine({ challenge: PHOTO_CHALLENGES[0] }), 'Défi')
  assert.equal(origine({ challenge: null }), '')
})

test('qui a aimé : « Toi et Mamie aimez », « Mamie, Papa et 1 autre aiment », « Papa a réagi »', () => {
  const r = (member_id, emoji = 'coeur') => ({ member_id, emoji })
  const dit = (l, n) => `${noms(n)} ${verbe(l, 'moi')}`
  assert.equal(dit([r('moi')], ['Toi']), 'Toi aimes')
  assert.equal(dit([r('papa', '❤️')], ['Papa']), 'Papa aime')
  assert.equal(dit([r('papa', 'rire')], ['Papa']), 'Papa a réagi')
  assert.equal(dit([r('moi'), r('mamie')], ['Toi', 'Mamie']), 'Toi et Mamie aimez')
  assert.equal(dit([r('mamie'), r('papa'), r('lea')], ['Mamie', 'Papa', 'Léa']), 'Mamie, Papa et 1 autre aiment')
  assert.equal(dit([r('mamie'), r('papa', 'rire')], ['Mamie', 'Papa']), 'Mamie et Papa ont réagi')
})

test('à une seule personne, on ne demande jamais le fil', () => {
  const planche = readFileSync('src/components/planche.tsx', 'utf8')
  assert.match(planche, /if \(!to && !sur\) return setDemande\(true\)/)
  // (à une personne : l'envoi s'arrête là, rien n'est publié)
  assert.match(planche, /if \(to \|\| !\(dansFil \|\| state\.defiHorsFil\)\) return/)
})
