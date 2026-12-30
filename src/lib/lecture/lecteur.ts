// Lire un document ou une photo sans l'envoyer à personne : l'écran prépare l'image, un travailleur la lit (ouvrier.ts), et les règles de ce
// dossier disent ce qu'elle veut dire. Un PDF qui a du vrai texte se lit tel quel ; un PDF scanné se dessine, puis se lit comme une photo.
import type { EnvieLue } from '../envies'
import type { CoursLu } from '../cours'
import type { DocumentALire, EvenementLu } from '../lienImport'
import type { PhotoLue, RecetteDocumentLue, RecetteEcrite } from '../types'
import { lireTicket } from '../ticket'
import { todayKey } from '../util'
import { devise } from '../devise'
import { langueDite } from '../../langues/dates'
import type { LangueTicket } from '../ticketLangues'
import { pagesDeDepense } from './pdfDepense'
import { lireEmploi } from './emploi'
import { lireEnvie } from './envie'
import { lireEvenement } from './evenement'
import type { Demande } from './ouvrier'
import type { Vue } from './pixels'
import { gardes, moteurDici, outil } from './outils'
import { photoDansPage } from './plat'
import { lireRecette } from './recette'
import { rangees, redresser, type Morceau } from './texte'
import type { Visage } from './visage'

type Rendu = { n: number; mots?: Morceau[]; vue?: Vue; visage?: Visage | null; erreur?: string }
let ouvrier: Worker | undefined, tour = 0, repos = 0
/** Les réseaux prennent de la mémoire : une minute et demie sans rien à lire, et le travailleur s'en va. */
function seReposer() {
  window.clearTimeout(repos)
  repos = window.setTimeout(() => {
    if (attentes.size) return seReposer()
    ouvrier?.terminate()
    ouvrier = undefined
    chauds = ''
  }, 90_000)
}
const attentes = new Map<number, { ok: (r: Rendu) => void; ko: (e: Error) => void }>()
/** Il est tombé (mémoire, vieux téléphone), ou ne répond plus : on le dit, et le prochain essai en prend un neuf. */
function abandonner() {
  window.clearTimeout(garde)
  ouvrier?.terminate()
  ouvrier = undefined
  chauds = ''
  for (const a of attentes.values()) a.ko(new Error('indisponible'))
  attentes.clear()
}
/** Une minute et demie sans aucun signe de lui pendant qu'on l'attend : Mochi ne cherche pas pour toujours (28 déc.). */
let garde = 0, enChemin = 0
function surveiller() {
  window.clearTimeout(garde)
  garde = window.setTimeout(() => { if (attentes.size && !enChemin) abandonner(); else if (attentes.size) surveiller() }, 90_000)
}
function demander(d: { quoi: 'mots'; page: number } | { quoi: 'visage' } | { quoi: 'chauffe'; pour: 'mots' | 'visage' }, vue: Vue): Promise<Rendu> {
  if (!ouvrier) {
    ouvrier = new Worker(new URL('./ouvrier.ts', import.meta.url), { type: 'module' })
    const lui = ouvrier
    ouvrier.onmessage = (e: MessageEvent<Rendu | { outil: string }>) => {
      // il lui faut un de ses outils
      if ('outil' in e.data) {
        const nom = e.data.outil
        // (le temps qu'il arrive, l'ouvrier attend avec nous)
        enChemin++
        return void outil(nom).then((b) => lui.postMessage({ outil: nom, donnees: b }, [b]), () => lui.postMessage({ outil: nom, donnees: null })).finally(() => { enChemin--; surveiller() })
      }
      const a = attentes.get(e.data.n)
      attentes.delete(e.data.n)
      surveiller()
      seReposer()
      if (e.data.erreur !== undefined) a?.ko(new Error(e.data.erreur))
      else a?.ok(e.data)
    }
    ouvrier.onerror = abandonner
  }
  return new Promise((ok, ko) => {
    const n = ++tour, m: Demande = { ...d, n, vue }
    attentes.set(n, { ok, ko })
    surveiller()
    ouvrier!.postMessage(m, [vue.d.buffer as ArrayBuffer])
  })
}

