// Le travailleur qui lit les images, à côté de l'écran : l'appli reste fluide pendant qu'il cherche. L'image ne sort pas d'ici.
import * as ort from 'onnxruntime-web/wasm'
import { gunzipSync } from 'fflate'
import { lireMots, type Lettres, type Reseau } from './lettres'
import { moteurDici } from './outils'
import type { Vue } from './pixels'
import { lireVisage, type Tetes, type Visage } from './visage'

export type Demande = { n: number; vue: Vue } & ({ quoi: 'mots'; page: number } | { quoi: 'visage' } | { quoi: 'chauffe'; pour: 'mots' | 'visage' })

// ───── Les outils : l'écran les cherche (outils.ts), et les donne quand on les demande ─────
const voulus = new Map<string, { ok: (b: Uint8Array) => void; ko: (e: Error) => void }>()
const outil = (nom: string) => new Promise<Uint8Array>((ok, ko) => { voulus.set(nom, { ok, ko }); (self as unknown as Worker).postMessage({ outil: nom }) })

// ───── Le moteur ─────
let moteur: Promise<void> | undefined
const pret = () => (moteur ??= (async () => {
  const nom = moteurDici(), b = await outil(nom)
  ort.env.wasm.numThreads = 1
  ort.env.wasm.simd = nom === 'ort-wasm-simd.wasm'
  // le moteur veut une adresse : on lui en donne une, et on lui répond nous-mêmes avec le fichier déjà là
  const adresse = `https://lecteur.nidoo/${nom}`, vrai = self.fetch.bind(self)
  self.fetch = (u, o) => (String(u) === adresse ? Promise.resolve(new Response(b as BodyInit, { headers: { 'content-type': 'application/wasm' } })) : vrai(u, o))
  ort.env.wasm.wasmPaths = { [nom]: adresse }
})().catch((e) => { moteur = undefined; throw e }))
const reseaux = new Map<string, Promise<ort.InferenceSession>>()
function session(nom: string): Promise<ort.InferenceSession> {
  let s = reseaux.get(nom)
  if (!s) {
    s = pret().then(() => outil(nom)).then((b) => ort.InferenceSession.create(b, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }))
    reseaux.set(nom, s)
    s.catch(() => reseaux.delete(nom))
  }
  return s
}
const reseau = (nom: string) => async (x: Float32Array, forme: number[]) => {
  const s = await session(nom), r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, forme) })
  return r
}
const un = (nom: string): Reseau => async (x, forme) => { const r = await reseau(nom)(x, forme), o = Object.values(r)[0]; return { d: o.data as Float32Array, forme: [...o.dims] } }
const texte = async (nom: string) => new TextDecoder().decode(await outil(nom))

let lettres: Promise<Lettres> | undefined, tetes: Promise<Tetes> | undefined
self.onmessage = async (e: MessageEvent<Demande | { outil: string; donnees: ArrayBuffer | null }>) => {
  if ('outil' in e.data) {
    const v = voulus.get(e.data.outil)
    voulus.delete(e.data.outil)
    return void (e.data.donnees ? v?.ok(gunzipSync(new Uint8Array(e.data.donnees))) : v?.ko(new Error('reseau')))
  }
  const m = e.data, rendre = (r: unknown, t: Transferable[] = []) => (self as unknown as Worker).postMessage({ n: m.n, ...(r as object) }, t)
  try {
    if (m.quoi === 'chauffe') {
      // un moteur neuf est lent les premières fois : il s'échauffe à vide, avant qu'on lui donne une vraie image
      const vide = (...f: number[]) => new Float32Array(f.reduce((a, b) => a * b, 1))
      if (m.pour === 'visage') { await reseau('visages.onnx')(vide(1, 3, 640, 640), [1, 3, 640, 640]); for (let i = 0; i < 3; i++) await reseau('regard.onnx')(vide(1, 3, 224, 224), [1, 3, 224, 224]) }
      else { await reseau('lignes.onnx')(vide(1, 3, 640, 480), [1, 3, 640, 480]); for (let i = 0; i < 4; i++) await reseau('lettres.onnx')(vide(1, 3, 48, 320), [1, 3, 48, 320]) }
      rendre({})
    } else if (m.quoi === 'mots') {
      const o = await (lettres ??= texte('lettres.json').then((a) => ({ alphabet: JSON.parse(a) as string, lignes: un('lignes.onnx'), lettres: un('lettres.onnx') })).catch((x) => { lettres = undefined; throw x }))
      const r = await lireMots(o, m.vue, m.page)
      rendre({ mots: r.mots, vue: r.vue }, [r.vue.d.buffer as ArrayBuffer])
    } else {
      const t = await (tetes ??= texte('tetes.json').then((a) => JSON.parse(a) as Tetes).catch((x) => { tetes = undefined; throw x }))
      const trouver = reseau('visages.onnx')
      const v: Visage | null = await lireVisage({ tetes: t, regard: un('regard.onnx'), visages: async (x, f) => Object.fromEntries(Object.entries(await trouver(x, f)).map(([k, o]) => [k, o.data as Float32Array])) }, m.vue)
      rendre({ visage: v })
    }
  } catch (x) {
    console.error('lecture', x)
    rendre({ erreur: x instanceof Error && x.message === 'reseau' ? 'reseau' : 'indisponible' })
  }
}
