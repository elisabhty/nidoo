// Les petits sons de la maison, générés avec ElevenLabs (public/sons/).
// Web Audio plutôt que <audio> : départ immédiat, plusieurs sons à la fois,
// et sur iPhone le bouton silencieux coupe les sons, comme pour les autres apps.

import { PRISES, RANG, SONS, SUITE_MS, attaque, cranDeSuite, type Prise, type Touche } from './touchesSons'

const PREF = 'nidoo.sons'
const PREF_TOUCHES = 'nidoo.sons-boutons'

export type Son =
  | 'geste-calin' | 'geste-bisou' | 'geste-coeur' | 'geste-courage' | 'geste-mot'
  | 'chat' | 'chien' | 'lapin' | 'renard' | 'panda' | 'koala' | 'pingouin' | 'hibou'
  | 'croquettes' | 'oiseaux' | 'arrosage' | 'etoiles' | 'jouet' | 'avent'
  | 'choix' | 'maison-prete' | 'bienvenue'

type Ctx = AudioContext
let ctx: Ctx | null = null
const fichiers = new Map<Son, Promise<ArrayBuffer | null>>()
const buffers = new Map<Son, Promise<AudioBuffer | null>>()
let lecteurs = 0

function fermerAudio() {
  const ancien = ctx
  ctx = null
  void ancien?.close().catch(() => undefined)
}

// L'éditeur et son lecteur partagent la réservation. Un toucher hors du diaporama
// ne doit pas rouvrir l'audio si aucun son n'est demandé.
const avantDiaporama = new Set<() => void>()
/** Prévenu quand le diaporama prend le son (les sons doux de la nuit s'arrêtent : src/lib/sonsNuit.ts). */
export const quandDiaporama = (f: () => void) => void avantDiaporama.add(f)
export function reserverAudioDiaporama() {
  lecteurs++
  avantDiaporama.forEach((f) => f())
  fermerAudio()
  return () => { lecteurs-- }
}

export function sonsActives() {
  try {
    return localStorage.getItem(PREF) !== 'off'
  } catch {
    return true
  }
}

export function activerSons(on: boolean) {
  if (!on) fermerAudio()
  try {
    localStorage.setItem(PREF, on ? 'on' : 'off')
  } catch {
    /* tant pis : le réglage ne sera pas retenu */
  }
}

// Avec un son sous chaque bouton, la sortie audio resterait allumée tout le temps : elle s'endort quand plus rien ne joue
// (le son le plus long fait 4 s), et le prochain toucher la réveille.
let sommeil: ReturnType<typeof setTimeout> | undefined
function bientotDormir() {
  clearTimeout(sommeil)
  sommeil = setTimeout(() => { if (ctx?.state === 'running') void ctx.suspend().catch(() => undefined) }, 30_000)
}

function audio(): Ctx | null {
  if (lecteurs) return null
  bientotDormir()
  if (ctx) return ctx
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  try {
    ctx = new AC()
  } catch {
    return null
  }
  return ctx
}

