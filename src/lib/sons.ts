// Les petits sons de la maison, générés avec ElevenLabs (public/sons/).
// Web Audio plutôt que <audio> : départ immédiat, plusieurs sons à la fois,
// et sur iPhone le mode silencieux les coupe, comme pour les autres apps, sauf si on a demandé le son (plus bas).

import { PRISES, RANG, SONS, SUITE_MS, attaque, cranDeSuite, type Prise, type Touche } from './touchesSons'

const PREF = 'nidoo.sons'
const PREF_TOUCHES = 'nidoo.sons-boutons'
const PREF_MUET = 'nidoo.sons-silencieux'

export type Son =
  | 'geste-calin' | 'geste-bisou' | 'geste-coeur' | 'geste-courage' | 'geste-mot'
  | 'chat' | 'chien' | 'lapin' | 'renard' | 'panda' | 'koala' | 'pingouin' | 'hibou'
  | 'croquettes' | 'oiseaux' | 'arrosage' | 'etoiles' | 'jouet' | 'avent'
  | 'choix' | 'maison-prete' | 'bienvenue'

type Ctx = AudioContext
let ctx: Ctx | null = null

// −20 dB pour tous les effets courts. Chaque lecteur applique ce gain une seule fois.
const GAIN_EFFETS = 0.1
// Sur le web, on adoucit aussi les aigus.
let coussin: { c: Ctx; entree: AudioNode } | null = null
function sortie(c: Ctx): AudioNode {
  if (coussin?.c === c) return coussin.entree
  const aigu = c.createBiquadFilter()
  aigu.type = 'highshelf'
  aigu.frequency.value = 2400
  aigu.gain.value = -9
  const bord = c.createBiquadFilter()
  bord.type = 'lowpass'
  bord.frequency.value = 6500
  bord.Q.value = 0
  aigu.connect(bord)
  const niveau = c.createGain()
  niveau.gain.value = GAIN_EFFETS
  bord.connect(niveau)
  niveau.connect(c.destination)
  coussin = { c, entree: aigu }
  return aigu
}

/** Chaque enregistrement ramené au même volume perçu, tout bas : avant, un choix ou un petit mot sonnait dix fois plus fort
 *  qu'un bisou. (Mesuré sur les fichiers, pondération A, après le coussin.) */
const NIVEAU: Partial<Record<Son, number>> = {
  'geste-coeur': 0.75, choix: 0.23, chien: 0.33, 'geste-mot': 0.34, chat: 0.45, hibou: 0.48, 'maison-prete': 0.51, pingouin: 0.6, koala: 0.69,
  etoiles: 0.77, renard: 0.85, 'geste-courage': 0.88,
}
/** Les sons fabriqués par le téléphone (notes, bulle, porte) et ceux des boutons, plus bas eux aussi. */
const DOUX = 0.6
const DOUX_TOUCHES = 0.65
/** Le son se pose au lieu de claquer : il monte en quelques millièmes de seconde. */
function poserLeSon(g: AudioParam, volume: number, t: number, monte: number) {
  g.setValueAtTime(0, t)
  g.linearRampToValueAtTime(volume, t + monte)
}
const fichiers = new Map<Son, Promise<ArrayBuffer | null>>()
const buffers = new Map<Son, Promise<AudioBuffer | null>>()
const lus = new Set<Son>()
let lecteurs = 0

// Dans la coque iPhone récente, AVAudioPlayer prend le relais de Web Audio pour les fichiers courts.
export type DemandeSonCourt =
  | { action: 'jouer'; fichier: string; volume: number; vitesse: number; silencieux: boolean; touche: boolean }
  | { action: 'arreter' | 'arreterTouche' }
let jouerNatif: ((o: DemandeSonCourt) => Promise<unknown>) | undefined
export function installerSonsNatifs(f: (o: DemandeSonCourt) => Promise<unknown>) { jouerNatif = f }
function demanderSonNatif(o: DemandeSonCourt) {
  if (!jouerNatif) return false
  void jouerNatif(o.action === 'jouer' ? { ...o, volume: o.volume * GAIN_EFFETS } : o).catch(() => undefined)
  return true
}

function fermerAudio() {
  demanderSonNatif({ action: 'arreter' })
  derniere = null
  const ancien = ctx
  ctx = null
  coussin = null
  // un son qu'elle était en train de lire peut ne jamais finir : on le relira avec la suivante (les fichiers sont gardés)
  for (const n of buffers.keys()) if (!lus.has(n)) buffers.delete(n)
  for (const n of enPreparation.keys()) if (!pretes.has(n)) enPreparation.delete(n)
  void ancien?.close().catch(() => undefined)
  reglerLaSession()
}

