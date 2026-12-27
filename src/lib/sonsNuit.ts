// Le lecteur des sons doux des nuits du bébé (la liste et les études : src/lib/sonsDoux.ts).
//
// Deux lecteurs : celui de l'iPhone (ios/App/App/NidooNuit.swift) continue écran verrouillé ; sur le web et dans une appli
// installée avant lui, la page joue elle-même, tant qu'elle reste ouverte.
import { useSyncExternalStore } from 'react'
import { pont, pontSait } from './pont'
import { quandDiaporama, taireLesTouches } from './sons'
import { FONDU, MARGE, MINUTES, duree, sonNuit, volumeA, type IdSonNuit, type Minutes, type SonNuit } from './sonsDoux'

// ───── Ce qui joue ─────

export type Lecture = {
  id: IdSonNuit
  minutes: Minutes
  /** il se prépare (le fichier arrive) */
  charge: boolean
  pause: boolean
  /** quand il s'éteindra (en lecture), ou ce qu'il restait (en pause), en secondes */
  fin: number
  reste: number
}
let lecture: Lecture | null = null
const abonnes = new Set<() => void>()
/** Bébé s'endort avec un son doux : les boutons de toute l'appli se taisent jusqu'à la fin. */
let rendreLesTouches: (() => void) | null = null
function poser(l: Lecture | null) {
  lecture = l
  if (l && !l.pause) rendreLesTouches ??= taireLesTouches()
  else { rendreLesTouches?.(); rendreLesTouches = null }
  abonnes.forEach((f) => f())
}
/** Ce qu'il reste à jouer, en secondes. */
export const resteDe = (l: Lecture, maintenant = Date.now()) => (l.pause || l.charge ? l.reste : Math.max(0, (l.fin - maintenant) / 1000))

const PREF = 'nidoo.nuit.minutes'
export function minutesChoisies(): Minutes {
  try {
    const n = Number(localStorage.getItem(PREF))
    return (MINUTES as readonly number[]).includes(n) ? (n as Minutes) : 30
  } catch {
    return 30
  }
}

type Moteur = {
  jouer(s: SonNuit, secondes: number, encore: () => boolean): Promise<boolean>
  minuterie(secondes: number): void
  pause(): void
  reprendre(): Promise<boolean>
  arreter(): void
}

const adresse = (s: SonNuit) => `./sons/nuit/${s.id}.mp3`
async function octets(s: SonNuit) {
  const r = await fetch(adresse(s))
  if (!r.ok) throw new Error(String(r.status))
  return r.arrayBuffer()
}

// ───── Le lecteur de l'iPhone ─────

/** Le son continue-t-il quand l'écran se verrouille ? */
export const ecranVerrouille = () => pontSait('sonNuit')

function base64(b: ArrayBuffer) {
  const o = new Uint8Array(b)
  let s = ''
  for (let i = 0; i < o.length; i += 0x8000) s += String.fromCharCode(...o.subarray(i, i + 0x8000))
  return btoa(s)
}

type EtatNatif = { id: string; pause: boolean; reste: number }
/** Mis en pause depuis l'écran verrouillé, coupé par un appel, ou arrivé à sa fin : l'appli montre la même chose. */
function suivreNatif(e: EtatNatif) {
  const s = sonNuit(e.id)
  if (!s) {
    if (lecture && !lecture.charge) poser(null)
    return
  }
  if (lecture?.charge) return
  poser({ id: s.id, minutes: lecture?.minutes ?? minutesChoisies(), charge: false, pause: e.pause, reste: e.reste, fin: Date.now() + e.reste * 1000 })
}

const natif: Moteur = {
  async jouer(s, secondes, encore) {
    const donnees = base64(await octets(s))
    if (!encore()) return false
    await pont!.sonNuit({ action: 'jouer', id: s.id, titre: s.nom, donnees, debut: MARGE, duree: s.boucle, secondes, fondu: FONDU })
    return true
  },
  minuterie: (secondes) => void pont!.sonNuit({ action: 'minuterie', secondes }).catch(() => undefined),
  pause: () => void pont!.sonNuit({ action: 'pause' }).catch(() => undefined),
  reprendre: () => pont!.sonNuit({ action: 'reprendre' }).then((e) => !!e.id && !e.pause, () => false),
  arreter: () => void pont!.sonNuit({ action: 'arreter' }).catch(() => undefined),
}

