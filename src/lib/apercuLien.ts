// L'aperçu d'un lien partagé dans le Fil (Elisa, 9 déc. : « sur les vidéos TikTok, il n'y a pas d'aperçu ») : son
// titre, son auteur et sa vignette. C'est le serveur qui va les chercher (fonction lire-lien, mode « apercu ») : le
// téléphone ne contacte ni TikTok ni le site avant qu'on touche la carte. Chaque appareil garde ensuite l'aperçu,
// vignette réduite comprise, pour ne pas le redemander à chaque ouverture du Fil.
import { blobToDataUrl, compressImage } from './util'

/** Ce que rend le serveur. */
export type ApercuDistant = { titre: string; auteur: string; image: string | null; lien: string }
/** Ce que la carte affiche (la vignette déjà réduite). */
export type ApercuLien = { titre: string; auteur: string; image: string | null }

type Garde = { t: string; a: string; i: string | null; at: number } | { x: 1; at: number; /** aucun site à cette adresse */ n?: 1 }
const CLE = 'nidoo-apercus-liens'
const MAX = 60
const GARDE_MS = 30 * 86400000
const ECHEC_MS = 6 * 3600000 // une page illisible : on réessaie dans 6 h
const PASSAGER_MS = 10 * 60000 // le réseau, la limite : dans 10 min

/** Les plus récents d'abord, au plus `max`, sans ceux qui ont expiré. Pure : testée à part. */
export function elaguer(g: Record<string, Garde>, maintenant: number, max = MAX): Record<string, Garde> {
  const vivants = Object.entries(g).filter(([, v]) => v && typeof v.at === 'number' && maintenant - v.at < ('x' in v ? ECHEC_MS : GARDE_MS))
  vivants.sort((a, b) => b[1].at - a[1].at)
  return Object.fromEntries(vivants.slice(0, max))
}

// depuis le 23 déc., le serveur trouve une image à presque tous les sites (sinon leur logo) et reconnaît une adresse qui
// n'existe pas : ce qui avait échoué, ou n'avait pas d'image, se redemande une fois
const MIEUX_DEPUIS = Date.UTC(2026, 11, 23, 6, 58)
/** Pure : testée à part. */
export const aRedemander = (v: { at: number; x?: 1; i?: string | null }) => v.at < MIEUX_DEPUIS && ('x' in v || !v.i)

let memoire: Record<string, Garde> | null = null
function tout(): Record<string, Garde> {
  if (!memoire) {
    try {
      const gardes = JSON.parse(localStorage.getItem(CLE) || '{}') as Record<string, Garde>
      memoire = elaguer(Object.fromEntries(Object.entries(gardes).filter(([, v]) => v && !aRedemander(v))), Date.now())
    } catch {
      memoire = {}
    }
  }
  return memoire
}
function garder(url: string, v: Garde) {
  const m = elaguer({ ...tout(), [url]: v }, Date.now())
  memoire = m
  try {
    localStorage.setItem(CLE, JSON.stringify(m))
  } catch {
    // stockage plein ou refusé : l'aperçu reste en mémoire le temps de la visite
  }
}

/** undefined : jamais demandé (ou expiré) ; null : la page ne donne rien, pour l'instant. */
export function apercuGarde(url: string): ApercuLien | null | undefined {
  const v = tout()[url]
  if (!v || Date.now() - v.at >= ('x' in v ? ECHEC_MS : GARDE_MS)) return undefined
  return 'x' in v ? null : { titre: v.t, auteur: v.a, image: v.i }
}

/** Aucun site à cette adresse (une faute de frappe), d'après le serveur : la carte et le composeur le disent. */
export function siteIntrouvable(url: string): boolean {
  const v = tout()[url]
  return !!v && 'x' in v && v.n === 1 && Date.now() - v.at < ECHEC_MS
}

/** La vignette du serveur, réduite pour une carte de 68 px (x3) : ~15 Ko au lieu de ~150. */
async function vignette(src: string): Promise<string | null> {
  try {
    const blob = await (await fetch(src)).blob()
    const petite = await compressImage(blob, 360, 0.72)
    const url = await blobToDataUrl(petite)
    return url.startsWith('data:image/') && url.length < 120000 ? url : null
  } catch {
    return null
  }
}

// deux demandes à la fois au plus : un Fil plein de liens ne sature ni le téléphone ni le serveur
let actives = 0
const attente: (() => void)[] = []
function aTonTour<T>(f: () => Promise<T>): Promise<T> {
  return new Promise<T>((ok, ko) => {
    const go = () => {
      actives++
      f()
        .then(ok, ko)
        .finally(() => {
          actives--
          attente.shift()?.()
        })
    }
    if (actives < 2) go()
    else attente.push(go)
  })
}

const enCours = new Map<string, Promise<ApercuLien | null>>()
/** L'aperçu d'un lien : gardé sur l'appareil, sinon demandé au serveur (une seule fois, même si plusieurs cartes le montrent). */
export function chargerApercu(url: string, demander: (url: string) => Promise<ApercuDistant>): Promise<ApercuLien | null> {
  const g = apercuGarde(url)
  if (g !== undefined) return Promise.resolve(g)
  let p = enCours.get(url)
  if (!p) {
    p = aTonTour(async () => {
      try {
        const d = await demander(url)
        const image = d.image ? await vignette(d.image) : null
        if (!d.titre && !image) throw new Error('page')
        garder(url, { t: d.titre, a: d.auteur, i: image, at: Date.now() })
        return { titre: d.titre, auteur: d.auteur, image }
      } catch (e) {
        const raison = e instanceof Error ? e.message : ''
        // une panne passagère compte moins longtemps qu'une page qui ne dit rien
        const inconnu = raison === 'introuvable'
        garder(url, { x: 1, at: Date.now() - (inconnu || raison === 'page' || raison === 'lien' ? 0 : ECHEC_MS - PASSAGER_MS), ...(inconnu ? { n: 1 as const } : {}) })
        return null
      }
    }).finally(() => enCours.delete(url))
    enCours.set(url, p)
  }
  return p
}

/** Un titre de lien assez court pour une liste (une légende TikTok fait souvent trois phrases) : la première phrase, ou
 *  ce qui précède le premier émoji, sinon coupé sur un mot. Pure : testée à part. */
export function titreCourt(t: string, max = 80): string {
  const s = t.replace(/\s+/g, ' ').trim()
  if (s.length <= max) return s
  const avantEmoji = s.match(/^(.{15,}?)\s*\p{Extended_Pictographic}/u)?.[1]
  if (avantEmoji && avantEmoji.length <= max) return avantEmoji.trim()
  const phrase = s.slice(0, max + 1).match(/^(.{15,}?[.!?…])(\s|$)/)?.[1]
  if (phrase) return phrase
  const coupe = s.slice(0, max).replace(/\s+\S*$/, '').replace(/[\s,;:–-]+$/, '')
  return (coupe || s.slice(0, max)) + '…'
}

/** Une vignette d'aperçu qu'on peut garder comme photo d'un cadeau (JPEG, 220 000 caractères au plus). */
export const photoDApercu = (image: string | null | undefined) => (image && /^data:image\/jpeg;base64,/.test(image) && image.length <= 220000 ? image : null)