// Garder les fichiers disponibles sans activer de sortie audio, même si on
// prépare les sons d'une autre page pendant ou après la diffusion.
function fichier(name: Son) {
  let p = fichiers.get(name)
  if (!p) {
    p = fetch(`./sons/${name}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .catch(() => { fichiers.delete(name); return null })
    fichiers.set(name, p)
  }
  return p
}

function load(name: Son, c: Ctx) {
  let p = buffers.get(name)
  if (!p) {
    p = fichier(name).then((b) => {
      if (!b) return null
      return new Promise<AudioBuffer>((ok, ko) => c.decodeAudioData(b.slice(0), ok, ko))
    }).catch(() => null)
    buffers.set(name, p)
    void p.then((buf) => {
      if (!buf) buffers.delete(name)
      else fichiers.delete(name)
    })
  }
  return p
}

/** Prépare des sons à l'avance pour qu'ils partent sans délai. */
export function precharger(...names: Son[]) {
  if (!sonsActives()) return
  names.forEach((n) => { if (!buffers.has(n)) void fichier(n) })
}

/** Joue un son (sans effet si les sons sont coupés ou si le navigateur ne sait pas). */
const last = new Map<Son, number>()
export function jouer(name: Son, volume = 0.9) {
  if (lecteurs || !sonsActives()) return
  // plusieurs maisons à l'écran (aperçus des widgets…) : un seul son, pas un écho
  const now = Date.now()
  if (now - (last.get(name) ?? 0) < 300) return
  last.set(name, now)
  const c = audio()
  if (!c) return
  laisserLaPlace()
  // Sur iPhone, demander la lecture dans le geste, avant d'attendre le fichier.
  if (c.state !== 'running') void c.resume().catch(() => undefined)
  void load(name, c).then((buf) => {
    if (!buf || c !== ctx) return
    try {
      const src = c.createBufferSource()
      const gain = c.createGain()
      gain.gain.value = volume
      src.buffer = buf
      src.connect(gain).connect(c.destination)
      src.start()
    } catch {
      /* pas de son, pas grave */
    }
  })
}

/** Une note de harpe, fabriquée sur place (aucun fichier) : le ciel de « La maison s'éveille ». `degre` : de la plus
 *  grave (0) à la plus aiguë, sur une gamme où tout sonne ensemble ; `dans` : dans combien de secondes. */
const GAMME = [293.66, 349.23, 392, 440, 523.25, 587.33, 698.46, 783.99, 880, 1046.5]
export function note(degre: number, dans = 0, volume = 0.14) {
  if (!sonsActives()) return
  const c = audio()
  if (!c) return
  laisserLaPlace()
  try {
    if (c.state !== 'running') void c.resume().catch(() => undefined)
    const t = c.currentTime + dans
    const f = GAMME[Math.max(0, Math.min(GAMME.length - 1, Math.round(degre)))]
    for (const [k, v] of [[1, 1], [2, 0.32], [3, 0.09]]) {
      const o = c.createOscillator()
      const g = c.createGain()
      o.type = 'sine'
      o.frequency.value = f * k
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(volume * v, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7 / k)
      o.connect(g).connect(c.destination)
      o.start(t)
      o.stop(t + 1.8 / k)
    }
  } catch {
    /* pas de son, pas grave */
  }
}

/** Un craquement de plus en plus net, puis deux notes quand le billet sort. */
export function sonBiscuit(etape: 1 | 2 | 3) {
  if (!sonsActives()) return
  const c = audio()
  if (!c) return
  laisserLaPlace()
  try {
    if (c.state !== 'running') void c.resume().catch(() => undefined)
    const taille = Math.floor(c.sampleRate * (etape === 3 ? 0.22 : 0.12))
    const buffer = c.createBuffer(1, taille, c.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < taille; i++) {
      const grain = Math.random() > 0.35 ? Math.random() * 2 - 1 : 0
      data[i] = grain * (1 - i / taille) ** 2 * (0.25 + 0.1 * etape)
    }
    const bruit = c.createBufferSource()
    bruit.buffer = buffer
    const filtre = c.createBiquadFilter()
    filtre.type = 'bandpass'
    filtre.frequency.value = [1500, 2100, 2600][etape - 1]
    filtre.Q.value = 1.4
    bruit.connect(filtre).connect(c.destination)
    bruit.start()
    if (etape !== 3) return
    for (const [i, freq] of [587.33, 880].entries()) {
      const note = c.createOscillator()
      const volume = c.createGain()
      const debut = c.currentTime + 0.06 + i * 0.09
      note.frequency.value = freq
      volume.gain.setValueAtTime(0.001, debut)
      volume.gain.exponentialRampToValueAtTime(0.075, debut + 0.02)
      volume.gain.exponentialRampToValueAtTime(0.0001, debut + 0.5)
      note.connect(volume).connect(c.destination)
      note.start(debut)
      note.stop(debut + 0.51)
    }
  } catch {
    /* le biscuit s'ouvre aussi sans audio */
  }
}

const GESTES: Record<string, Son> = { calin: 'geste-calin', bisou: 'geste-bisou', coeur: 'geste-coeur', courage: 'geste-courage', mot: 'geste-mot' }
/** Le son d'une attention (câlin, bisou, cœur, courage, petit mot). */
export const sonGeste = (kind: string): Son => GESTES[kind] ?? 'geste-coeur'

const CRIS: Record<string, Son> = { chat: 'chat', chien: 'chien', lapin: 'lapin', renard: 'renard', panda: 'panda', koala: 'koala', pingouin: 'pingouin', hibou: 'hibou' }
/** Le petit cri du compagnon, selon son espèce. */
export const sonCompagnon = (species: string | null | undefined): Son => CRIS[species ?? ''] ?? 'chat'

/**
 * Le petit « plop » du fil, fabriqué par le téléphone (pas de fichier) : il monte quand on envoie,
 * il descend, plus doux, quand un message arrive.
 */
export function bulle(sens: 'envoi' | 'arrive') {
  if (!sonsActives()) return
  const c = audio()
  if (!c) return
  laisserLaPlace()
  try {
    if (c.state !== 'running') void c.resume().catch(() => undefined)
    const t = c.currentTime + 0.01
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'sine'
    const [a, b] = sens === 'envoi' ? [420, 880] : [760, 520]
    o.frequency.setValueAtTime(a, t)
    o.frequency.exponentialRampToValueAtTime(b, t + 0.09)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(sens === 'envoi' ? 0.16 : 0.1, t + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
    o.connect(g).connect(c.destination)
    o.start(t)
    o.stop(t + 0.18)
  } catch {
    /* pas de son, pas grave */
  }
}

/** « Fiouu » : la photo qui s'envole vers les widgets (fabriqué par le téléphone, pas de fichier). */
export function envol() {
  if (!sonsActives()) return
  const c = audio()
  if (!c) return
  laisserLaPlace()
  try {
    if (c.state !== 'running') void c.resume().catch(() => undefined)
    const t = c.currentTime + 0.18 // après l'élan
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(260, t)
    o.frequency.exponentialRampToValueAtTime(1500, t + 0.42)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.06)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
    o.connect(g).connect(c.destination)
    o.start(t)
    o.stop(t + 0.52)
  } catch {
    /* pas de son, pas grave */
  }
}

/** Toc : un doigt sur une porte en bois, fabriqué sur place. */
export function toc(dans = 0, volume = 0.5) {
  if (!sonsActives()) return
  const c = audio()
  if (!c) return
  laisserLaPlace()
  try {
    if (c.state !== 'running') void c.resume().catch(() => undefined)
    const t = c.currentTime + dans
    for (const [f, v, d] of [[176, 1, 0.13], [312, 0.42, 0.07], [690, 0.16, 0.03]]) {
      const o = c.createOscillator()
      const g = c.createGain()
      o.type = 'triangle'
      o.frequency.setValueAtTime(f * 1.25, t)
      o.frequency.exponentialRampToValueAtTime(f, t + 0.03)
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(volume * v, t + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, t + d)
      o.connect(g).connect(c.destination)
      o.start(t)
      o.stop(t + d + 0.02)
    }
  } catch {
    /* pas de son, pas grave */
  }
}

// ───────── Les sons des boutons (Elisa, 27 déc.) ─────────
// haptic.ts les demande, au même endroit que les vibrations : chaque bouton a le sien sans rien ajouter dans les écrans.

/** On peut garder les câlins et le compagnon, et couper seulement les boutons (Compte, « Sons des boutons »). */
export function touchesActives() {
  try {
    return localStorage.getItem(PREF_TOUCHES) !== 'off'
  } catch {
    return true
  }
}
export function activerTouches(on: boolean) {
  try {
    localStorage.setItem(PREF_TOUCHES, on ? 'on' : 'off')
  } catch {
    /* tant pis : le réglage ne sera pas retenu */
  }
}

// Le micro enregistre, ou bébé s'endort avec un son doux : les boutons se taisent.
let silences = 0
export function taireLesTouches() {
  silences++
  let rendu = false
  return () => { if (!rendu) { rendu = true; silences-- } }
}

/** Les prises, prêtes à partir (`debut` : en secondes, là où le son commence vraiment). */
type Prete = { b: AudioBuffer; debut: number }
const fichiersTouches = new Map<Prise, Promise<ArrayBuffer | null>>()
const pretes = new Map<Prise, Prete>()
const enPreparation = new Map<Prise, Promise<Prete | null>>()
function fichierTouche(n: Prise) {
  let p = fichiersTouches.get(n)
  if (!p) {
    p = fetch(`./sons/boutons/${n}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .catch(() => { fichiersTouches.delete(n); return null })
    fichiersTouches.set(n, p)
  }
  return p
}
function preparer(n: Prise, c: Ctx) {
  let p = enPreparation.get(n)
  if (!p) {
    p = fichierTouche(n)
      .then((f) => (f ? new Promise<AudioBuffer>((ok, ko) => c.decodeAudioData(f.slice(0), ok, ko)) : null))
      .then((b) => {
        if (!b) return null
        const x = { b, debut: attaque(b.getChannelData(0)) / b.sampleRate }
        pretes.set(n, x)
        return x
      })
      .catch(() => null)
    enPreparation.set(n, p)
    void p.then((x) => { if (!x) enPreparation.delete(n) })
  }
  return p
}
/** Au lancement, une fois l'appli affichée : les huit petits fichiers (50 Ko), sans allumer la sortie audio. */
export function chargerTouches() {
  if (sonsActives() && touchesActives()) PRISES.forEach((n) => void fichierTouche(n))
}
/** Le doigt se pose : la sortie audio se réveille et les sons se préparent, pour partir quand il se lève. */
export function preparerTouches() {
  if (silences || lecteurs || !sonsActives() || !touchesActives()) return
  if (ctx && ctx.state !== 'suspended' && pretes.size === PRISES.length) return
  const c = audio()
  if (!c) return
  if (c.state === 'suspended') void c.resume().catch(() => undefined)
  PRISES.forEach((n) => { if (!pretes.has(n)) void preparer(n, c) })
}
let derniere: { t: number; rang: number; joue?: { gain: GainNode; src: AudioBufferSourceNode } } | null = null
let suite = { t: 0, n: 0 }
/** Un même geste : ce qui arrive juste après le toucher (ce que le bouton déclenche tout de suite). */
const GESTE_MS = 70

function couper() {
  const j = derniere?.joue
  const depuis = derniere ? performance.now() - derniere.t : 0
  derniere = null
  if (!j || !ctx) return
  try {
    // il n'a pas encore sonné (le même toucher en demande un plus parlant) : on ne l'entend pas du tout
    if (depuis < 12) return j.gain.disconnect()
    j.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.004)
    j.src.stop(ctx.currentTime + 0.03)
  } catch {
    /* déjà fini */
  }
}
/** Un son plus parlant part dans le même geste (un câlin, le « plop » d'un message) : celui du bouton s'efface. */
let place = 0
function laisserLaPlace() {
  const t = performance.now()
  place = t
  if (derniere && t - derniere.t < GESTE_MS) couper()
}

