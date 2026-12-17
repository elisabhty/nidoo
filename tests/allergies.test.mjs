import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
// Une allergie de la maison ne passe jamais dans ce que Nidoo propose, ni dans ce qui était déjà posé (Elisa, 17 déc. :
// « pourquoi proposer ce plat si allergie soja »)
const { composer, autrePlat, platsAllergie, remplacants, ideesPourLaMaison, ideesDuGenre, joursDe, lundiDe, recetteDe, seGarde, dateDe } = await loadTs('src/lib/menus.ts', { sansReact: true })
const { PREFS_DEFAUT, ALLERGENES, allergenesDe } = await loadTs('src/lib/cuisine.ts', { sansReact: true })

// la semaine prochaine : aucun jour n'est passé, quel que soit le jour où le test tourne
const lundi = lundiDe(); lundi.setDate(lundi.getDate() + 7)
const jours = joursDe(lundi)
const tous = { soirSemaine: true, soirWeekend: true, midiSemaine: true, midiWeekend: true }
const avec = (...allergies) => ({ ...PREFS_DEFAUT, fait: true, allergies })
const plat = (jour, repas, recette, o = {}) => ({ id: `${jour}${repas}${recette}`, family_id: 'f', jour, repas, recette, titre: null, ordre: 0, portions: null, batch: false, added_by: null, ...o })
const sain = (r, p) => !allergenesDe(r).some((a) => p.allergies.includes(a))
const SOBA = 'EQ05'

test('le wok de soba est bien reconnu au soja', () => assert.ok(allergenesDe(recetteDe(plat(jours[0], 'soir', SOBA))).includes('soja')))

test('composer, changer, les idées : jamais un allergène de la maison', () => {
  for (const p of [...ALLERGENES.map((a) => avec(a.key)), avec('soja', 'arachides', 'oeufs', 'crustaces')]) {
    for (const batch of [false, true]) for (const m of composer(jours, [], { profils: ['equilibre'], creneaux: tous, batch, personnes: 3, prefs: p })) assert.ok(sain(recetteDe(m), p), `${m.recette} / ${p.allergies}`)
    const r = autrePlat(jours, [plat(jours[0], 'soir', SOBA)], plat(jours[0], 'soir', SOBA), ['equilibre'], p)
    assert.ok(!r || sain(r, p))
    for (const x of [...ideesPourLaMaison(jours[2], 'soir', p), ...ideesDuGenre('dessert', jours[2], p)]) assert.ok(sain(x, p), `${x.nom} / ${p.allergies}`)
  }
})

test('les plats déjà posés : ceux à venir, pas cuisinés, avec un allergène', () => {
  const menus = [plat(jours[3], 'soir', SOBA), plat(jours[1], 'soir', 'TH1', { pret: true }), plat(jours[0], 'soir', 'VG02'), plat(jours[2], 'soir', 'Q01')]
  const soja = (j) => platsAllergie(menus, avec('soja'), j).map((m) => m.recette)
  const attendu = menus.filter((m) => !m.pret && allergenesDe(recetteDe(m)).includes('soja')).sort((a, b) => a.jour.localeCompare(b.jour)).map((m) => m.recette)
  assert.ok(attendu.includes(SOBA) && attendu.includes('VG02'))
  assert.deepEqual(soja(jours[0]), attendu)
  assert.deepEqual(soja(jours[1]), attendu.filter((x) => x !== 'VG02'), 'un jour passé ne compte plus')
  assert.deepEqual(platsAllergie(menus, PREFS_DEFAUT, jours[0]), [], 'pas d’allergie : rien à dire')
})

test('les remplacer : des plats qui vont, jamais deux fois le même, et le batch reste un plat qui se garde', () => {
  const p = avec('soja', 'arachides', 'oeufs', 'crustaces')
  const menus = [plat(jours[0], 'soir', SOBA), plat(jours[1], 'soir', 'VG02'), plat(jours[2], 'midi', 'TH1', { batch: true }), plat(jours[4], 'soir', 'TH1', { batch: true })]
  const aChanger = platsAllergie(menus, p, jours[0])
  for (let k = 0; k < 15; k++) {
    const par = remplacants(jours, menus, aChanger, ['equilibre'], p)
    assert.equal(par.size, aChanger.length)
    for (const r of par.values()) assert.ok(sain(r, p), r.nom)
    const batch = aChanger.filter((m) => m.batch).map((m) => par.get(m.id))
    assert.equal(new Set(batch.map((r) => r.id)).size, 1, 'servi deux fois : remplacé par le même')
    assert.ok(seGarde(batch[0]))
    const nouveaux = new Set([...par.values()].map((r) => r.id))
    assert.equal(nouveaux.size, new Set(aChanger.map((m) => m.recette)).size)
    for (const m of menus) assert.ok(!nouveaux.has(m.recette))
  }
  assert.ok(dateDe(jours[0]))
})
