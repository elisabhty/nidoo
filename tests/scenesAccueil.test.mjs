import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { sceneAccueil, anniversaireAccueil } = await loadTs('src/lib/scenesAccueil.ts')

// un dimanche midi (6 déc. 2026)
const maintenant = new Date(2026, 11, 6, 12)
const il = (j) => new Date(maintenant.getTime() - j * 86400e3).toISOString()
const membre = (id, nom, joint, tel = true) => ({ id, family_id: 'f', user_id: tel ? `u-${id}` : null, display_name: nom, avatar: '', color: '', mood: null, mood_note: null, mood_at: null, joined_at: joint, role: 'membre' })
const anniv = (id, titre, mmjj, members) => ({ id, family_id: 'f', title: titre, kind: 'anniversaire', starts_at: `2001-${mmjj}T00:00:00`, yearly: true, members })
const aucun = () => false

test('les grands moments de l’accueil : mon anniversaire, celui d’un proche, une arrivée (Elisa, 6 déc.)', () => {
  const moi = membre('moi', 'Elisa Martin', il(200))
  const lea = membre('lea', 'Léa', il(300))
  const base = { me: moi, members: [moi, lea], events: [], monMmjj: null, vues: aucun, maintenant }
  // rien à fêter
  assert.equal(sceneAccueil(base), null)
  // mon anniversaire (retenu sur le téléphone)
  assert.equal(sceneAccueil({ ...base, monMmjj: '12-06' }).k, 'anniv-moi')
  // celui de Léa, dans l'agenda : son nom, et elle pour la carte
  const s = sceneAccueil({ ...base, events: [anniv('e1', 'Anniversaire de Léa', '12-06', ['lea'])] })
  assert.equal(s.k, 'anniv')
  assert.equal(s.nom, 'Léa')
  assert.equal(s.m.id, 'lea')
  // pas aujourd'hui : rien
  assert.equal(sceneAccueil({ ...base, events: [anniv('e1', 'Anniversaire de Léa', '12-07', ['lea'])] }), null)
  // déjà montré : rien
  assert.equal(sceneAccueil({ ...base, monMmjj: '12-06', vues: (c) => c === 'anniv:2026-12-06:moi' }), null)
})

test('une arrivée : la mienne dans une maison qui existait, celle d’un proche après moi, pas un enfant sans téléphone', () => {
  const lea = membre('lea', 'Léa', il(300))
  // j'arrive (hier) chez Léa
  const moi = membre('moi', 'Elisa', il(1))
  assert.equal(sceneAccueil({ me: moi, members: [moi, lea], events: [], monMmjj: null, vues: aucun, maintenant }).k, 'bienvenue')
  // j'ai créé la maison hier, seule : pas de bienvenue
  assert.equal(sceneAccueil({ me: moi, members: [moi], events: [], monMmjj: null, vues: aucun, maintenant }), null)
  // Tom arrive après moi : je l'accueille
  const ancien = membre('moi', 'Elisa', il(100))
  const tom = membre('tom', 'Tom', il(0.5))
  const s = sceneAccueil({ me: ancien, members: [ancien, lea, tom], events: [], monMmjj: null, vues: aucun, maintenant })
  assert.equal(s.k, 'arrivee')
  assert.equal(s.m.id, 'tom')
  // déjà accueilli au moment où je l'ai accepté
  assert.equal(sceneAccueil({ me: ancien, members: [ancien, lea, tom], events: [], monMmjj: null, vues: (c) => c === 'accueilli:Tom', maintenant }), null)
  // arrivé il y a 5 jours : trop tard pour la fête
  assert.equal(sceneAccueil({ me: ancien, members: [ancien, membre('tom', 'Tom', il(5))], events: [], monMmjj: null, vues: aucun, maintenant }), null)
  // un bébé ajouté par un proche (sans téléphone) : pas de câlin de bienvenue
  assert.equal(sceneAccueil({ me: ancien, members: [ancien, membre('bb', 'Bébé', il(0.5), false)], events: [], monMmjj: null, vues: aucun, maintenant }), null)
})

test('le message du jour fonctionne sans agenda et conserve la carte d’un proche', () => {
  const moi = membre('moi', 'Julie', il(200)), lea = membre('lea', 'Léa', il(300))
  const membres = [moi, lea]
  const agenda = []
  assert.equal(anniversaireAccueil(moi, membres, agenda, '12-06', maintenant).k, 'anniv-moi')
  assert.deepEqual(agenda, [])
  assert.equal(anniversaireAccueil(moi, membres, agenda, '12-07', maintenant), null)
  agenda.push(anniv('e1', 'Anniversaire de Léa', '12-06', ['lea']))
  assert.equal(anniversaireAccueil(moi, membres, agenda, null, maintenant).m.id, 'lea')
  assert.equal(anniversaireAccueil(moi, membres, agenda, null, new Date(2026, 11, 7)), null)
})
