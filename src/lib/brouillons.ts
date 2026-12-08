import type { ApercuLienPersonnalise } from './lienMedia'
// Les brouillons du fil (Elisa, 29 novembre : « une partie brouillon aussi dans le fil, quand on n'a pas fini
// d'écrire et qu'on peut écrire plus tard »). Une publication pas finie reste sur ce téléphone (IndexedDB : le texte,
// les photos et la vidéo, tels quels) ; on la retrouve en haut du fil, on la reprend, on la publie ou on la supprime.
// Rien ne part en ligne : un brouillon n'est vu que par la personne qui l'écrit.

export type Brouillon = {
  id: string
  famille: string
  membre: string
  at: number
  texte: string
  apercuLienMasque?: string | null
  apercuLien?: ApercuLienPersonnalise | null
  sticker?: string | null
  photos: Blob[]
  video?: Blob | null
  question?: string
}

const BASE = 'nidoo-brouillons'
const TABLE = 'brouillons'
const EVENEMENT = 'nidoo-brouillons'

function ouvrir(): Promise<IDBDatabase> {
  return new Promise((ok, ko) => {
    const r = indexedDB.open(BASE, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(TABLE, { keyPath: 'id' })
    r.onsuccess = () => ok(r.result)
    r.onerror = () => ko(r.error)
  })
}

async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await ouvrir()
  try {
    return await new Promise<T>((ok, ko) => {
      const transaction = db.transaction(TABLE, mode)
      const r = f(transaction.objectStore(TABLE))
      transaction.oncomplete = () => ok(r.result)
      transaction.onabort = () => ko(transaction.error)
      transaction.onerror = () => ko(transaction.error ?? r.error)
    })
  } finally {
    db.close()
  }
}

const prevenir = () => window.dispatchEvent(new Event(EVENEMENT))

/** Les brouillons de cette personne dans cette maison, le plus récent d'abord. */
export async function lireBrouillons(famille: string, membre: string): Promise<Brouillon[]> {
  try {
    const tous = (await tx('readonly', (s) => s.getAll())) as Brouillon[]
    return tous.filter((b) => !b.question && b.famille === famille && b.membre === membre).sort((a, b) => b.at - a.at)
  } catch {
    return []
  }
}

export const idBrouillonQuestion = (famille: string, membre: string) => `question:${famille}:${membre}`

export async function lireBrouillonQuestion(id: string, question: string): Promise<Brouillon | null> {
  try {
    const brouillon = (await tx('readonly', (s) => s.get(id))) as Brouillon | undefined
    return brouillon?.question === question ? brouillon : null
  } catch {
    return null
  }
}

/** Garde (ou met à jour) un brouillon ; false si le téléphone n'a pas pu. */
export async function garderBrouillon(b: Brouillon): Promise<boolean> {
  try {
    await tx('readwrite', (s) => s.put({ ...b, at: Date.now() }))
    prevenir()
    return true
  } catch {
    return false
  }
}

export async function effacerBrouillon(id: string): Promise<void> {
  try {
    await tx('readwrite', (s) => s.delete(id))
  } catch {
    /* déjà parti */
  }
  prevenir()
}

/** Prévient quand les brouillons changent (gardé, repris, supprimé). */
export function surBrouillons(f: () => void): () => void {
  window.addEventListener(EVENEMENT, f)
  return () => window.removeEventListener(EVENEMENT, f)
}

/** Une ligne pour le reconnaître : le début du texte, sinon ce qu'il contient. */
export function apercuBrouillon(b: Brouillon): string {
  const t = b.texte.trim().replace(/\s+/g, ' ')
  if (t) return t.length > 48 ? `${t.slice(0, 46).trimEnd()}…` : t
  if (b.video) return 'Une vidéo'
  if (b.photos.length > 1) return `${b.photos.length} photos`
  if (b.photos.length) return 'Une photo'
  if (b.sticker) return 'Un sticker'
  return 'Une publication'
}