const OUTILS = { mots: ['lignes.onnx', 'lettres.onnx', 'lettres.json'], visage: ['visages.onnx', 'regard.onnx', 'tetes.json'] }
let chauds = ''
/** Se préparer pendant qu'on choisit sa photo : la lecture est alors presque immédiate. `aussiPrendre` : aller chercher les outils s'ils ne
 *  sont pas encore dans le téléphone (10 Mo, une seule fois) ; sinon, on ne fait rien de plus que s'échauffer. */
export async function sePreparer(pour: 'mots' | 'visage', aussiPrendre = false): Promise<void> {
  if (chauds.includes(pour) || (!aussiPrendre && !(await gardes([moteurDici(), ...OUTILS[pour]])))) return
  chauds += pour
  await demander({ quoi: 'chauffe', pour }, { w: 0, h: 0, d: new Uint8ClampedArray(0) }).catch(() => { chauds = chauds.replace(pour, '') })
}

function enPoints(source: CanvasImageSource, w: number, h: number): Vue {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) throw new Error('document')
  g.fillStyle = '#fff'
  g.fillRect(0, 0, w, h)
  g.drawImage(source, 0, 0, w, h)
  const d = g.getImageData(0, 0, w, h).data
  c.width = c.height = 0
  return { w, h, d }
}
/** Une image (data: ou base64) en points, réduite à `max` de grand côté. */
async function vueDe(donnees: string, type: string, max: number): Promise<Vue> {
  const i = new Image()
  i.src = /^(?:data|blob):/.test(donnees) ? donnees : `data:${type};base64,${donnees}`
  await i.decode().catch(() => { throw new Error('document') })
  const e = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight))
  return enPoints(i, Math.max(1, Math.round(i.naturalWidth * e)), Math.max(1, Math.round(i.naturalHeight * e)))
}

/** Quatre pages au plus ; pour une dépense, les deux dernières aussi : le total d'une longue facture y est (28 déc. : sur dix pages, on
 *  ne le trouvait pas). */
