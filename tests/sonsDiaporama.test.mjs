import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const traces = []
const niveaux = []
const cibles = new EventTarget()
class Contexte {
  state = 'suspended'
  constructor() { traces.push('audio') }
  async close() { traces.push('fermé'); this.state = 'closed' }
  async resume() { traces.push('repris'); this.state = 'running' }
  decodeAudioData(data, ok) { ok(data) }
  currentTime = 0
  destination = {}
  createGain() {
    const sortie = this.destination
    return {
      gain: { setValueAtTime() {}, linearRampToValueAtTime() {} },
      connect(x) { if (x === sortie) niveaux.push(this.gain.value); return x },
    }
  }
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
  assert.deepEqual(niveaux, [0.1])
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

test('les sons demandés passent le mode silencieux ; le micro, lui, a toujours la place (Elisa, 29 déc.)', async () => {
  const types = []
  const session = { t: 'auto', get type() { return this.t }, set type(v) { this.t = v; types.push(v) } }
  Object.defineProperty(navigator, 'audioSession', { configurable: true, value: session })
  S.reserverAudioDiaporama()()
  garde.clear()
  assert.equal(S.silencieuxAuChoix(), true)
  // jamais touché au réglage : comme les autres applis, le mode silencieux coupe
  S.jouer('hibou')
  assert.equal(session.type, 'auto')
  // « Activer les sons » : réglé avant même d'ouvrir la sortie
  S.activerSons(false)
  S.activerSons(true)
  traces.length = 0
  types.length = 0
  S.jouer('pingouin')
  assert.deepEqual([types, traces], [['playback'], ['audio', 'repris']])
  // le micro : la sortie se ferme et le réglage est rendu AVANT de le demander, même si un bouton sonne pendant
  const rendre = S.prendreLeMicro()
  assert.equal(session.type, 'auto')
  S.jouer('etoiles')
  assert.equal(session.type, 'auto')
  rendre(); rendre()
  assert.equal(session.type, 'auto')
  S.jouer('jouet')
  assert.equal(session.type, 'playback')
  // bébé s'endort avec un son de l'iPhone : on ne lui prend pas la place
  S.reserverAudioDiaporama()()
  const parler = S.taireLesTouches()
  S.jouer('oiseaux')
  assert.equal(session.type, 'auto')
  parler()
  // on peut revenir en arrière sans couper les sons
  S.passerLeSilencieux(false)
  S.jouer('arrosage')
  assert.equal(session.type, 'auto')
  assert.equal(S.sonsActives(), true)
  S.activerSons(true)
  assert.equal(S.memeEnSilencieux(), false)
  S.sessionDeNuit(true)
  assert.equal(session.type, 'playback')
  S.sessionDeNuit(false)
  assert.equal(session.type, 'auto')
  delete navigator.audioSession
})

test('la dictée prévient les sons avant d’ouvrir le micro, et le rend à la fin', async () => {
  const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
  for (const f of ['src/components/appareil.tsx', 'src/components/folderSouvenirs.tsx']) {
    const s = lire(f)
    assert.ok(s.indexOf('= prendreLeMicro()') > 0 && s.indexOf('= prendreLeMicro()') < s.indexOf('await navigator.mediaDevices.getUserMedia'), f)
  }
  assert.match(lire('src/lib/dictee.ts'), /rendre \?\?= prendreLeMicro\(\)\n\s+try \{ start\(\) \}/)
})

test('la coque iPhone joue les effets et les boutons en natif, sans rouvrir Web Audio', async () => {
  S.reserverAudioDiaporama()()
  await attendre()
  const N = await loadTs('src/lib/sons.ts')
  const appels = []
  N.installerSonsNatifs(async o => { appels.push(o) })
  garde.clear()
  const avant = traces.length
  N.activerSons(false)
  N.jouer('geste-coeur')
  assert.equal(appels.filter(x => x.action === 'jouer').length, 0)
  N.activerSons(true)
  N.jouer('geste-coeur', 0.7)
  assert.deepEqual(appels.at(-1), { action: 'jouer', fichier: 'geste-coeur', volume: 0.7 * 0.75 * 0.1, vitesse: 1, silencieux: true, touche: false })
  await new Promise(ok => setTimeout(ok, 90))
  N.preparerTouches()
  N.touche('violet')
  assert.equal(appels.at(-1).fichier, 'boutons/violet')
  assert.equal(appels.at(-1).touche, true)
  assert.ok(appels.at(-1).volume > 0 && appels.at(-1).volume <= 0.1)
  N.jouer('geste-bisou')
  assert.equal(appels.at(-2).action, 'arreterTouche') // un seul son par geste
  assert.equal(appels.at(-1).fichier, 'geste-bisou')
  const rendre = N.prendreLeMicro()
  assert.equal(appels.at(-1).action, 'arreter')
  N.jouer('chat')
  N.touche('bouton')
  assert.equal(appels.at(-1).action, 'arreter')
  rendre()
  const finir = N.reserverAudioDiaporama()
  N.jouer('chien')
  assert.equal(appels.at(-1).action, 'arreter')
  finir()
  N.passerLeSilencieux(false)
  N.jouer('chien')
  assert.equal(appels.at(-1).silencieux, false)
  const nuit = N.taireLesTouches()
  N.touche('violet')
  N.jouer('chat')
  assert.equal(appels.at(-1).action, 'arreter')
  nuit()
  N.activerSons(false)
  assert.equal(appels.at(-1).action, 'arreter')
  assert.equal(traces.length, avant)
})

test('le bouton son de Maison change son icône sans notification en bas', () => {
  const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
  const s = lire('src/components/boutonSon.tsx')
  assert.doesNotMatch(s, /toast|useHome/)
  assert.match(s, /activerSons\(!son\)/)
  assert.match(s, /if \(!son\) jouer\('geste-coeur'/)
  assert.match(s, /data-son="non"/)
  assert.match(lire('src/lib/haptic.ts'), /data-son="non"/)
  assert.match(lire('src/main.tsx'), /pontSait\('sonCourt'\)/)
  const natif = lire('ios/App/App/NidooNuit.swift')
  assert.match(natif, /AVAudioPlayer\(contentsOf: url\)/)
  assert.match(natif, /silencieux \? .playback : .ambient/)
  assert.match(natif, /Bundle.main.url\(forResource: nom, withExtension: "mp3", subdirectory: dossier\)/)
})
