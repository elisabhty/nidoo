// L'atelier (Elisa, 27 déc. : « quand je suis arrivée pour la première fois, elle a mis du temps à charger et est moins
// fluide »). La première fois, la tenue de chacun se coud et sa figurine se découpe : quelques secondes de calcul, qui se
// faisaient dans l'écran, entre deux touchers. Elles se font maintenant à côté (atelier.worker.ts), une à la fois, la plus
// attendue d'abord. Un iPhone trop vieux pour ça, ou un atelier qui tombe : la page le fait elle-même, comme avant.
import type { Commande, Demande, Livraison, Reponse } from './atelier.worker'
import { atelier, cleHabille } from './habille'
import type { Look } from './look'
import { decoupe } from './marionnettes'

type Attente = { c: Commande; /** la plus petite passe d'abord */ rang: number; ok: (l: Livraison) => void; ko: () => void }
/** Au-delà, il est tombé sans le dire (iOS reprend sa mémoire). */
const TROP_LONG = 15_000
/** Plus rien à faire depuis ce temps : il ferme, et rend sa mémoire. */
const FERMETURE = 8_000

let ouvrier: Worker | null = null
let enCours: Attente | null = null
let garde = 0
/** Tombé deux fois : on ne lui confie plus rien. */
let chutes = 0
const file: Attente[] = []

function fermer() {
  window.clearTimeout(garde)
  ouvrier?.terminate()
  ouvrier = null
}
function tomber() {
  chutes++
  fermer()
  const a = enCours
  enCours = null
  a?.ko()
  if (chutes >= 2) file.splice(0).forEach((x) => x.ko())
  else suivante()
}
function suivante() {
  window.clearTimeout(garde)
  if (enCours) return
  // (celle qu'on attend devant la glace d'abord, même demandée la dernière : trois touchers de suite, et c'est le troisième qu'on voit)
  const rang = (x: Attente) => (x.c.echelle === undefined && atelier.voulue && cleHabille(x.c.look) === atelier.voulue ? -1 : x.rang)
  const a = file.sort((x, y) => rang(x) - rang(y) || x.c.n - y.c.n).shift()
  if (!a) {
    // (devant la glace, il reste ouvert : au prochain toucher, il a déjà tout sous la main)
    const partir = () => { if (atelier.voulue !== undefined) garde = window.setTimeout(partir, FERMETURE); else fermer() }
    garde = window.setTimeout(partir, FERMETURE)
    return
  }
  enCours = a
  try {
    if (!ouvrier) {
      const lui = new Worker(new URL('./atelier.worker.ts', import.meta.url), { type: 'module' })
      ouvrier = lui
      ouvrier.onmessage = (e: MessageEvent<Livraison | Demande>) => {
        // il lui faut une image : la page la lit, et la lui donne
        if ('image' in e.data) {
          const { image } = e.data
          const donner = (donnees: Blob | null) => lui.postMessage({ image, donnees } satisfies Reponse)
          return void fetch(image).then(async (r) => donner(r.ok || r.status === 0 ? await r.blob() : null)).catch(() => donner(null))
        }
        if (e.data.n !== enCours?.c.n) return
        const fini = enCours
        enCours = null
        if (e.data.rate) fini.ko()
        else fini.ok(e.data)
        suivante()
      }
      ouvrier.onerror = tomber
    }
    garde = window.setTimeout(tomber, TROP_LONG)
    ouvrier.postMessage(a.c)
  } catch {
    tomber()
  }
}
let n = 0
const confier = (look: Look, rang: number, echelle?: number, avance?: boolean) =>
  new Promise<Livraison>((ok, ko) => {
    if (chutes >= 2) return ko(new Error('atelier'))
    file.push({ c: { n: ++n, look, echelle, avance }, rang, ok, ko: () => ko(new Error('atelier')) })
    suivante()
  })

export function ouvrirAtelier() {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return
  try {
    if (!new OffscreenCanvas(1, 1).getContext('2d')) return
  } catch {
    return
  }
  // ce qu'on voit d'abord : la tenue ; puis de quoi bouger. (En grand, il est devant la glace : il passe devant tout le monde.)
  atelier.tenue = async (look, avance) => (await confier(look, avance ? 3 : 1, undefined, avance)).tenue!
  decoupe.faire = async (look, echelle) => {
    const l = await confier(look, echelle === 1 ? 0 : 2, echelle)
    return { planche: l.planche!, pieces: l.pieces! }
  }
}