// ───── Le lecteur de la page ─────

type SessionAudio = { type: string }
type Verrou = { release(): Promise<void> }
let ctx: AudioContext | null = null
let voix: { src: AudioBufferSourceNode; entree: GainNode; sortie: GainNode } | null = null
let verrou: Verrou | null = null
/** L'heure de la fin, à l'horloge du contexte audio : elle s'arrête avec lui. */
let finCtx = 0

/** Même avec le bouton silencieux de l'iPhone (Safari 16.4 et plus) : on a demandé ce son, exprès. */
function enLecture(oui: boolean) {
  const s = (navigator as unknown as { audioSession?: SessionAudio }).audioSession
  try {
    if (s) s.type = oui ? 'playback' : 'auto'
  } catch {
    /* pas de réglage : il suivra le bouton silencieux */
  }
  // sans le lecteur de l'iPhone, l'écran qui se verrouille coupe le son : il reste allumé (la feuille est déjà sombre)
  if (!oui) {
    void verrou?.release().catch(() => undefined)
    verrou = null
  } else if (!verrou) {
    const w = (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<Verrou> } }).wakeLock
    void w?.request('screen').then((v) => { if (lecture && !lecture.pause) verrou = v; else void v.release() }).catch(() => undefined)
  }
}

function taire(v: typeof voix, en: number) {
  if (!v || !ctx) return
  const t = ctx.currentTime
  v.entree.gain.cancelScheduledValues(t)
  v.entree.gain.setValueAtTime(v.entree.gain.value, t)
  v.entree.gain.linearRampToValueAtTime(0, t + en)
  v.src.stop(t + en + 0.05)
}

const page: Moteur = {
  async jouer(s, secondes, encore) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return false
    enLecture(true)
    if (!ctx) {
      const c = (ctx = new AC())
      // l'iPhone l'a coupé (écran verrouillé, appel) : on le montre en pause, un toucher le reprend
      c.onstatechange = () => {
        if (c !== ctx || c.state === 'running' || !lecture || lecture.pause || lecture.charge) return
        poser({ ...lecture, pause: true, reste: Math.max(1, finCtx - c.currentTime) })
      }
    }
    const c = ctx
    // demandé pendant le toucher, avant d'attendre le fichier : sinon l'iPhone refuse
    const pret = c.resume().catch(() => undefined)
    const brut = await octets(s)
    const son = await new Promise<AudioBuffer>((ok, ko) => void c.decodeAudioData(brut, ok, ko))
    await pret
    if (!encore() || c !== ctx) return false
    const src = c.createBufferSource(), entree = c.createGain(), sortie = c.createGain()
    src.buffer = son
    src.loop = true
    src.loopStart = MARGE
    src.loopEnd = MARGE + s.boucle
    entree.gain.setValueAtTime(0, c.currentTime)
    entree.gain.linearRampToValueAtTime(1, c.currentTime + 1.6)
    src.connect(entree).connect(sortie).connect(c.destination)
    src.start(0, MARGE)
    taire(voix, 0.8)
    const v = (voix = { src, entree, sortie })
    src.onended = () => {
      if (voix !== v) return
      voix = null
      if (lecture && !lecture.charge) fermer()
    }
    page.minuterie(secondes)
    return true
  },
  minuterie(secondes) {
    if (!ctx || !voix) return
    const t = ctx.currentTime, g = voix.sortie.gain
    finCtx = t + secondes
    g.cancelScheduledValues(t)
    g.setValueAtTime(g.value, t)
    g.linearRampToValueAtTime(volumeA(secondes), t + 0.6)
    if (secondes > FONDU + 1) g.setValueAtTime(1, finCtx - FONDU)
    g.linearRampToValueAtTime(0, finCtx)
    voix.src.stop(finCtx + 0.05)
  },
  pause() {
    void ctx?.suspend().catch(() => undefined)
    enLecture(false)
  },
  async reprendre() {
    if (!ctx || !voix) return false
    enLecture(true)
    await ctx.resume().catch(() => undefined)
    return ctx.state === 'running'
  },
  arreter() {
    const c = ctx, v = voix
    voix = null
    ctx = null
    enLecture(false)
    if (!c) return
    if (c.state !== 'running') return void c.close().catch(() => undefined)
    if (v) {
      const t = c.currentTime
      v.entree.gain.cancelScheduledValues(t)
      v.entree.gain.setValueAtTime(v.entree.gain.value, t)
      v.entree.gain.linearRampToValueAtTime(0, t + 0.5)
    }
    window.setTimeout(() => void c.close().catch(() => undefined), 700)
  },
}

