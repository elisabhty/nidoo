import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
// Déplacer un plat, garder les restes (Elisa, 17 déc., un soir : « il nous dit remonter au déjeuner. On peut pas, c'est déjà
// passé… les restes, ça sera que pour le lendemain »)
const { repasPasse, joursOuPoser, trajets, creneauxRestes, resteAFinir, restesPrevus, titreRestes, composer, joursDe, lundiDe, bouger } = await loadTs('src/lib/menus.ts', { sansReact: true })
const { PREFS_DEFAUT } = await loadTs('src/lib/cuisine.ts', { sansReact: true })

const JEU = '2026-12-17', VEN = '2026-12-18', SAM = '2026-12-19', DIM = '2026-12-20', LUN = '2026-12-21'
const a = (jour, h, m = 0) => { const [y, mo, d] = jour.split('-').map(Number); return new Date(y, mo - 1, d, h, m) }
const SOIR = a(JEU, 20, 55)
let n = 0
const plat = (jour, repas, recette = 'Q01', o = {}) => ({ id: `p${n++}`, family_id: 'f', jour, repas, recette, titre: null, ordre: 0, portions: null, batch: false, added_by: null, ...o })
const dit = (l) => l.map((t) => `${t.m.recette ?? t.m.titre}>${t.vers.jour.slice(8)} ${t.vers.repas}`)
const va = (menus, lot, jour, repas, d = SOIR) => dit(trajets(menus, lot, { jour, repas }, d))

test('un repas est passé : le déjeuner l’après-midi, le dîner tard, un jour d’avant', () => {
  const p = (jour, repas, d) => repasPasse({ jour, repas }, d)
  assert.equal(p(JEU, 'midi', a(JEU, 14, 59)), false)
  assert.equal(p(JEU, 'midi', a(JEU, 15)), true)
  assert.equal(p(JEU, 'midi', SOIR), true)
  assert.equal(p(JEU, 'soir', SOIR), false)
  assert.equal(p(JEU, 'soir', a(JEU, 22)), true)
  assert.equal(p(JEU, 'soir', a(VEN, 0, 30)), true)
  assert.equal(p(VEN, 'midi', SOIR), false)
})

test('le soir, un plat ne remonte pas au déjeuner du jour ; il va au lendemain ou dans la semaine', () => {
  const m = plat(JEU, 'soir')
  assert.deepEqual(va([m], [m], JEU, 'midi'), [])
  assert.deepEqual(va([m], [m], JEU, 'midi', a(JEU, 9)), ['Q01>17 midi'], 'le matin, oui')
  assert.deepEqual(va([m], [m], VEN, 'midi'), ['Q01>18 midi'])
  assert.deepEqual(va([m], [m], SAM, 'soir'), ['Q01>19 soir'])
  assert.deepEqual(va([m], [m], JEU, 'soir'), [], 'là où il est déjà')
})

test('sept jours à partir de maintenant ; le dimanche soir, la semaine d’après', () => {
  assert.deepEqual(joursOuPoser(JEU, SOIR), ['2026-12-17', VEN, SAM, DIM, LUN, '2026-12-22', '2026-12-23'])
  assert.equal(joursOuPoser(JEU, a(JEU, 23))[0], VEN, 'le dîner est passé : demain')
  assert.equal(joursOuPoser(DIM, a(DIM, 22, 30))[0], LUN)
  assert.equal(joursOuPoser('2026-12-15', SOIR)[0], JEU, 'un plat de mardi, pas mangé')
  assert.deepEqual(joursOuPoser('2026-12-23', SOIR), joursDe(a(LUN, 0)), 'un plat de la semaine prochaine : sa semaine')
})

test('un repas déjà pris : les plats s’échangent, mais rien ne part dans le passé', () => {
  const soir = plat(JEU, 'soir', 'Q01'), demain = plat(VEN, 'soir', 'Q02'), midi = plat(JEU, 'midi', 'Q03')
  const tous = [soir, demain, midi]
  assert.deepEqual(va(tous, [soir], VEN, 'soir'), ['Q01>18 soir', 'Q02>17 soir'])
  // le déjeuner pas mangé, remis au lendemain soir : le plat de demain ne recule pas à ce midi
  const l = trajets(tous, [midi], { jour: VEN, repas: 'soir' }, SOIR)
  assert.deepEqual(dit(l), ['Q03>18 soir'])
  assert.equal(l[0].vers.ordre, 1, 'à côté du plat déjà prévu')
})

