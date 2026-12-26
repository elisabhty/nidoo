import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { connecterTele, reserverTele } = await loadTs('src/lib/lectureTele.ts')

function essai() {
  globalThis.window = new EventTarget()
  const traces = []
  const v = Object.assign(new EventTarget(), {
    src: '', webkitCurrentPlaybackTargetIsWireless: false,
    setAttribute(cle, valeur) { this[cle] = valeur },
    removeAttribute(cle) { delete this[cle] },
    webkitShowPlaybackTargetPicker() { traces.push('choix') },
    async play() { traces.push('lecture') },
    pause() { traces.push('pause') },
    load() { traces.push('vider') },
    cible(sansFil) {
      this.webkitCurrentPlaybackTargetIsWireless = sansFil
      this.dispatchEvent(new Event('webkitcurrentplaybacktargetiswirelesschanged'))
    },
  })
  const session = connecterTele(v, 'https://exemple.test/film.m3u8', {
    connectee: () => traces.push('connectée'),
    finir: () => traces.push('fin'),
    erreur: () => traces.push('erreur'),
    lectureManuelle: () => traces.push('manuelle'),
  })
  return { v, traces, ...session }
}

test('la télé attend le geste, ignore les variations et ne lance qu’une fois le sélecteur et la vidéo', () => {
  const { v, traces, choisir, detacher } = essai()
  v.cible(true)
  v.cible(false)
  assert.deepEqual(traces, [])
  assert.equal(v.disableRemotePlayback, true)
  choisir()
  assert.equal(v.disableRemotePlayback, false)
  choisir()
  v.cible(false)
  assert.deepEqual(traces, ['choix'])
  v.cible(true)
  v.cible(true)
  choisir()
  assert.deepEqual(traces, ['choix', 'connectée', 'lecture'])
  detacher()
})

for (const cause of ['fermeture', 'déconnexion', 'ended', 'pagehide', 'error']) {
  test('le lecteur est libéré une seule fois après ' + cause, () => {
    const { v, traces, choisir, detacher } = essai()
    choisir()
    v.cible(true)
    if (cause === 'fermeture') detacher()
    else if (cause === 'déconnexion') v.cible(false)
    else (cause === 'pagehide' ? window : v).dispatchEvent(new Event(cause))
    assert.equal(v.src, undefined)
    assert.equal(v.disableRemotePlayback, true)
    assert.equal(v['x-webkit-airplay'], 'deny')
    detacher()
    v.cible(true)
    choisir()
    v.dispatchEvent(new Event('error'))
    window.dispatchEvent(new Event('pagehide'))
    const suite = cause === 'fermeture' ? [] : [cause === 'error' ? 'erreur' : 'fin']
    assert.deepEqual(traces, ['choix', 'connectée', 'lecture', 'pause', 'vider', ...suite])
  })
}

test('un échec du sélecteur ne rouvre pas AirPlay', () => {
  const { v, traces, choisir } = essai()
  v.webkitShowPlaybackTargetPicker = () => { throw new Error('indisponible') }
  choisir()
  choisir()
  assert.deepEqual(traces, ['pause', 'vider', 'erreur'])
})

test('Safari peut demander une lecture manuelle, sauf si on a déjà fermé', async () => {
  for (const fermer of [false, true]) {
    const { v, traces, choisir, detacher } = essai()
    v.play = async () => { throw new Error('geste requis') }
    choisir()
    v.cible(true)
    if (fermer) detacher()
    await Promise.resolve()
    assert.equal(traces.includes('manuelle'), !fermer)
    detacher()
  }
})

test('un transfert annulé ne peut pas rouvrir le lecteur ou effacer une nouvelle vidéo', async () => {
  const retirees = []
  const lien = (url) => ({ url, hls: true, retirer: async () => { retirees.push(url) } })
  let livrer
  const a = new AbortController()
  const b = new AbortController()
  const avant = reserverTele(a.signal, () => new Promise((ok) => { livrer = ok }))
  a.abort()
  assert.equal(await reserverTele(a.signal, () => assert.fail()), null)
  assert.equal(await reserverTele(b.signal, async () => lien('nouvelle')), 'nouvelle')
  livrer(lien('ancienne'))
  assert.equal(await avant, null)
  assert.deepEqual(retirees, ['ancienne'])
  b.abort()
  b.abort()
  assert.deepEqual(retirees, ['ancienne', 'nouvelle'])
})

test('annuler le choix puis rouvrir le diaporama ne redemande aucune télé', () => {
  const avant = essai()
  avant.choisir()
  avant.v.cible(false)
  avant.detacher()
  const apres = essai()
  avant.v.cible(true)
  avant.choisir()
  apres.v.cible(true)
  apres.v.cible(false)
  assert.deepEqual(avant.traces, ['choix', 'pause', 'vider'])
  assert.deepEqual(apres.traces, [])
  apres.detacher()
})

test('la télé, écran recopié : la coque sait se coucher, l’appli ne le demande qu’à celles qui savent (Elisa, 26 déc.)', async () => {
  const { readFileSync } = await import('node:fs')
  const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
  assert.ok(lire('ios/App/App/NidooPlugin.swift').includes('CAPPluginMethod(name: "ecran"'))
  assert.match(lire('ios/App/App/NidooTele.swift'), /@objc func ecran\(/)
  // l'appli reste debout partout ailleurs : c'est AppDelegate qui le dit, pas Info.plist
  assert.match(lire('ios/App/App/AppDelegate.swift'), /EcranCouche\.oui \? \.landscape : \.portrait/)
  assert.equal(lire('ios/App/App/Info.plist').split('<key>UISupportedInterfaceOrientations</key>')[1].split('</array>')[0].match(/Landscape/), null)
  assert.ok(lire('src/components/diaporama.tsx').includes("pontSait('ecran')"))
})