export const pagesALire = (combien: number, fin = false): number[] => {
  const l = Array.from({ length: Math.min(4, combien) }, (_, i) => i + 1)
  return fin ? [...new Set([...l, ...[combien - 1, combien].filter((n) => n > 4)])] : l
}
/** Un PDF : ses mots et leur place, s'il a du texte ; sinon ses pages, dessinées pour être lues. */
async function ouvrirPdf(donnees: string) {
  const pdf = await import('pdfjs-dist/legacy/build/pdf.min.js')
  const travail = (await import('pdfjs-dist/legacy/build/pdf.worker.min.js?url')).default
  pdf.GlobalWorkerOptions.workerSrc = travail
  return pdf.getDocument({ data: Uint8Array.from(atob(donnees), (c) => c.charCodeAt(0)), isEvalSupported: false }).promise.catch((e: Error) => { throw new Error(e?.name === 'PasswordException' ? 'verrou' : 'document') })
}
async function motsDuPdf(donnees: string): Promise<Morceau[]>
async function motsDuPdf(donnees: string, texteSeul: boolean, fin?: boolean): Promise<Morceau[] | null>
async function motsDuPdf(donnees: string, texteSeul = false, fin = false): Promise<Morceau[] | null> {
  const doc = await ouvrirPdf(donnees)
  const mots: Morceau[] = []
  const texte = async (n: number): Promise<Morceau[] | null> => {
    const page = await doc.getPage(n), v = page.getViewport({ scale: 2 }), ici: Morceau[] = []
    let ecarte = false
    for (const m of (await page.getTextContent()).items) {
      if (!('str' in m) || !m.str.trim()) continue
      const [x, y] = v.convertToViewportPoint(m.transform[4], m.transform[5]), h = Math.hypot(m.transform[2], m.transform[3]) * 2
      // « H Ô T E L », « D U » : des lettres écartées pour faire joli, pas des mots
      ecarte = /^(?:\S ){2,}\S$/.test(m.str.trim()) || (ecarte && /^\S(?: \S)?$/.test(m.str.trim()))
      const str = ecarte ? m.str.replace(/ /g, '') : m.str, d = ici[ici.length - 1]
      // les morceaux qui se touchent, sur la même ligne, ne font qu'un
      if (d && Math.abs(d.y - (y - h * 0.35)) < h * 0.3 && x - (d.x + d.w) < h * 0.9 && x >= d.x + d.w - h * 0.5) { d.t += (x - (d.x + d.w) > h * 0.12 && !/\s$/.test(d.t) && !/^\s/.test(str) ? ' ' : '') + str; d.w = x + m.width * 2 - d.x }
      else ici.push({ t: str, x, y: y - h * 0.35, w: m.width * 2, h: h * 0.9, a: 0, page: n - 1, vrai: true })
    }
    const ecrit = ici.map((m) => m.t).join(' ')
    // Une page de total peut ne contenir que quelques mots : ne pas les confondre avec un simple numéro de page.
    return ici.reduce((s, m) => s + m.t.length, 0) > 40 || (fin && /\b(?:total|ttc|solde|amount due|a payer)\b/i.test(ecrit) && /\d/.test(ecrit)) ? ici : null
  }
  const image = async (n: number): Promise<Morceau[]> => {
    const page = await doc.getPage(n), v = page.getViewport({ scale: 1 }), vue = page.getViewport({ scale: Math.min(3, 1600 / Math.max(v.width, v.height)) }), c = document.createElement('canvas')
    c.width = Math.round(vue.width)
    c.height = Math.round(vue.height)
    try {
      await page.render({ canvasContext: c.getContext('2d')!, viewport: vue }).promise
      return (await demander({ quoi: 'mots', page: n - 1 }, enPoints(c, c.width, c.height))).mots ?? []
    } finally { c.width = c.height = 0 }
  }
  try {
    if (fin) return await pagesDeDepense(doc.numPages, pagesALire(doc.numPages, true), texteSeul, texte, image, (m) => {
      const lu = lireTicket(m, todayKey(), langueDite() as LangueTicket, devise())
      return lu.total !== null && lu.sur
    })
    for (const n of pagesALire(doc.numPages, false)) {
      const ici = await texte(n)
      if (ici) mots.push(...ici)
      else if (texteSeul) return null
      else mots.push(...await image(n))
    }
  } finally {
    void doc.destroy()
  }
  return mots
}

type Fichier = { type: string; donnees: string }
async function motsDe(fichiers: readonly Fichier[]): Promise<{ mots: Morceau[]; vues: (Vue | null)[] }> {
  const mots: Morceau[] = [], vues: (Vue | null)[] = []
  for (const f of fichiers) {
    const p = vues.length
    if (f.type === 'application/pdf') {
      const l = await motsDuPdf(f.donnees), n = Math.max(0, ...l.map((m) => (m.page ?? 0) + 1))
      mots.push(...l.map((m) => ({ ...m, page: (m.page ?? 0) + p })))
      for (let i = 0; i < Math.max(1, n); i++) vues.push(null)
    } else {
      const r = await demander({ quoi: 'mots', page: p }, await vueDe(f.donnees, f.type, 1800))
      mots.push(...(r.mots ?? []))
      vues.push(r.vue ?? null)
    }
  }
  return { mots, vues }
}

/** Une lecture finie en un clin d'œil laisse quand même à Mochi le temps de regarder : l'écran ne clignote pas. */
async function pose<T>(ms: number, p: Promise<T>): Promise<T> {
  const [r] = await Promise.all([p, new Promise((ok) => setTimeout(ok, ms))])
  return r
}