/** Le son d'un bouton. Dans un même geste, un seul : le plus parlant. */
export function touche(nom: Touche) {
  if (silences || lecteurs || !sonsActives() || !touchesActives()) return
  const t = performance.now()
  if (t - place < GESTE_MS) return
  // cinq articles cochés d'affilée ne font pas cinq fois la petite fanfare : après la première, une bulle qui monte la gamme
  if (nom === 'reussi') {
    if (t - suite.t < SUITE_MS) nom = 'pris'
    else suite = { t, n: 0 }
  }
  if (derniere && t - derniere.t < GESTE_MS) {
    if (RANG[nom] <= derniere.rang) return
    couper()
  }
  const c = audio()
  if (!c) return
  if (c.state !== 'running') void c.resume().catch(() => undefined)
  const { prise, hauteur, volume } = SONS[nom]
  let cran = 1
  if (nom === 'pris') {
    suite = { t, n: t - suite.t < SUITE_MS ? suite.n + 1 : 0 }
    cran = cranDeSuite(suite.n)
  }
  const celui: NonNullable<typeof derniere> = { t, rang: RANG[nom] }
  derniere = celui
  const partir = (x: Prete | null) => {
    // (il a pu être remplacé, ou arriver trop tard : un son en retard gêne plus qu'un silence)
    if (!x || c !== ctx || derniere !== celui || performance.now() - t > 250) return
    try {
      const src = c.createBufferSource()
      const gain = c.createGain()
      gain.gain.value = volume
      src.buffer = x.b
      src.playbackRate.value = hauteur * cran
      src.connect(gain).connect(c.destination)
      src.start(0, x.debut)
      celui.joue = { gain, src }
    } catch {
      /* pas de son, pas grave */
    }
  }
  const x = pretes.get(prise)
  if (x) partir(x)
  else void preparer(prise, c).then(partir)
}
