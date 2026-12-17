import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
// Une allergie de la maison ne passe jamais dans ce que Nidoo propose, ni dans ce qui était déjà posé (Elisa, 17 déc. :
// « pourquoi proposer ce plat si allergie soja »)
const { composer, autrePlat, platsAllergie, ideesPourLaMaison, ideesDuGenre, joursDe, lundiDe, recetteDe } = await loadTs('src/lib/menus.ts', { sansReact: true })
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
  const matin = (j) => new Date(`${j}T09:00`)
  const soja = (j) => platsAllergie(menus, avec('soja'), matin(j)).map((m) => m.recette)
  const attendu = menus.filter((m) => !m.pret && allergenesDe(recetteDe(m)).includes('soja')).sort((a, b) => a.jour.localeCompare(b.jour)).map((m) => m.recette)
  assert.ok(attendu.includes(SOBA) && attendu.includes('VG02'))
  assert.deepEqual(soja(jours[0]), attendu)
  assert.deepEqual(soja(jours[1]), attendu.filter((x) => x !== 'VG02'), 'un jour passé ne compte plus')
  const midi = [plat(jours[0], 'midi', SOBA)]
  assert.equal(platsAllergie(midi, avec('soja'), matin(jours[0])).length, 1)
  assert.equal(platsAllergie(midi, avec('soja'), new Date(`${jours[0]}T20:55`)).length, 0, 'le déjeuner du jour est passé, le soir')
  assert.deepEqual(platsAllergie(menus, PREFS_DEFAUT, matin(jours[0])), [], 'pas d’allergie : rien à dire')
})

test('la liste des recettes et l’idée de repas des courses suivent la maison', async () => {
  const { vaALaMaison } = await loadTs('src/lib/cuisine.ts', { sansReact: true })
  const { recettesDuMoment, recettesAvec, LES_RECETTES } = await loadTs('src/lib/recettes.ts')
  for (const p of [...ALLERGENES.map((a) => avec(a.key)), avec('soja', 'arachides', 'oeufs', 'crustaces')]) {
    const va = (r) => vaALaMaison(r, p)
    for (let mois = 0; mois < 12; mois++) {
      const l = recettesDuMoment(new Date(2026, mois, 17), 6, va)
      assert.equal(l.length, 6, `${mois} / ${p.allergies} : la page reste remplie`)
      assert.equal(new Set(l.map((r) => r.id)).size, 6)
      for (const r of l) assert.ok(sain(r, p), `${r.nom} / ${p.allergies}`)
    }
    for (const { recette } of recettesAvec(['Tomates', 'Oignons', 'Pâtes', 'Œufs', 'Sauce soja', 'Crevettes', 'Riz'], 20, va)) assert.ok(sain(recette, p))
  }
  const oeufs = avec('oeufs')
  assert.equal(vaALaMaison(LES_RECETTES.find((r) => r.id === 'Q23'), oeufs), false, 'les pains burger')
  // pour bébé : une allergie compte, pas le régime de la maison
  const bebe = LES_RECETTES.filter((r) => r.cat === 'bebe')
  for (const r of bebe) assert.equal(vaALaMaison(r, oeufs), sain(r, oeufs))
  const vegan = { ...PREFS_DEFAUT, fait: true, regimes: ['vegan'] }
  assert.ok(bebe.every((r) => vaALaMaison(r, vegan)))
})