export async function lireEvenementIci(doc: DocumentALire): Promise<EvenementLu> {
  // (la photo d'une affiche dont le QR code contient l'événement : lui le dit sans se tromper)
  if (doc.texte?.includes('BEGIN:VEVENT')) return pose(700, Promise.resolve(lireEvenement(doc.texte)))
  return lireEvenement(doc.fichier ? (await pose(1100, motsDe([doc.fichier]))).mots : doc.texte ?? '')
}
/** Tout le texte d'un document, ligne par ligne (le calendrier d'une école : src/lib/lirePeriodes.ts). */
export async function lireTexteIci(f: Fichier): Promise<string> {
  const { mots } = await pose(700, motsDe([f]))
  return rangees(redresser(mots)).map((l) => l.map((m) => m.t).join('  ')).join('\n')
}
export async function lireEnvieIci(doc: DocumentALire): Promise<EnvieLue> {
  return lireEnvie(doc.fichier ? (await pose(1100, motsDe([doc.fichier]))).mots : doc.texte ?? '')
}
/** Un ticket ou une facture pour le budget : ses mots (src/lib/ticket.ts en fait le total), et une petite vue pour relire à côté. Un PDF reçu
 *  par e-mail a son vrai texte : on le prend tel quel, sans le deviner sur une image. `null` : ce PDF n'a que des images. */
export async function lireDepenseIci(fichiers: readonly Fichier[], texteSeul = false): Promise<{ mots: Morceau[]; vue: string | null } | null> {
  const f = fichiers[0]
  if (f?.type === 'application/pdf') {
    const [r, vue] = await pose(1100, Promise.all([motsDuPdf(f.donnees, texteSeul, true), vueDuPdf(f.donnees)]))
    return r && { mots: r, vue }
  }
  const { mots } = await pose(1100, motsDe(fichiers))
  return { mots, vue: f ? await petiteVue(f) : null }
}
const COTE = 520
function enVue(source: CanvasImageSource, w: number, h: number): string {
  const e = Math.min(1, COTE / w), c = document.createElement('canvas')
  c.width = Math.round(w * e)
  c.height = Math.min(1400, Math.round(h * e))
  const g = c.getContext('2d')
  if (!g) return ''
  g.fillStyle = '#fff'
  g.fillRect(0, 0, c.width, c.height)
  g.drawImage(source, 0, 0, c.width, Math.round(h * e))
  return c.toDataURL('image/jpeg', 0.7)
}
async function petiteVue(f: Fichier): Promise<string | null> {
  const i = new Image()
  i.src = `data:${f.type};base64,${f.donnees}`
  return i.decode().then(() => enVue(i, i.naturalWidth, i.naturalHeight) || null, () => null)
}
/** La première page, dessinée en petit. */
async function vueDuPdf(donnees: string): Promise<string | null> {
  const doc = await ouvrirPdf(donnees).catch(() => null)
  if (!doc) return null
  try {
    const page = await doc.getPage(1), vue = page.getViewport({ scale: Math.min(2, COTE / page.getViewport({ scale: 1 }).width) }), c = document.createElement('canvas')
    c.width = Math.round(vue.width)
    c.height = Math.round(vue.height)
    await page.render({ canvasContext: c.getContext('2d')!, viewport: vue }).promise
    return enVue(c, c.width, c.height) || null
  } catch {
    return null
  } finally {
    void doc.destroy()
  }
}
/** Les photos d'un diaporama TikTok : ce qui est écrit dessus, photo par photo, de haut en bas. Trois à la fois, dix au plus ; une photo
 *  qui ne vient pas ne dit rien, les autres suivent. Rien ne quitte le téléphone. */