// ───────── Le mode silencieux de l'iPhone (Elisa, 29 déc. : « on n'a pas de son, même si j'active le son ») ─────────
// Sans rien demander, iOS range les petits sons d'une page avec ceux qui se taisent en mode silencieux : la sortie marche,
// son horloge avance, et on n'entend rien. Quelqu'un qui a touché « Activer les sons » les a demandés exprès : ils passent
// alors comme une vidéo. En échange, iOS met en pause la musique d'une autre appli : on ne le fait donc pas d'office, et
// Compte permet de revenir en arrière.
type SessionAudio = { type: string }
const session = () => (typeof navigator === 'undefined' ? undefined : (navigator as unknown as { audioSession?: SessionAudio }).audioSession)
/** Ce téléphone laisse-t-il choisir (iPhone, Safari 16.4 et plus) ? */
export const silencieuxAuChoix = () => !!jouerNatif || !!session()
export function memeEnSilencieux() {
  try {
    return (localStorage.getItem(PREF_MUET) ?? localStorage.getItem(PREF)) === 'on'
  } catch {
    return false
  }
}
export function passerLeSilencieux(on: boolean) {
  try {
    localStorage.setItem(PREF_MUET, on ? 'on' : 'off')
  } catch {
    /* tant pis : le réglage ne sera pas retenu */
  }
  fermerAudio()
}
let micros = 0
let nuit = false
/** Le micro d'abord (il est refusé quand la page dit « lecture »), puis les sons de la nuit, puis les petits sons demandés. */
function reglerLaSession(reveille = false) {
  const s = session()
  if (!s) return
  // (bébé s'endort avec un son doux de l'iPhone : on ne lui prend pas la place)
  const type = !micros && (nuit || (reveille && !silences && memeEnSilencieux())) ? 'playback' : 'auto'
  try {
    if (s.type !== type) s.type = type
  } catch {
    /* pas de réglage : ils suivront le mode silencieux */
  }
}
/** Les sons doux de la nuit, joués par la page : toujours, même en mode silencieux (src/lib/sonsNuit.ts). */
export function sessionDeNuit(oui: boolean) {
  nuit = oui
  reglerLaSession(ctx?.state === 'running')
}
/** Avant d'ouvrir le micro (dictée, vocal, vidéo). On rend la main quand il est refermé ; la sortie est neuve des deux côtés,
 *  sinon iOS laisse les petits sons dans le réglage « appel » du micro. */
export function prendreLeMicro() {
  micros++
  fermerAudio()
  let rendu = false
  return () => {
    if (rendu) return
    rendu = true
    micros--
    fermerAudio()
  }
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
  let rendu = false
  return () => { if (!rendu) { rendu = true; lecteurs-- } }
}

export function sonsActives() {
  try {
    return localStorage.getItem(PREF) !== 'off'
  } catch {
    return true
  }
}

// Le même réglage se voit à plusieurs endroits (l'accueil, Compte, l'arrivée) : ils changent ensemble.
const ecoutent = new Set<() => void>()
export const suivreSons = (f: () => void) => { ecoutent.add(f); return () => void ecoutent.delete(f) }

export function activerSons(on: boolean) {
  if (!on) { fermerAudio(); last.clear() }
  try {
    localStorage.setItem(PREF, on ? 'on' : 'off')
  } catch {
    /* tant pis : le réglage ne sera pas retenu */
  }
  ecoutent.forEach((f) => f())
}

// Avec un son sous chaque bouton, la sortie audio resterait allumée tout le temps : elle s'endort quand plus rien ne joue
// (le son le plus long fait 4 s), et le prochain toucher la réveille.
let sommeil: ReturnType<typeof setTimeout> | undefined
function bientotDormir() {
  clearTimeout(sommeil)
  sommeil = setTimeout(() => {
    if (ctx?.state === 'running') void ctx.suspend().catch(() => undefined)
    reglerLaSession()
  }, 30_000)
}

// Le son perdu (Elisa, 29 déc. : « j'ai plus de son ») : après un appel, Siri, l'appareil photo ou un passage dans une autre
// appli, iOS garde parfois la sortie « interrompue », ou « en marche » mais muette, et rien ne la réveille. On n'essaie pas :
// on la jette, et le prochain toucher en ouvre une neuve.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) fermerAudio() })
let guet: ReturnType<typeof setTimeout> | undefined
let guette: Ctx | null = null
function guetter(c: Ctx) {
  if (guet && guette === c) return
  clearTimeout(guet)
  guette = c
  const avant = c.currentTime
  guet = setTimeout(() => {
    guet = undefined
    // une seconde après un son, son horloge n'a pas bougé : elle est morte
    if (c === ctx && c.currentTime === avant) fermerAudio()
  }, 1000)
}

