// Le travailleur qui lit les images, à côté de l'écran : l'appli reste fluide pendant qu'il cherche. Ses outils (le moteur et les petits
// réseaux) sont des fichiers de Nidoo, pris une seule fois puis gardés dans le téléphone ; l'image, elle, ne sort pas d'ici.
import * as ort from 'onnxruntime-web/wasm'
import { gunzipSync } from 'fflate'
import { lireMots, type Lettres, type Reseau } from './lettres'
import type { Vue } from './pixels'
import { lireVisage, type Tetes, type Visage } from './visage'

export type Demande = { n: number; adresses: string[]; vue: Vue } & ({ quoi: 'mots'; page: number } | { quoi: 'visage' })

// ───── Les outils, gardés dans le téléphone ─────
const VERSION = 'v1'
const ouvrir = () => new Promise<IDBDatabase>((ok, ko) => { const r = indexedDB.open('nidoo-lecteur', 1); r.onupgradeneeded = () => r.result.createObjectStore('outils'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error) })
const base = <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => ouvrir().then((b) => new Promise<T>((ok, ko) => { const q = f(b.transaction('outils', mode).objectStore('outils')); q.onsuccess = () => (b.close(), ok(q.result)); q.onerror = () => (b.close(), ko(q.error)) }))
async function outil(nom: string, adresses: string[]): Promise<Uint8Array> {
  const cle = `${VERSION}/${nom}`, garde = await base<ArrayBuffer | undefined>('readonly', (s) => s.get(cle)).catch(() => undefined)
  if (garde) return gunzipSync(new Uint8Array(garde))
  for (const a of adresses) {
    try {
      const r = await fetch(`${a}${nom}.bin`)
      if (!r.ok) continue
      const b = await r.arrayBuffer(), t = new Uint8Array(b)
      // (une appli qui n’a pas ce fichier répond par sa page d’accueil)
      if (t[0] !== 0x1f || t[1] !== 0x8b) continue
      const plein = gunzipSync(t)
      void base('readwrite', (s) => s.put(b, cle)).catch(() => undefined)
      return plein
    } catch { /* l'adresse suivante */ }
  }
  throw new Error('reseau')
}

// ───── Le moteur ─────
/** Un tout petit programme qui ne passe que là où le processeur sait compter par quatre (iOS 16.4 et plus). */
const PAR_QUATRE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 10, 30, 1, 28, 0, 65, 0, 253, 15, 253, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 253, 186, 1, 26, 11])
let moteur: Promise<void> | undefined
const pret = (adresses: string[]) => (moteur ??= (async () => {
  const nom = WebAssembly.validate(PAR_QUATRE) ? 'ort-wasm-simd.wasm' : 'ort-wasm.wasm', b = await outil(nom, adresses)
  ort.env.wasm.numThreads = 1
  ort.env.wasm.wasmPaths = { [nom]: URL.createObjectURL(new Blob([b as BlobPart], { type: 'application/wasm' })) }
})().catch((e) => { moteur = undefined; throw e }))
const reseaux = new Map<string, Promise<ort.InferenceSession>>()
function session(nom: string, adresses: string[]): Promise<ort.InferenceSession> {
  let s = reseaux.get(nom)
  if (!s) {
    s = pret(adresses).then(() => outil(nom, adresses)).then((b) => ort.InferenceSession.create(b, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }))
    reseaux.set(nom, s)
    s.catch(() => reseaux.delete(nom))
  }
  return s
}
const reseau = (nom: string, adresses: string[]) => async (x: Float32Array, forme: number[]) => {
  const s = await session(nom, adresses), r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, forme) })
  return r
}
const un = (nom: string, adresses: string[]): Reseau => async (x, forme) => { const r = await reseau(nom, adresses)(x, forme), o = Object.values(r)[0]; return { d: o.data as Float32Array, forme: [...o.dims] } }
const texte = async (nom: string, adresses: string[]) => new TextDecoder().decode(await outil(nom, adresses))

let lettres: Promise<Lettres> | undefined, tetes: Promise<Tetes> | undefined
self.onmessage = async (e: MessageEvent<Demande>) => {
  const m = e.data, rendre = (r: unknown, t: Transferable[] = []) => (self as unknown as Worker).postMessage({ n: m.n, ...(r as object) }, t)
  try {
    if (m.quoi === 'mots') {
      const o = await (lettres ??= texte('lettres.json', m.adresses).then((a) => ({ alphabet: JSON.parse(a) as string, lignes: un('lignes.onnx', m.adresses), lettres: un('lettres.onnx', m.adresses) })).catch((x) => { lettres = undefined; throw x }))
      const r = await lireMots(o, m.vue, m.page)
      rendre({ mots: r.mots, vue: r.vue }, [r.vue.d.buffer as ArrayBuffer])
    } else {
      const t = await (tetes ??= texte('tetes.json', m.adresses).then((a) => JSON.parse(a) as Tetes).catch((x) => { tetes = undefined; throw x }))
      const trouver = reseau('visages.onnx', m.adresses)
      const v: Visage | null = await lireVisage({ tetes: t, regard: un('regard.onnx', m.adresses), visages: async (x, f) => Object.fromEntries(Object.entries(await trouver(x, f)).map(([k, o]) => [k, o.data as Float32Array])) }, m.vue)
      rendre({ visage: v })
    }
  } catch (x) {
    console.error('lecture', x)
    rendre({ erreur: x instanceof Error && x.message === 'reseau' ? 'reseau' : 'indisponible' })
  }
}