export async function lirePhotosLien(adresses: readonly string[]): Promise<string[]> {
  const l = adresses.slice(0, 10), textes: string[] = l.map(() => ''), venues = l.map(async (u) => {
    const c = new AbortController(), t = window.setTimeout(() => c.abort(), 12000)
    try {
      const r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: c.signal })
      if (!r.ok || !/^image\//i.test(r.headers.get('content-type') ?? '')) return null
      const b = await r.blob(), d = URL.createObjectURL(b)
      // (assez grand pour un petit texte blanc, assez petit pour aller vite)
      try { return await vueDe(d, b.type, 1440) } finally { URL.revokeObjectURL(d) }
    } catch { return null } finally { window.clearTimeout(t) }
  })
  for (const [i, v] of venues.entries()) {
    const vue = await v
    if (!vue) continue
    try { textes[i] = enLignes((await demander({ quoi: 'mots', page: 0 }, vue)).mots ?? []) } catch (e) { if (e instanceof Error && e.message === 'indisponible') break }
  }
  return textes
}
/** Les morceaux lus, remis en lignes : ce qui est à la même hauteur se suit. */
function enLignes(mots: Morceau[]): string {
  const l: Morceau[][] = []
  for (const m of [...mots].filter((x) => x.t.trim()).sort((a, b) => a.y - b.y)) { const d = l[l.length - 1]; if (d && Math.abs(d[0].y - m.y) < Math.min(d[0].h, m.h) * 0.5) d.push(m); else l.push([m]) }
  return l.map((x) => x.sort((a, b) => a.x - b.x).map((m) => m.t.trim()).join(' ')).join('\n')
}

export async function lireRecetteIci(fichiers: readonly Fichier[]): Promise<RecetteDocumentLue> {
  const { mots, vues } = await pose(1100, motsDe(fichiers)), recette = lireRecette(mots)
  if (!recette) throw new Error('pas-assez')
  return { recette, plat: photoDansPage(vues, mots) }
}
export function lireRecetteTexte(texte: string): RecetteEcrite {
  const r = lireRecette(texte)
  if (!r) throw new Error('pas-assez')
  return r
}
async function emploiDuPdf(donnees: string): Promise<Pick<Rendu, 'mots' | 'vue'>> {
  const mots = (await motsDuPdf(donnees, true))?.filter((m) => !m.page), doc = await ouvrirPdf(donnees)
  try {
    const page = await doc.getPage(1), un = page.getViewport({ scale: 1 }), vue = page.getViewport({ scale: mots ? 2 : Math.min(3, 1800 / Math.max(un.width, un.height)) }), c = document.createElement('canvas')
    c.width = Math.round(vue.width)
    c.height = Math.round(vue.height)
    await page.render({ canvasContext: c.getContext('2d')!, viewport: vue }).promise
    const points = enPoints(c, c.width, c.height)
    return mots ? { mots, vue: points } : await demander({ quoi: 'mots', page: 0 }, points)
  } finally {
    void doc.destroy()
  }
}
export async function lireEmploiIci(image: string): Promise<CoursLu[]> {
  // (Pronote donne aussi un PDF : ses mots sont écrits dedans, et la page dessinée dit où s'arrête chaque cours)
  const pdf = /^data:application\/pdf[^,]*,/.exec(image), r = await pose<Pick<Rendu, 'mots' | 'vue'>>(1100, pdf ? emploiDuPdf(image.slice(pdf[0].length)) : demander({ quoi: 'mots', page: 0 }, await vueDe(image, 'image/jpeg', 1800))), l = lireEmploi(r.mots ?? [], r.vue)
  if (l.length < 2) throw new Error('pas-emploi')
  return l
}
export async function lirePhotoIci(image: string): Promise<PhotoLue> {
  const { visage } = await pose(2200, demander({ quoi: 'visage' }, await vueDe(image, 'image/jpeg', 1024)))
  if (!visage) throw new Error('visage')
  const { sur: _, ...r } = visage
  return r
}
/** Pour les essais : ce que le lecteur a vu, avant les règles. */
export const lireBrut = { tous: async (f: Fichier) => (await motsDe([f])).mots, mots: async (image: string) => (await demander({ quoi: 'mots', page: 0 }, await vueDe(image, 'image/jpeg', 1800))).mots, visage: async (image: string) => (await demander({ quoi: 'visage' }, await vueDe(image, 'image/jpeg', 1024))).visage }
