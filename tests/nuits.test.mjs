import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const N = await loadTs('src/lib/nuits.ts')

// Lou, et ses deux parents : Elisa (qui allaite) et Paul
const base = N.reglageDeDepart({ family_id: 'f', bebe_id: 'lou', parents: ['elisa', 'paul'], repas: 'sein', allaite: 'elisa', now: new Date(2026, 11, 9, 15) })
const le = (j, h, m = 0) => new Date(2026, 11, j, h, m)

test('les réglages de départ : 21 h – 7 h, relève à 2 h, 5 h d’affilée chacun', () => {
  assert.equal(base.debut, 21 * 60)
  assert.equal(base.fin, 7 * 60)
  assert.equal(base.releve, 2 * 60)
  assert.deepEqual(N.blocs(base), { premier: 300, second: 300 })
  // au sein : celle qui allaite dort la première, l'autre prend la première garde
  assert.equal(base.premier, 'paul')
  assert.equal(base.ref, '2026-12-09')
  // au biberon : personne n'allaite
  const bib = N.reglageDeDepart({ family_id: 'f', bebe_id: 'lou', parents: ['elisa', 'paul'], repas: 'biberon', allaite: 'elisa', now: le(9, 15) })
  assert.equal(bib.allaite, null)
  assert.equal(bib.premier, 'elisa')
})

test('la nuit dont on parle : celle en cours, sinon celle de ce soir', () => {
  assert.deepEqual(N.nuitConcernee(base, le(9, 15)), { cle: '2026-12-09', enCours: false })
  assert.deepEqual(N.nuitConcernee(base, le(9, 22)), { cle: '2026-12-09', enCours: true })
  // à 3 h du matin, c'est encore la nuit du 9
  assert.deepEqual(N.nuitConcernee(base, le(10, 3)), { cle: '2026-12-09', enCours: true })
  // à 7 h pile, elle est finie : on parle de celle du 10 au soir
  assert.deepEqual(N.nuitConcernee(base, le(10, 7)), { cle: '2026-12-10', enCours: false })
  assert.equal(N.nuitDerniere(base, le(10, 10)), '2026-12-09')
  assert.equal(N.nuitDerniere(base, le(10, 3)), '2026-12-08')
})

test('qui est de garde : on alterne chaque soir', () => {
  assert.equal(N.quiCommence(base, '2026-12-09'), 'paul')
  assert.equal(N.quiCommence(base, '2026-12-10'), 'elisa')
  assert.equal(N.quiCommence(base, '2026-12-11'), 'paul')
  assert.equal(N.quiCommence(base, '2026-12-08'), 'elisa')
  let e = N.etatNuit(base, le(9, 23, 30))
  assert.equal(e.garde, 'paul')
  assert.equal(e.jusqua.getHours(), 2)
  assert.equal(e.jusqua.getDate(), 10)
  e = N.etatNuit(base, le(10, 2, 30))
  assert.equal(e.garde, 'elisa')
  assert.equal(e.jusqua.getHours(), 7)
  e = N.etatNuit(base, le(10, 12))
  assert.equal(e.garde, null)
  assert.equal(e.enCours, false)
  // ce soir (le 10), c'est Elisa qui commence
  assert.equal(e.premier, 'elisa')
})

test('échanger cette nuit : l’autre commence, puis on alterne de nouveau', () => {
  const r = N.echanger(base, '2026-12-10')
  assert.equal(N.quiCommence(r, '2026-12-10'), 'paul')
  assert.equal(N.quiCommence(r, '2026-12-11'), 'elisa')
})

test('la relève : chaque garde dure au moins 3 h', () => {
  const possibles = N.relevesPossibles(base)
  assert.equal(possibles[0], 0) // minuit
  assert.equal(possibles.at(-1), 4 * 60)
  // une nuit plus courte : la relève revient au milieu
  const r = N.ajuster({ ...base, debut: 23 * 60, fin: 6 * 60, releve: 0 })
  assert.equal(r.releve, 2 * 60 + 30)
  assert.ok(N.relevesPossibles(r).includes(r.releve))
  assert.equal(N.ajuster(base), base)
})

test('les réveils : la relève sait où on en est', () => {
  const r = (id, kind, at, cote = null) => ({ id, family_id: 'f', bebe_id: 'lou', member_id: 'paul', kind, cote, at: at.toISOString() })
  const liste = [
    r('a', 'tetee', le(9, 22, 40), 'g'),
    r('b', 'couche', le(9, 22, 50)),
    r('c', 'tetee', le(10, 1, 40), 'd'),
    r('d', 'calin', le(10, 1, 55)),
    { ...r('e', 'tetee', le(10, 1, 0), 'g'), bebe_id: 'autre' },
  ]
  const nuit = N.journalDe(liste, base, '2026-12-09', le(10, 2, 10))
  assert.deepEqual(nuit.map((x) => x.id), ['d', 'c', 'b', 'a'])
  assert.equal(N.compterReveils(nuit), 2)
  const rel = N.pourLaReleve(liste, 'lou', le(10, 2, 10))
  assert.equal(rel.repas.id, 'c')
  assert.equal(rel.coteSuivant, 'g')
  assert.equal(rel.couche.id, 'b')
})

test('les mots : heures et durées', () => {
  assert.equal(N.heure(0), 'minuit')
  assert.equal(N.heure(150), '2 h 30')
  assert.equal(N.heure(21 * 60), '21 h')
  assert.equal(N.duree(270), '4 h 30')
  assert.equal(N.duree(45), '45 min')
  assert.equal(N.ilYA(le(10, 1, 40).toISOString(), le(10, 3)), 'il y a 1 h 20')
  assert.deepEqual(N.genresPour('mixte'), ['tetee', 'biberon', 'couche', 'calin'])
})