const moteur = () => (ecranVerrouille() ? natif : page)

// ───── Ce que l'écran demande ─────

let tour = 0
let branche = false
function brancher() {
  if (branche) return
  branche = true
  // le diaporama a sa musique : le son doux lui laisse la place
  quandDiaporama(() => arreterNuit())
  if (ecranVerrouille()) {
    void pont!.addListener('sonNuit', suivreNatif)
    // l'appli rouverte pendant qu'un son joue : elle le retrouve
    void pont!.sonNuit({ action: 'etat' }).then((e) => { if (e.id) suivreNatif(e) }, () => undefined)
  }
}
function fermer() {
  if (moteur() === page) page.arreter()
  poser(null)
}

/** Joue un son (à la place de celui qui jouait). Rend faux s'il n'a pas pu partir. */
export async function jouerNuit(id: IdSonNuit): Promise<boolean> {
  const s = sonNuit(id)
  if (!s) return false
  brancher()
  const moi = ++tour
  const minutes = lecture?.minutes ?? minutesChoisies()
  const secondes = duree(lecture ? resteDe(lecture) : 0, minutes)
  poser({ id, minutes, charge: true, pause: false, reste: secondes, fin: 0 })
  const ok = await moteur().jouer(s, secondes, () => moi === tour).catch(() => false)
  if (moi !== tour) return true
  if (!ok) {
    moteur().arreter()
    poser(null)
    return false
  }
  poser({ id, minutes, charge: false, pause: false, reste: secondes, fin: Date.now() + secondes * 1000 })
  return true
}

export function arreterNuit() {
  if (!lecture) return
  tour++
  moteur().arreter()
  poser(null)
}

/** Pause, ou reprise là où on en était. */
export async function basculerNuit() {
  const l = lecture
  if (!l || l.charge) return
  if (!l.pause) {
    const reste = Math.max(1, resteDe(l))
    // noté avant de couper : la page ne prend pas sa propre pause pour celle de l'iPhone
    poser({ ...l, pause: true, reste })
    moteur().pause()
    return
  }
  if (await moteur().reprendre()) {
    if (lecture?.pause && lecture.id === l.id) poser({ ...lecture, pause: false, fin: Date.now() + lecture.reste * 1000 })
  } else {
    // coupé pour de bon (l'iPhone a repris le son) : on le relance pour ce qu'il restait
    void jouerNuit(l.id)
  }
}

/** Dans combien de temps il s'éteint : à partir de maintenant, et la prochaine fois aussi. */
export function choisirMinutes(m: Minutes) {
  try {
    localStorage.setItem(PREF, String(m))
  } catch {
    /* tant pis : 30 minutes la prochaine fois */
  }
  if (!lecture) return
  const secondes = m * 60
  poser({ ...lecture, minutes: m, reste: secondes, fin: Date.now() + secondes * 1000 })
  if (!lecture.charge) moteur().minuterie(secondes)
}

export function useSonNuit() {
  return useSyncExternalStore((f) => {
    brancher()
    abonnes.add(f)
    return () => abonnes.delete(f)
  }, () => lecture)
}
