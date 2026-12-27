// Scanner le QR code de Pronote (Elisa, 11 déc. : « Il y a QR code aussi ») : dans Pronote, sur l'ordinateur, Mes
// données › Compte › « Export au format iCal » affiche le lien du calendrier en QR code. Le téléphone le lit ici, en
// direct (getUserMedia : la coque iOS autorise déjà la caméra, rien de natif à changer), et jsQR le décode sur le
// téléphone : l'image ne part nulle part. Sans caméra ou sans autorisation : une photo du QR code.
import { useEffect, useRef, useState } from 'react'
import { Images } from 'lucide-react'
import { Btn, Etage } from './ui'
import { success, warn } from '../lib/haptic'
import { ouvrirImage, type ImageOuverte } from '../lib/ouvrirImage'

type Decodeur = (typeof import('jsqr'))['default']
let decodeur: Promise<Decodeur> | null = null
const jsQR = () => (decodeur ??= import('jsqr').then((m) => m.default))

/** Le texte d'un QR code dans une image, réduite à `cote` px au plus ; null s'il n'y en a pas. */
async function lireImage(source: CanvasImageSource, largeur: number, hauteur: number, toile: HTMLCanvasElement, cote: number, toutEssayer: boolean): Promise<string | null> {
  const lire = await jsQR()
  const echelle = Math.min(1, cote / Math.max(largeur, hauteur))
  const w = Math.round(largeur * echelle)
  const h = Math.round(hauteur * echelle)
  toile.width = w
  toile.height = h
  const c = toile.getContext('2d', { willReadFrequently: true })
  if (!c) return null
  c.drawImage(source, 0, 0, w, h)
  const r = lire(c.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: toutEssayer ? 'attemptBoth' : 'dontInvert' })
  return r?.data || null
}

// Le code-barres d'un article (Elisa, 14 déc. : « on peut scanner aussi l'article en boutique ») : le même scanner le
// lit quand on le lui demande (`codes`), avec ZXing, chargé à ce moment-là seulement.
let lecteurCodes: Promise<typeof import('../lib/codeBarres')> | null = null
const codesBarres = () => (lecteurCodes ??= import('../lib/codeBarres'))
/** Le code-barres de l'image déjà posée sur la toile (par lireImage) ; null s'il n'y en a pas de lisible. */
async function codeSurToile(toile: HTMLCanvasElement, toutEssayer: boolean, tour = 0): Promise<string | null> {
  const c = toile.getContext('2d', { willReadFrequently: true })
  if (!c || !toile.width || !toile.height) return null
  const { codeDansPixels } = await codesBarres()
  return codeDansPixels(c.getImageData(0, 0, toile.width, toile.height).data, toile.width, toile.height, toutEssayer, tour)
}

/** Le QR code d'une photo, lue de plus en plus grande (le QR code n'est souvent qu'un coin d'une capture d'écran). */
export async function qrDansImage(image: ImageOuverte, toile: HTMLCanvasElement = document.createElement('canvas')): Promise<string | null> {
  for (const cote of [1200, 2200, 3200]) {
    // à la dernière taille, les codes blancs sur fond noir aussi
    const derniere = cote === 3200 || Math.max(image.width, image.height) <= cote
    const texte = await lireImage(image, image.width, image.height, toile, cote, derniere)
    if (texte || derniere) return texte
  }
  return null
}

