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
  createGain() { return { gain: {}, connect() {} } }
  createBufferSource() { return { connect() { return this }, start() { traces.push('son') } } }
}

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
