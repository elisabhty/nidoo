// Lire un document ou une photo sans l'envoyer à personne : l'écran prépare l'image, un travailleur la lit (ouvrier.ts), et les règles de ce
// dossier disent ce qu'elle veut dire. Un PDF qui a du vrai texte se lit tel quel ; un PDF scanné se dessine, puis se lit comme une photo.
import type { EnvieLue } from '../envies'
import type { CoursLu } from '../cours'
import type { DocumentALire, EvenementLu } from '../lienImport'
import type { PhotoLue, RecetteDocumentLue, RecetteEcrite } from '../types'
import { lireEmploi } from './emploi'
import { lireEnvie } from './envie'
import { lireEvenement } from './evenement'
import type { Demande } from './ouvrier'
import type { Vue } from './pixels'
import { gardes, moteurDici, outil } from './outils'
import { photoDansPage } from './plat'
import { lireRecette } from './recette'
import type { Morceau } from './texte'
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
function demander(d: { quoi: 'mots'; page: number } | { quoi: 'visage' } | { quoi: 'chauffe'; pour: 'mots' | 'visage' }, vue: Vue): Promise<Rendu> {
  if (!ouvrier) {
    ouvrier = new Worker(new URL('./ouvrier.ts', import.meta.url), { type: 'module' })
    const lui = ouvrier
    ouvrier.onmessage = (e: MessageEvent<Rendu | { outil: string }>) => {
      // il lui faut un de ses outils
      if ('outil' in e.data) {
        const nom = e.data.outil
        return void outil(nom).then((b) => lui.postMessage({ outil: nom, donnees: b }, [b]), () => lui.postMessage({ outil: nom, donnees: null }))
      }
      const a = attentes.get(e.data.n)
      attentes.delete(e.data.n)
      seReposer()
      if (e.data.erreur !== undefined) a?.ko(new Error(e.data.erreur))
      else a?.ok(e.data)
    }
    // il est tombé (mémoire, vieux téléphone) : on le dit, et le prochain essai en prend un neuf
    ouvrier.onerror = () => {
      ouvrier?.terminate()
      ouvrier = undefined
      chauds = ''
      for (const a of attentes.values()) a.ko(new Error('indisponible'))
      attentes.clear()
    }
  }
  return new Promise((ok, ko) => {
    const n = ++tour, m: Demande = { ...d, n, vue }
    attentes.set(n, { ok, ko })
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
  i.src = donnees.startsWith('data:') ? donnees : `data:${type};base64,${donnees}`
  await i.decode().catch(() => { throw new Error('document') })
  const e = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight))
  return enPoints(i, Math.max(1, Math.round(i.naturalWidth * e)), Math.max(1, Math.round(i.naturalHeight * e)))
}

/** Un PDF : ses mots et leur place, s'il a du texte ; sinon ses pages, dessinées pour être lues. Quatre pages au plus. */
async function motsDuPdf(donnees: string): Promise<Morceau[]> {
  const pdf = await import('pdfjs-dist/legacy/build/pdf.min.js')
  const travail = (await import('pdfjs-dist/legacy/build/pdf.worker.min.js?url')).default
  pdf.GlobalWorkerOptions.workerSrc = travail
  const doc = await pdf.getDocument({ data: Uint8Array.from(atob(donnees), (c) => c.charCodeAt(0)), isEvalSupported: false }).promise.catch(() => { throw new Error('document') })
  const mots: Morceau[] = []
  try {
    for (let n = 1; n <= Math.min(4, doc.numPages); n++) {
      const page = await doc.getPage(n), v = page.getViewport({ scale: 2 }), ici: Morceau[] = []
      for (const m of (await page.getTextContent()).items) {
        if (!('str' in m) || !m.str.trim()) continue
        const [x, y] = v.convertToViewportPoint(m.transform[4], m.transform[5]), h = Math.hypot(m.transform[2], m.transform[3]) * 2
        const d = ici[ici.length - 1]
        // les morceaux qui se touchent, sur la même ligne, ne font qu'un
        if (d && Math.abs(d.y - (y - h * 0.35)) < h * 0.3 && x - (d.x + d.w) < h * 0.9 && x >= d.x + d.w - h * 0.5) { d.t += (x - (d.x + d.w) > h * 0.12 && !/\s$/.test(d.t) && !/^\s/.test(m.str) ? ' ' : '') + m.str; d.w = x + m.width * 2 - d.x }
        else ici.push({ t: m.str, x, y: y - h * 0.35, w: m.width * 2, h: h * 0.9, a: 0, page: n - 1 })
      }
      if (ici.reduce((s, m) => s + m.t.length, 0) > 40) mots.push(...ici)
      else {
        const vue = page.getViewport({ scale: Math.min(3, 1600 / Math.max(v.width / 2, v.height / 2)) }), c = document.createElement('canvas')
        c.width = Math.round(vue.width)
        c.height = Math.round(vue.height)
        await page.render({ canvasContext: c.getContext('2d')!, viewport: vue }).promise
        mots.push(...((await demander({ quoi: 'mots', page: n - 1 }, enPoints(c, c.width, c.height))).mots ?? []))
      }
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
  return lireEvenement(doc.fichier ? (await pose(1100, motsDe([doc.fichier]))).mots : doc.texte ?? '')
}
export async function lireEnvieIci(doc: DocumentALire): Promise<EnvieLue> {
  return lireEnvie(doc.fichier ? (await pose(1100, motsDe([doc.fichier]))).mots : doc.texte ?? '')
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
export async function lireEmploiIci(image: string): Promise<CoursLu[]> {
  const r = await pose(1100, demander({ quoi: 'mots', page: 0 }, await vueDe(image, 'image/jpeg', 1800))), l = lireEmploi(r.mots ?? [], r.vue)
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
export const lireBrut = { mots: async (image: string) => (await demander({ quoi: 'mots', page: 0 }, await vueDe(image, 'image/jpeg', 1800))).mots, visage: async (image: string) => (await demander({ quoi: 'visage' }, await vueDe(image, 'image/jpeg', 1024))).visage }