function audio(): Ctx | null {
  if (lecteurs || micros) return null
  bientotDormir()
  if (ctx && ['interrupted', 'closed'].includes(ctx.state as string)) fermerAudio()
  // (avant de la créer ou de la réveiller : c'est là qu'iOS choisit)
  reglerLaSession(true)
  if (ctx) { guetter(ctx); return ctx }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  try {
    ctx = new AC()
  } catch {
    return null
  }
  guetter(ctx)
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
      // (relu entre-temps par une autre sortie : on laisse le sien)
      if (!buf) { if (buffers.get(name) === p) buffers.delete(name) }
      else { lus.add(name); buffers.set(name, Promise.resolve(buf)); fichiers.delete(name) }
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
  if (lecteurs || micros || (jouerNatif && silences) || !sonsActives()) return
  // plusieurs maisons à l'écran (aperçus des widgets…) : un seul son, pas un écho
  const now = Date.now()
  if (now - (last.get(name) ?? 0) < 300) return
  last.set(name, now)
  laisserLaPlace()
  if (jouerNatif) {
    // Le son natif ne réveille pas la session WebKit ; les fichiers sont déjà dans la coque.
    demanderSonNatif({ action: 'jouer', fichier: name, volume: volume * (NIVEAU[name] ?? 1), vitesse: 1, silencieux: memeEnSilencieux(), touche: false })
    return
  }
  const c = audio()
  if (!c) return
  // Sur iPhone, demander la lecture dans le geste, avant d'attendre le fichier.
  if (c.state !== 'running') void c.resume().catch(() => undefined)
  void load(name, c).then((buf) => {
    if (!buf || c !== ctx) return
    try {
      const src = c.createBufferSource()
      const gain = c.createGain()
      poserLeSon(gain.gain, volume * (NIVEAU[name] ?? 1), c.currentTime, 0.015)
      src.buffer = buf
      src.connect(gain).connect(sortie(c))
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
      g.gain.linearRampToValueAtTime(volume * DOUX * v, t + 0.025)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7 / k)
      o.connect(g).connect(sortie(c))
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
      const grain = Math.random() > 0.35 ? (Math.random() * 2 - 1) * DOUX : 0
      data[i] = grain * (1 - i / taille) ** 2 * (0.25 + 0.1 * etape)
    }
    const bruit = c.createBufferSource()
    bruit.buffer = buffer
    const filtre = c.createBiquadFilter()
    filtre.type = 'bandpass'
    filtre.frequency.value = [1500, 2100, 2600][etape - 1]
    filtre.Q.value = 1.4
    bruit.connect(filtre).connect(sortie(c))
    bruit.start()
    if (etape !== 3) return
    for (const [i, freq] of [587.33, 880].entries()) {
      const note = c.createOscillator()
      const volume = c.createGain()
      const debut = c.currentTime + 0.06 + i * 0.09
      note.frequency.value = freq
      volume.gain.setValueAtTime(0.001, debut)
      volume.gain.exponentialRampToValueAtTime(0.075 * DOUX, debut + 0.02)
      volume.gain.exponentialRampToValueAtTime(0.0001, debut + 0.5)
      note.connect(volume).connect(sortie(c))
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
    g.gain.exponentialRampToValueAtTime((sens === 'envoi' ? 0.16 : 0.1) * DOUX, t + 0.025)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
    o.connect(g).connect(sortie(c))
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
    g.gain.exponentialRampToValueAtTime(0.12 * DOUX, t + 0.06)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
    o.connect(g).connect(sortie(c))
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
      g.gain.linearRampToValueAtTime(volume * DOUX * v, t + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, t + d)
      o.connect(g).connect(sortie(c))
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
  if (!on) couper()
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
  if (jouerNatif) { demanderSonNatif({ action: 'arreter' }); derniere = null }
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
    void p.then((x) => { if (!x && enPreparation.get(n) === p) enPreparation.delete(n) })
  }
  return p
}
/** Au lancement, une fois l'appli affichée : les huit petits fichiers (50 Ko), sans allumer la sortie audio. */
export function chargerTouches() {
  if (!jouerNatif && sonsActives() && touchesActives()) PRISES.forEach((n) => void fichierTouche(n))
}
/** Le doigt se pose : la sortie audio se réveille et les sons se préparent, pour partir quand il se lève. */
export function preparerTouches() {
  if (jouerNatif || silences || lecteurs || micros || !sonsActives() || !touchesActives()) return
  if (ctx && ctx.state === 'running' && pretes.size === PRISES.length) return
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
  if (jouerNatif) { demanderSonNatif({ action: 'arreterTouche' }); return }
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
  if (silences || lecteurs || micros || !sonsActives() || !touchesActives()) return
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
  const { prise, hauteur, volume } = SONS[nom]
  let cran = 1
  if (nom === 'pris') {
    suite = { t, n: t - suite.t < SUITE_MS ? suite.n + 1 : 0 }
    cran = cranDeSuite(suite.n)
  }
  const celui: NonNullable<typeof derniere> = { t, rang: RANG[nom] }
  if (jouerNatif) {
    derniere = celui
    demanderSonNatif({ action: 'jouer', fichier: `boutons/${prise}`, volume: volume * DOUX_TOUCHES, vitesse: hauteur * cran, silencieux: memeEnSilencieux(), touche: true })
    return
  }
  const c = audio()
  if (!c) return
  derniere = celui
  if (c.state !== 'running') void c.resume().catch(() => undefined)
  const partir = (x: Prete | null) => {
    // (il a pu être remplacé, ou arriver trop tard : un son en retard gêne plus qu'un silence)
    if (!x || c !== ctx || derniere !== celui || performance.now() - t > 250) return
    try {
      const src = c.createBufferSource()
      const gain = c.createGain()
      poserLeSon(gain.gain, volume * DOUX_TOUCHES, c.currentTime, 0.006)
      src.buffer = x.b
      src.playbackRate.value = hauteur * cran
      src.connect(gain).connect(sortie(c))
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
