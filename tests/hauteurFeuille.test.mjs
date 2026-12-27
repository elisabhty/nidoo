import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

// Une feuille qui grandit arrive toujours à sa vraie hauteur (Elisa, 27 déc., « Synchroniser mon agenda » : « il est bloqué
// en mode petit »)
const { glisserHauteur, neResteraPas, DUREE, TARD, TROP_LONG } = await loadTs('src/lib/hauteurFeuille.ts')

/** Un mouvement qu'on fait avancer à la main ; `fige` : l'iPhone l'a laissé en plan. */
class Mouvement extends EventTarget {
  constructor(cles) { super(); this.cles = cles; this.playState = 'running'; this.startTime = null }
  finir() { this.playState = 'finished'; this.dispatchEvent(new Event('finish')) }
  cancel() { if (this.playState === 'idle') return; this.playState = 'idle'; this.dispatchEvent(new Event('cancel')) }
}
const feuille = () => ({ mouvements: [], style: { minHeight: '', removeProperty() { this.minHeight = '' } }, animate(c) { const m = new Mouvement(c); this.mouvements.push(m); return m } })
const preparer = (t, visibilite = 'visible') => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  globalThis.document = { visibilityState: visibilite, timeline: { currentTime: 5000 } }
  globalThis.requestAnimationFrame = (f) => setTimeout(f, 16)
}

test('laissé en plan, le mouvement est retiré : la feuille reprend sa vraie hauteur', (t) => {
  preparer(t)
  const g = glisserHauteur(feuille(), 368, 857)
  t.mock.timers.tick(DUREE)
  assert.equal(g.anim.playState, 'running')
  t.mock.timers.tick(TARD - DUREE)
  assert.equal(g.anim.playState, 'idle')
})

test('fini à l’heure, on n’y touche plus', (t) => {
  preparer(t)
  const m = new Mouvement()
  neResteraPas(m, TARD)
  m.finir()
  t.mock.timers.tick(TARD * 2)
  assert.equal(m.playState, 'finished')
})

test('le contenu grandit encore : le mouvement continue au lieu de repartir de zéro', (t) => {
  preparer(t)
  const p = feuille()
  const un = glisserHauteur(p, 368, 857)
  const deux = glisserHauteur(p, 420, 857, { glisse: un, temps: 90 })
  assert.deepEqual(deux.anim.cles.map((c) => c.height), ['368px', '857px'])
  assert.equal(deux.anim.startTime, 5000 - 90)
  // une autre arrivée : on repart d'où on est, tout de suite
  const trois = glisserHauteur(p, 500, 640, { glisse: deux, temps: 120 })
  assert.deepEqual(trois.anim.cles.map((c) => c.height), ['500px', '640px'])
  assert.equal(trois.anim.startTime, 5000)
  assert.equal(trois.depuis, un.depuis)
})

test('des changements qui n’en finissent pas, ou une appli cachée : sa hauteur, sans glisser', (t) => {
  preparer(t)
  const p = feuille()
  const g = { anim: new Mouvement(), de: 368, a: 857, depuis: performance.now() - TROP_LONG - 1 }
  assert.equal(glisserHauteur(p, 400, 857, { glisse: g, temps: 10 }), null)
  globalThis.document.visibilityState = 'hidden'
  assert.equal(glisserHauteur(p, 368, 857), null)
  assert.equal(p.mouvements.length, 0)
})

test('toutes les feuilles passent par là', () => {
  const ui = readFileSync(new URL('../src/components/ui.tsx', import.meta.url), 'utf8')
  assert.equal((ui.match(/animHauteur\.current = glisserHauteur\(/g) ?? []).length, 2)
  assert.ok(!/animHauteur\.current = p\.animate/.test(ui))
})
