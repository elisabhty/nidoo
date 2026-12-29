import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { SPOTS, COIN, GAMELLE, jardin, auFond, PLACES, TAILLE, couloir } = await loadTs('src/lib/placesMaison.ts')
const { idees, voieLibre } = await loadTs('src/lib/vieMaison.ts')

// ce qu'on voit de chaque image : son bord utile, en fractions de l'image [gauche, haut, droite, bas] et sa forme (h / l)
const VU = {
  arbre: [0.06, 0.03, 0.94, 0.97, 1], cabane: [0.17, 0.02, 0.83, 0.98, 1], balancoire: [0.06, 0.03, 0.94, 0.98, 1], lanterne: [0.21, 0.03, 0.8, 0.97, 1],
  boite: [0.08, 0.02, 0.92, 0.98, 1], fleurs: [0.03, 0.13, 0.97, 0.87, 1], fontaine: [0.03, 0.09, 0.97, 0.91, 1], compagnon: [0.06, 0.06, 0.94, 0.98, 1],
  derriere: [0.22, 0.05, 0.78, 0.99, 440 / 300],
  coin: [0.04, 0.15, 0.96, 0.96, 1], gamelle: [0.05, 0.1, 0.95, 0.95, 0.7], gens: [0.22, 0.05, 0.78, 0.99, 440 / 300],
}
const R = 1.7, S = 16 / 11 / R // le cadre de l'accueil
const Z = { coin: COIN.z, gamelle: GAMELLE.z, gens: 8, derriere: 6 }
const boite = (nom, x, y, w) => {
  const [g, h, d, b, f] = VU[nom], H = w * f * R
  return { nom, z: Z[nom] ?? SPOTS[nom].z, g: x - w / 2 + g * w, d: x - w / 2 + d * w, b: y + (1 - b) * H, h: y + (1 - h) * H }
}
const cache = (a, b) => (Math.max(0, Math.min(a.d, b.d) - Math.max(a.g, b.g)) * Math.max(0, Math.min(a.h, b.h) - Math.max(a.b, b.b))) / ((a.d - a.g) * (a.h - a.b))

test('avec toutes les décorations, personne ne cache personne, ni la déco, ni l’animal', () => {
  for (const n of [1, 2, 3, 4, 5, 6]) for (const taille of [0.95, 1.2]) for (const fleurs of [true, false]) {
    const l = Object.entries(SPOTS).filter(([k]) => VU[k] && (fleurs || k !== 'fleurs')).map(([k, q]) => boite(k, q.x, q.bottom, q.w * S * (k === 'compagnon' ? taille : 1)))
    l.push(boite('coin', COIN.x, COIN.bottom, 13 * S), boite('gamelle', GAMELLE.x, GAMELLE.bottom, GAMELLE.w * S))
    jardin(n, fleurs).forEach((p) => l.push(boite(!auFond(p) ? 'gens' : 'derriere', p.x, p.y, TAILLE * p.k * S)))
    for (const a of l) for (const b of l) if (a !== b && b.z >= a.z) assert.ok(cache(a, b) < (a.nom === 'arbre' ? 0.26 /* quelqu'un se tient dessous */ : a.nom === 'balancoire' ? 0.15 /* une tête devant ses pieds */ : a.nom === 'derriere' ? 0.15 : 0.12), `${n} au jardin : ${b.nom} cache ${Math.round(cache(a, b) * 100)} % de ${a.nom} (${a.g.toFixed(0)})`)
    for (const a of l.filter((q) => q.nom === 'gens')) assert.ok(a.g > 0 && a.d < 100)
  }
})

test('l’animal se pose dans un couloir où il ne cache rien', () => {
  for (const gens of [1, 2, 3, 4, 5, 6]) for (const coin of [true, false]) for (const gamelle of [true, false]) for (const w of [0.95, 1.2]) for (const fleurs of [true, false]) {
    const large = 12 * w * S, { zone, arrets } = couloir({ large, coin, gamelle, fleurs, gens })
    assert.ok(zone[0] <= arrets[0] && arrets[0] <= arrets[1] && arrets[1] <= zone[1])
    for (const x of arrets) {
      const lui = boite('compagnon', x, SPOTS.compagnon.bottom, large)
      // (au pied de la maison, il ne cache que des chaussures)
      jardin(gens, fleurs).forEach((p) => assert.ok(cache(boite('gens', p.x, p.y, TAILLE * p.k * S), lui) < (!auFond(p) ? 0.06 : 0.15), `${gens} dehors, à ${x}`))
      if (coin) assert.ok(cache(boite('coin', COIN.x, COIN.bottom, 13 * S), lui) < 0.12)
      if (gamelle) assert.ok(cache(boite('gamelle', GAMELLE.x, GAMELLE.bottom, GAMELLE.w * S), lui) < 0.35)
    }
  }
})