export function ScanQr({ consigne, onLu, codes = false }: {
  consigne: string
  /** ce qui a été lu : le texte d'un QR code, ou les chiffres d'un code-barres d'article (`genre` « code ») */
  onLu: (texte: string, genre: 'qr' | 'code') => void
  /** lire aussi les codes-barres des articles (EAN, UPC), pas seulement les QR codes */
  codes?: boolean
}) {
  const video = useRef<HTMLVideoElement>(null)
  const toile = useRef<HTMLCanvasElement | null>(null)
  const champ = useRef<HTMLInputElement>(null)
  const lu = useRef(onLu)
  lu.current = onLu
  const [etat, setEtat] = useState<'demarre' | 'vise' | 'sans-camera'>('demarre')
  const [rate, setRate] = useState(false)

  useEffect(() => {
    toile.current ??= document.createElement('canvas')
    let flux: MediaStream | null = null
    let fini = false
    let minuterie = 0
    // un code-barres n'est retenu que lu deux fois à l'identique (une lecture de travers a parfois la bonne clé, rarement deux fois la même)
    let dernierCode = ''
    let tour = 0
    const arreter = () => {
      fini = true
      window.clearTimeout(minuterie)
      flux?.getTracks().forEach((t) => t.stop())
    }
    const viser = async () => {
      if (fini) return
      const v = video.current
      if (v && v.readyState >= 2 && v.videoWidth) {
        // l'image de la caméra, six fois par seconde : petite, pour aller vite
        // (une fois sur trois, aussi les codes blancs sur fond noir : deux fois plus long)
        const texte = await lireImage(v, v.videoWidth, v.videoHeight, toile.current!, 960, ++tour % 3 === 0).catch(() => null)
        if (texte && !fini) {
          arreter()
          success()
          lu.current(texte, 'qr')
          return
        }
        if (codes && !fini) {
          const code = await codeSurToile(toile.current!, false, tour).catch(() => null)
          if (code && code === dernierCode && !fini) {
            arreter()
            success()
            lu.current(code, 'code')
            return
          }
          // (dans le noir ou flou, il ne se lit pas à tous les coups : une image sans rien ne fait pas oublier la dernière lecture)
          if (code) dernierCode = code
        }
      }
      minuterie = window.setTimeout(() => void viser(), 160)
    }
    void (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('pas de caméra')
        void jsQR()
        if (codes) void codesBarres()
        flux = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } })
        if (fini) return arreter()
        const v = video.current!
        v.srcObject = flux
        await v.play()
        setEtat('vise')
        void viser()
      } catch {
        if (!fini) setEtat('sans-camera')
      }
    })()
    return arreter
  }, [codes])

  const photo = async (f: File | undefined) => {
    if (!f) return
    setRate(false)
    try {
      const image = await ouvrirImage(f)
      // une photo, lue une fois : de plus en plus grande (le QR code n'est qu'un coin d'une capture d'écran)
      const texte = await qrDansImage(image, toile.current ?? undefined)
      // pas de QR code : le code-barres de l'article, cherché sur la photo de plus en plus grande
      let code: string | null = null
      if (!texte && codes) {
        const t = (toile.current ??= document.createElement('canvas'))
        for (const cote of [1400, 2600]) {
          const echelle = Math.min(1, cote / Math.max(image.width, image.height))
          t.width = Math.round(image.width * echelle)
          t.height = Math.round(image.height * echelle)
          t.getContext('2d', { willReadFrequently: true })?.drawImage(image, 0, 0, t.width, t.height)
          code = await codeSurToile(t, true).catch(() => null)
          if (code || Math.max(image.width, image.height) <= cote) break
        }
      }
      image.close()
      if (texte) {
        success()
        return lu.current(texte, 'qr')
      }
      if (code) {
        success()
        return lu.current(code, 'code')
      }
    } catch {
      /* image illisible */
    }
    warn()
    setRate(true)
  }

  return (
    <div className="flex flex-col items-center">
      {/* sans appareil photo, le cadre noir se replie pendant que le message se déplie (la feuille sautait d'un coup) */}
      <div className="w-full">
        <Etage ouvert={etat !== 'sans-camera'}>
          <div className="relative mx-auto aspect-square w-full max-w-[340px] overflow-hidden rounded-[24px] bg-black">
            <video ref={video} playsInline muted className="h-full w-full object-cover" />
            {/* le cadre où viser */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-[14%] rounded-[18px] shadow-[0_0_0_999px_rgba(20,12,40,0.45)] ring-[3px] ring-white/90" />
            {etat === 'demarre' && <p className="absolute inset-x-0 bottom-3 text-center text-note font-semibold text-white/90">Ouverture de l’appareil photo…</p>}
          </div>
        </Etage>
        <Etage ouvert={etat === 'sans-camera'}>
          <p role="alert" className="w-full rounded-2xl bg-creme px-3.5 py-3 text-sous">Pas d’accès à l’appareil photo ici. Prends le {codes ? 'code' : 'QR code'} en photo, puis choisis-la ci-dessous.</p>
        </Etage>
      </div>
      <p className="mt-3 max-w-[320px] text-center text-sous text-brume text-pretty">{consigne}</p>
      {rate && <p role="alert" className="mt-3 w-full rounded-2xl bg-peche-doux px-3.5 py-2.5 text-sous text-peche-fonce">{codes ? 'Pas de code lisible sur cette photo. Essaie de plus près, le code bien net.' : 'Pas de QR code lisible sur cette photo. Essaie de plus près, l’écran bien en face.'}</p>}
      <div className="mt-4 w-full">
        <Btn kind={etat === 'sans-camera' ? 'plein' : 'gris'} onClick={() => champ.current?.click()}><Images size={17} strokeWidth={2.4} /> {codes ? 'Choisir une photo du code' : 'Choisir une photo du QR code'}</Btn>
      </div>
      <input ref={champ} type="file" accept="image/*" hidden onChange={(e) => (void photo(e.target.files?.[0]), (e.target.value = ''))} />
    </div>
  )
}
