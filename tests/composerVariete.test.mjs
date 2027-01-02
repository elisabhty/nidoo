import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const M = await loadTs('src/lib/menus.ts', { sansReact: true })
const C = await loadTs('src/lib/cuisine.ts', { sansReact: true })
const R = await loadTs('src/lib/reperesRecettes.ts', { sansReact: true })
const lundi = M.lundiDe(); lundi.setDate(lundi.getDate() + 7)
const jours = M.joursDe(lundi)
const tous = { midiSemaine: true, soirSemaine: true, midiWeekend: true, soirWeekend: true }
const soirs = { ...tous, midiSemaine: false, midiWeekend: false }
const base = { ...C.PREFS_DEFAUT, fait: true }
const hasard = (seed = 123) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
const norm = n => n.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const demande = (prefs = base, batch = false, creneaux = tous) => ({ profils: prefs.styles, creneaux, batch, personnes: 4, prefs })
const m = (jour, repas, titre, recette = null) => ({ id: 'm', family_id: 'f', jour, repas, recette, titre, ordre: 0, portions: null, batch: false, added_by: null })

const profils = [base,
  ...C.REGIMES_MAISON.map(({ key }) => ({ ...base, regimes: [key] })),
  ...C.ALLERGENES.map(({ key }) => ({ ...base, allergies: [key] })),
  { ...base, allergies: ['libre:Tomate'] }, { ...base, allergies: ['lait', 'gluten', 'oeufs'] },
  { ...base, eviter: ['porc', 'champignons', 'libre:Tomate'] }, { ...base, appareils: [] },
  { ...base, enfants: 2, styles: ['enfants'] }, { ...base, petits: 1 },
  { ...base, styles: ['budget', 'rapide'], regimes: ['vegan'] },
]

test('menus variés et compatibles avec les filtres alimentaires et appareils renseignés', () => {
  for (const p of profils) for (const seed of [123, 456]) {
    const l = M.composer(jours, [], demande(p), hasard(seed))
    const noms = l.map(m => norm(M.recetteDe(m).nom))
    assert.equal(new Set(l.map(m => m.recette)).size, l.length)
    assert.equal(new Set(noms).size, l.length)
    for (const m of l) {
      const r = M.recetteDe(m), c = C.conflitsDe(r,p)
      assert.deepEqual([c.allergies.length,c.eviter.length,c.regimes.length,c.appareils.length], [0,0,0,0], r.nom)
      assert.ok(M.convientAuxProfils(r,p.styles),r.nom)
    }
  }
})

test('Rapide en semaine ne force jamais un plat de plus de 30 min malgré des filtres restrictifs', () => {
  const p = { ...base, styles: ['rapide','budget'], regimes: ['vegan'] }
  const l = M.composer(jours, [], demande(p), hasard())
  assert.ok(l.length > 0 && l.length < 14, 'des créneaux restent à prévoir')
  for (const m of l.filter(x => jours.indexOf(x.jour) < 5)) assert.ok(R.minutesDe(M.recetteDe(m)) <= 30, M.recetteDe(m).nom)
})

test('un plat déjà écrit à la main ne revient pas sous un identifiant du catalogue', () => {
  const d = demande(base, false, soirs), seed = 12
  const l = M.composer(jours, [], d, hasard(seed)), recette = M.recetteDe(l[0])
  const deja = m(jours[0], 'midi', recette.nom.toUpperCase())
  const resultat = M.composer(jours, [deja], d, hasard(seed))
  assert.ok(!resultat.some(x => norm(M.recetteDe(x).nom) === norm(recette.nom)))
  assert.ok(!resultat.some(x => x.jour === deja.jour && x.repas === deja.repas))
})

test('batch : jamais plus de deux portions du même plat, jamais deux repas consécutifs identiques', () => {
  const strict = { ...base, regimes: ['vegan','lowcarb'], allergies: ['soja','coque'], styles: ['rapide','budget'], appareils: [] }
  for (const p of [...profils, strict]) {
    const l = M.composer(jours, [], demande(p,true), hasard())
    const tri = [...l].sort((a,b) => a.jour.localeCompare(b.jour)||a.repas.localeCompare(b.repas))
    const n = new Map()
    for (const m of l) { n.set(m.recette, (n.get(m.recette)||0)+1); assert.ok(C.convientALaMaison(M.recetteDe(m),p)) }
    assert.ok([...n.values()].every(x => x <= 2))
    for(let i=1;i<tri.length;i++) assert.notEqual(tri[i-1].recette, tri[i].recette)
    if(p===strict) assert.ok(l.length < 10, 'pas dix ratatouilles pour une maison dont le choix est limité')
  }
})

test('composer refuse un menu non chargé et explique les créneaux laissés vides', () => {
  const src = readFileSync(new URL('../src/components/menus.tsx', import.meta.url), 'utf8')
  assert.match(src, /if \(!semaine.charge \|\| semaine.erreur\)/)
  assert.match(src, /compositionEnCours.current/)
  assert.match(src, /if \(props.length < nbLibres\) toast/)
  assert.match(src, /Chaque plat sera servi deux fois au maximum/)
})