test('personne dans la maison, ni devant sa porte (Elisa, 27 déc.)', () => {
  // la porte la plus large des trois maisons, en % du décor : personne ne s'y tient
  for (const fleurs of [true, false]) for (let n = 1; n <= PLACES; n++) for (const p of jardin(n, fleurs)) assert.ok(jardin(n, fleurs).length === n && Math.abs(p.x - 48.5) > 7 && p.y <= 18, `${n} : ${p.x}`)
  const maison = readFileSync('src/components/House.tsx', 'utf8')
  assert.doesNotMatch(maison, /'fenetre'|'porte'/)
})

test('un peu à droite, un peu à gauche (Elisa, 29 déc.)', () => {
  for (const fleurs of [true, false]) for (let n = 2; n <= PLACES; n++) {
    const l = jardin(n, fleurs), gauche = l.filter((p) => p.x < 48).length
    assert.ok(Math.abs(2 * gauche - n) <= (fleurs && n === 6 ? 2 : 1), `${n} : ${gauche} à gauche, ${n - gauche} à droite`)
  }
})

const OBJETS = [{ x: COIN.x, y: 3, l: 8.5 }, { x: SPOTS.boite.x, y: SPOTS.boite.bottom, l: 6.5 }]
test('quand ils bougent, personne ne s’arrête devant quelqu’un ni devant l’animal', () => {
  const qui = (p, i, o = {}) => ({ id: `g${i}`, ...p, ou: 'jardin', moi: !i, petit: i === 1, bebe: false, triste: false, retenu: false, ...o })
  for (const f of [true, false]) for (const n of [1, 2, 3, 4, 5, 6]) for (const x of couloir({ large: 10.3, coin: true, gamelle: false, fleurs: f, gens: n }).arrets) {
    const animal = { x, large: 10.3, ...couloir({ large: 10.3, coin: true, gamelle: false, fleurs: f, gens: n }) }
    const gens = jardin(n, f).map((p, i) => qui(p, i, { ou: !auFond(p) ? 'jardin' : 'maison' }))
    const l = idees(gens, animal, f ? SPOTS.fleurs.x : null, [], OBJETS)
    // il se passe toujours quelque chose, et on peut toujours aller voir l'animal
    assert.ok(l.some((i) => i.quoi === 'caresse') && new Set(l.map((i) => i.quoi)).size >= (n > 1 ? 3 : 2), `${n} au jardin, animal à ${x}`)
    for (const i of l) {
      if (i.quoi === 'danse') continue
      const lui = gens.find((g) => g.id === i.qui)
      if (i.vers.x === lui.x && i.vers.y === lui.y) continue // il salue son voisin, de sa place
      assert.ok(voieLibre(lui, i.vers, 30, gens.filter((g) => g !== lui)), `${i.quoi} de ${i.qui} vers ${i.vers.x}`)
      assert.ok(i.animalVers !== undefined || Math.abs(i.vers.x - x) > 8.5, `${i.quoi} de ${i.qui} sur l'animal`)
    }
    // jamais derrière la niche
    for (const i of l) {
      if (i.quoi === 'visite' || i.quoi === 'course' || i.quoi === 'fleurs') assert.ok(OBJETS.every((o) => Math.abs(i.vers.y - o.y) >= 10 || Math.abs(i.vers.x - o.x) >= o.l) || i.vers.x === gens.find((g) => g.id === i.qui).x)
    }
    // là où quelqu'un est déjà parti, un autre n'y va pas
    const { vers, qui: pris } = l.find((i) => i.quoi === 'caresse'), de = gens.find((g) => g.id === pris).x, prise = [Math.min(de, vers.x), Math.max(de, vers.x)]
    assert.ok(idees(gens, { ...animal, fixe: true }, f ? SPOTS.fleurs.x : null, [prise], OBJETS).every((i) => i.qui === pris || i.quoi === 'danse' || i.vers.x === gens.find((g) => g.id === i.qui).x || i.vers.x <= prise[0] - 8 || i.vers.x >= prise[1] + 8))
  }
})