test('tout un repas change de place avec tout l’autre ; un dessert s’ajoute sans rien déloger', () => {
  const p1 = plat(VEN, 'soir', 'Q01'), d1 = plat(VEN, 'soir', null, { titre: 'Fromage', ordre: 1 }), p2 = plat(SAM, 'midi', 'Q02'), e2 = plat(SAM, 'midi', 'Q03', { ordre: 1 })
  const tous = [p1, d1, p2, e2]
  const l = trajets(tous, [p1, d1], { jour: SAM, repas: 'midi' }, SOIR)
  assert.deepEqual(dit(l), ['Q01>19 midi', 'Fromage>19 midi', 'Q02>18 soir', 'Q03>18 soir'])
  assert.deepEqual(l.map((t) => t.vers.ordre), [0, 1, 0, 1])
  // un seul plat du repas : il prend la place d'un seul, l'autre reste
  assert.deepEqual(va(tous, [p1], SAM, 'midi'), ['Q01>19 midi', 'Q02>18 soir'])
})

test('un dessert déplacé ne chasse pas le plat', async () => {
  const { LES_RECETTES } = await loadTs('src/lib/recettes.ts')
  const dessert = plat(VEN, 'soir', LES_RECETTES.find((r) => r.cat === 'dessert').id, { ordre: 1 })
  const autre = plat(SAM, 'soir', 'Q02')
  const l = trajets([plat(VEN, 'soir'), dessert, autre], [dessert], { jour: SAM, repas: 'soir' }, SOIR)
  assert.equal(l.length, 1)
  assert.equal(l[0].vers.ordre, 1)
})

test('les restes : toujours après le plat, trois jours au plus, jamais dans le passé', () => {
  const c = (m, d) => creneauxRestes(m, d).map((x) => `${x.jour.slice(8)} ${x.repas}`)
  assert.deepEqual(c(plat(JEU, 'soir'), SOIR), ['18 midi', '18 soir', '19 midi', '19 soir', '20 midi', '20 soir'])
  assert.deepEqual(c(plat(JEU, 'midi'), SOIR).slice(0, 2), ['17 soir', '18 midi'])
  assert.deepEqual(c(plat('2026-12-15', 'soir'), SOIR), ['17 soir', '18 midi', '18 soir'], 'un plat de mardi soir')
  assert.deepEqual(c(plat('2026-12-13', 'soir'), SOIR), [], 'trop vieux')
  assert.deepEqual(c({ ...plat(JEU, 'soir', null), titre: 'Resto' }, SOIR), [])
})

test('ce qu’on peut finir à un repas : le dîner de la veille, ou le déjeuner du jour ; une seule fois', () => {
  const hier = plat(JEU, 'soir', 'Q01'), midi = plat(VEN, 'midi', 'Q02')
  assert.equal(resteAFinir([hier], { jour: VEN, repas: 'midi' }), hier)
  assert.equal(resteAFinir([hier, midi], { jour: VEN, repas: 'soir' }), midi)
  assert.equal(resteAFinir([hier], { jour: JEU, repas: 'midi' }), null, 'pas avant de l’avoir mangé')
  const restes = plat(VEN, 'midi', null, { titre: titreRestes(hier) })
  assert.equal(restesPrevus([hier, restes], hier), true)
  assert.equal(resteAFinir([hier, restes], { jour: VEN, repas: 'soir' }), null)
})

test('« Composer » ne remplit pas un déjeuner déjà passé', (t) => {
  const tous = { soirSemaine: true, soirWeekend: true, midiSemaine: true, midiWeekend: true }
  const pour = (d) => {
    t.mock.timers.enable({ apis: ['Date'], now: d })
    const l = composer(joursDe(lundiDe(d)), [], { profils: [], creneaux: tous, batch: false, personnes: 2, prefs: PREFS_DEFAUT }).map((m) => `${m.jour.slice(8)} ${m.repas}`)
    t.mock.timers.reset()
    return l
  }
  assert.deepEqual(pour(SOIR).slice(0, 2), ['17 soir', '18 midi'])
  assert.equal(pour(a(JEU, 9))[0], '17 midi')
})

test('un plat passe d’une semaine à l’autre : enregistré une fois, affiché des deux côtés', () => {
  const vu = []
  const s = (nom) => ({ changer: (id, o) => vu.push([nom, 'écrit', id, o.jour]), accueillir: (m) => vu.push([nom, 'affiche', m.id, m.jour]) })
  const ici = s('cette'), apres = s('suivante')
  const cote = (j) => (j > DIM ? apres : ici)
  const m = plat(DIM, 'soir')
  bouger(cote, { m, vers: { jour: LUN, repas: 'midi', ordre: 0 } })
  assert.deepEqual(vu, [['cette', 'écrit', m.id, LUN], ['suivante', 'affiche', m.id, LUN]])
  vu.length = 0
  bouger(cote, { m, vers: { jour: SAM, repas: 'midi', ordre: 0 } })
  assert.deepEqual(vu, [['cette', 'écrit', m.id, SAM]])
})
