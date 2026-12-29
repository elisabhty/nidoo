import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const traces = []
const cibles = new EventTarget()
class Contexte {
  state = 'suspended'
  constructor() { traces.push('audio') }
  async close() { traces.push('fermé'); this.state = 'closed' }
  async resume() { traces.push('repris'); this.state = 'running' }
  decodeAudioData(data, ok) { ok(data) }
  currentTime = 0
  createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect(x) { return x } } }
  createBiquadFilter() { return { frequency: {}, gain: {}, Q: {}, connect(x) { return x } } }
  createBufferSource() { return { connect(x) { return x }, start() { traces.push('son') } } }
}

const garde = new Map()
globalThis.localStorage = { getItem: (k) => garde.get(k) ?? null, setItem: (k, v) => void garde.set(k, String(v)) }
globalThis.window = Object.assign(cibles, { AudioContext: Contexte })
globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) })
const S = await loadTs('src/lib/sons.ts')
const attendre = () => new Promise(ok => setImmediate(ok))
const toucher = () => {
  for (const nom of ['pointerdown', 'touchend', 'click']) cibles.dispatchEvent(new Event(nom))
}

test('le préchargement, la fermeture et les gestes suivants laissent la sortie audio éteinte', async () => {
  S.precharger('chat')
  await attendre()
  const fermer = S.reserverAudioDiaporama()
  S.jouer('chat')
  toucher()
  fermer()
  for (let i = 0; i < 10; i++) toucher()
  await attendre()
  assert.deepEqual(traces, [])
  S.jouer('chat')
  assert.deepEqual(traces, ['audio', 'repris'])
  await attendre()
  assert.deepEqual(traces, ['audio', 'repris', 'son'])
  S.reserverAudioDiaporama()()
  toucher()
  assert.deepEqual(traces, ['audio', 'repris', 'son', 'fermé'])
})

test('un son demandé avant le diaporama ne démarre pas après sa fermeture', async () => {
  traces.length = 0
  S.jouer('chien')
  const fermer = S.reserverAudioDiaporama()
  S.precharger('panda')
  fermer()
  await attendre()
  toucher()
  assert.deepEqual(traces, ['audio', 'repris', 'fermé'])
  S.jouer('panda')
  await attendre()
  assert.deepEqual(traces.slice(-3), ['audio', 'repris', 'son'])
  S.activerSons(false)
  toucher()
  assert.equal(traces.at(-1), 'fermé')
})

test('le son perdu revient : une sortie « interrompue », ou figée, est jetée et la suivante est neuve', async () => {
  S.activerSons(true)
  traces.length = 0
  let mien
  const Vrai = window.AudioContext
  window.AudioContext = class extends Vrai { constructor() { super(); mien = this } }
  S.jouer('renard')
  await attendre()
  const premier = mien
  premier.state = 'interrupted' // un appel, Siri
  S.jouer('koala')
  await attendre()
  assert.notEqual(mien, premier)
  assert.deepEqual(traces, ['audio', 'repris', 'son', 'fermé', 'audio', 'repris', 'son'])
  // « en marche », mais son horloge n'avance plus
  const fige = mien
  await new Promise((ok) => setTimeout(ok, 1100))
  assert.equal(fige.state, 'closed')
  S.jouer('panda')
  assert.notEqual(mien, fige)
  // une sortie qui marche est gardée
  const bon = mien
  const h = setInterval(() => { bon.currentTime += 0.05 }, 50)
  await new Promise((ok) => setTimeout(ok, 1100))
  clearInterval(h)
  assert.equal(bon.state, 'running')
  window.AudioContext = Vrai
})

test('le réglage est le même partout : le bouton de l’accueil et Compte changent ensemble', () => {
  let vu = 0
  const fini = S.suivreSons(() => { vu++ })
  S.activerSons(false)
  assert.equal(S.sonsActives(), false)
  S.activerSons(true)
  fini()
  S.activerSons(true)
  assert.equal(vu, 2)
})

test('un son dont la lecture ne finit jamais (la sortie fermée en route) est relu avec la sortie suivante', async () => {
  const lire = Contexte.prototype.decodeAudioData
  Contexte.prototype.decodeAudioData = () => {}
  S.jouer('lapin')
  await attendre()
  Contexte.prototype.decodeAudioData = lire
  S.reserverAudioDiaporama()()
  traces.length = 0
  await new Promise((ok) => setTimeout(ok, 310))
  S.jouer('lapin')
  await attendre()
  assert.deepEqual(traces, ['audio', 'repris', 'son'])
})
