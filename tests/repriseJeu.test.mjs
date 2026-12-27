import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

// « je suis allée dans une autre application, je suis revenue, j'ai perdu le jeu » (27 déc.)
const memoire = new Map()
globalThis.localStorage = { getItem: (k) => memoire.get(k) ?? null, setItem: (k, v) => memoire.set(k, String(v)), removeItem: (k) => memoire.delete(k) }
const { duelGarde, garderDuel, jeuARouvrir, noterJeu, onSort, REPRISE_MS } = await loadTs('src/lib/repriseJeu.ts')
const T = Date.parse('2026-12-27T16:15:00Z'), min = 60000
const ici = { maison: 'm', moi: 'e', jeu: 'partie-1' }

test('l’appli repart peu après : le même jeu se rouvre', () => {
  noterJeu(ici, T)
  onSort(T + 20 * min)
  assert.equal(jeuARouvrir('m', 'e', T + 25 * min), 'partie-1', 'on compte depuis qu’on est parti, pas depuis le début de la partie')
})
test('trop tard, une autre maison ou une autre personne : l’accueil', () => {
  for (const [m, e, t] of [['m', 'e', T + REPRISE_MS + 1000], ['autre', 'e', T + min], ['m', 'x', T + min]]) {
    noterJeu(ici, T)
    assert.equal(jeuARouvrir(m, e, t), null)
    assert.equal(jeuARouvrir('m', 'e', T + min), null, 'et c’est oublié')
  }
})
test('le jeu quitté ne revient pas', () => {
  noterJeu(ici, T)
  garderDuel('morpion', { g: 1 })
  noterJeu(null)
  assert.equal(jeuARouvrir('m', 'e', T + 1000), null)
  assert.equal(duelGarde('morpion'), null)
})
test('l’appli qui repart en boucle sur un jeu : on ne s’obstine pas', () => {
  noterJeu(ici, T)
  assert.equal(jeuARouvrir('m', 'e', T + min), 'partie-1')
  noterJeu(ici, T + min + 1000)
  assert.equal(jeuARouvrir('m', 'e', T + min + 8000), null)
  // mais plus tard, oui
  noterJeu(ici, T)
  assert.equal(jeuARouvrir('m', 'e', T + min), 'partie-1')
  noterJeu(ici, T + min + 1000)
  assert.equal(jeuARouvrir('m', 'e', T + 3 * min), 'partie-1')
})
test('la partie contre le compagnon est gardée coup par coup, chacune à son jeu', () => {
  garderDuel('puissance4', { trait: 2 })
  assert.deepEqual(duelGarde('puissance4'), { trait: 2 })
  assert.equal(duelGarde('morpion'), null)
})
test('la revanche garde la même page, et la tour sa feuille', () => {
  const jeux = readFileSync('src/components/jeux.tsx', 'utf8'), parties = readFileSync('src/components/parties.tsx', 'utf8')
  // une clé par partie refaisait toute la page : l'écran de dessous se voyait un instant (« ça flash »)
  assert.match(jeux, /<GameView key=\{game\.kind\}/)
  assert.match(jeux, /<PartieView key=\{partie\.kind\}/)
  // mais ce qu'un jeu garde en tête (un dessin, sa flotte) repart à zéro
  for (const j of ['Bataille', 'QuiDeNous', 'DessineDevine', 'DevineAnnee', 'Telephone', 'Moitie']) assert.match(parties, new RegExp(`<${j} key=\\{p\\.id\\}`))
  assert.match(readFileSync('src/components/tourJeu.tsx', 'utf8'), /Math\.max\(hauteur, pleine\.current\?\.offsetHeight \?\? 0\)/)
})
