import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const V = await loadTs('src/lib/ciel/voute.ts')
const E = await loadTs('src/lib/ciel/etoiles.ts')
const T = await loadTs('src/lib/telephone.ts')
const proche = (a, b, e, quoi) => assert.ok(Math.abs(a - b) <= e, `${quoi} : ${a} au lieu de ${b}`)

// les valeurs attendues viennent d'une bibliothèque d'astronomie (astronomy-engine), le 22 décembre 2026 à 0 h 23 (TU)
const NUIT = new Date('2026-12-22T00:23:00Z')

test('le ciel est le vrai : Bételgeuse, la Lune et sa part éclairée', () => {
  const b = V.horizon(88.7929, 7.4071, 48.8566, V.heureSiderale(NUIT, 2.3522))
  proche(b.haut, 47.8, 0.5, 'hauteur')
  proche(b.vers, 194.1, 0.7, 'direction')
  const l = V.lune(NUIT)
  proche(l.ra, 57.5, 1, 'Lune, ascension')
  proche(l.dec, 25.2, 1, 'Lune, déclinaison')
  proche(l.part, 0.936, 0.01, 'Lune, part éclairée')
  assert.equal(l.croit, true)
})

test('une nuit de décembre en France, on montre Orion ; l’été, la Grande Ourse', () => {
  const m = V.laPlusBelle(E.CONSTELLATIONS, 48.6, V.heureSiderale(NUIT, 2.5))
  assert.equal(m.c.nom, 'Orion')
  assert.equal(V.direction(m.vers), 'au sud-ouest')
  const ete = V.quelCiel(new Date('2026-06-21T12:00:00Z'), 48.6, 2.5)
  assert.equal(V.laPlusBelle(E.CONSTELLATIONS, 48.6, V.heureSiderale(ete.quand, 2.5)).c.nom, 'la Grande Ourse')
})

test('en plein jour, le ciel montré est celui du soir qui vient', () => {
  const la = V.quelCiel(NUIT, 48.6, 2.5)
  assert.equal(la.enDirect, true)
  assert.equal(la.quand, NUIT)
  const midi = V.quelCiel(new Date('2026-12-22T11:00:00Z'), 48.6, 2.5)
  assert.equal(midi.enDirect, false)
  assert.ok(midi.quand > new Date('2026-12-22T17:00:00Z') && midi.quand < new Date('2026-12-22T19:00:00Z'), String(midi.quand))
  // sous le soleil de minuit, on n'attend pas la nuit pour toujours
  assert.equal(V.quelCiel(new Date('2026-06-21T12:00:00Z'), 70, 25).enDirect, true)
})

test('chaque pays proposé a son ciel, avec une constellation à montrer', () => {
  for (const p of T.PAYS) {
    const [lat, lon] = V.CIEL_DU_PAYS[p.code] ?? assert.fail(p.code)
    for (const mois of [0, 3, 6, 9]) {
      const { quand } = V.quelCiel(new Date(Date.UTC(2027, mois, 10, 12)), lat, lon)
      assert.ok(V.laPlusBelle(E.CONSTELLATIONS, lat, V.heureSiderale(quand, lon)), `${p.nom}, mois ${mois + 1}`)
    }
  }
})

test('ce qu’on regarde est au milieu de l’écran, l’est à gauche quand on regarde le sud', () => {
  const c = V.projeter({ haut: 40, vers: 180 }, { haut: 40, vers: 180 })
  proche(c.x, 0, 1e-9, 'x')
  proche(c.y, 0, 1e-9, 'y')
  assert.ok(V.projeter({ haut: 40, vers: 160 }, { haut: 40, vers: 180 }).x < 0)
  assert.ok(V.projeter({ haut: 55, vers: 180 }, { haut: 40, vers: 180 }).y < 0)
  assert.equal(V.projeter({ haut: -40, vers: 0 }, { haut: 40, vers: 180 }), null)
})

test('« au-dessus de » s’accorde avec la ville', async () => {
  const P = await loadTs('src/lib/pays.ts')
  const dit = (v) => P.deVille(v).join('')
  assert.equal(dit('Annecy'), 'd’Annecy')
  assert.equal(dit('Lyon'), 'de Lyon')
  assert.equal(dit('Le Havre'), 'du Havre')
  assert.equal(dit('Les Ulis'), 'des Ulis')
  assert.equal(dit('La Rochelle'), 'de La Rochelle')
  assert.equal(dit('Hyères'), 'd’Hyères')
  assert.equal(dit('Houilles'), 'de Houilles')
  assert.equal(dit('Évry-Courcouronnes'), 'd’Évry-Courcouronnes')
})
