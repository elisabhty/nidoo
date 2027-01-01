// L'appareil photo de Nidoo (Elisa, 27 novembre : « améliore l'UI UX en mode Nidoo quand on prend une photo ») :
// plus l'écran noir de l'iPhone, mais un appareil aux couleurs de la maison. Le cadre arrondi et le défi du jour
// posé sur l'image ; un déclencheur violet ; le retardateur pour la photo de famille (le compte à
// rebours s'affiche en grand) ; puis la photo qui se développe comme un Polaroid, avant de la garder ou de la reprendre.
// L'image vient de la caméra du téléphone (getUserMedia : la coque iOS l'autorise déjà, rien de natif à changer).
// Pas de caméra ici (ordinateur) ou pas d'autorisation : la photothèque, ou l'appareil de l'iPhone.
// Filmer aussi (Elisa, 29 novembre : « le filmer une vidéo n'est pas dans l'UX de Nidoo ») : le même appareil, le
// déclencheur devient un bouton d'enregistrement, un anneau montre le temps qui reste, puis la vidéo se rejoue avant
// de la garder ou de la refaire (MediaRecorder ; le micro est déjà autorisé par la coque, pour les vocaux).
import { Check, ChevronDown, ChevronUp, Images, RotateCcw, SwitchCamera, Timer, Volume2, VolumeX, X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { choc, select, success, tap, warn } from '../lib/haptic'
import { prendreLeMicro, taireLesTouches, touche } from '../lib/sons'
import { useAvantWidget } from '../lib/demandes'
import { rectangleCadre } from '../lib/cadre'
import { attendrePhoto, prochainRetardateur, secondesRestantes, type Retardateur } from '../lib/appareilPhoto'
import { cq } from '../lib/vieilIphone'

/** La photo prise ; « galerie » : la personne préfère sa photothèque ; « natif » : pas de caméra possible ici,
 *  on passe par l'appareil du téléphone ; null : fermé sans photo. */
export type ReponseAppareil = File | 'galerie' | 'natif' | null
export type OptionsAppareil = { titre?: string; consigne?: string; galerie?: boolean; /** Pour lire un document, garder davantage de détails sans changer le viseur. */ document?: boolean; /** Préparer l'éditeur derrière le viseur, avant de le fermer. */ preparerPhoto?: (file: File) => Promise<boolean> }
type Demande = OptionsAppareil & { video?: { maxS: number }; resolve: (r: ReponseAppareil) => void }

let ouvrir: ((d: Demande) => void) | null = null

/** Ouvre l'appareil photo de Nidoo, par-dessus tout le reste. */
export function prendrePhoto(o: OptionsAppareil = {}): Promise<ReponseAppareil> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return Promise.resolve('natif')
  return new Promise((resolve) => (ouvrir ? ouvrir({ ...o, resolve }) : resolve('natif')))
}

/** Les formats que le téléphone sait enregistrer, du préféré (l'iPhone : MP4) au plus courant ailleurs. */
const FORMATS_VIDEO = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
const formatVideo = () => (typeof MediaRecorder === 'undefined' ? null : FORMATS_VIDEO.find((f) => MediaRecorder.isTypeSupported?.(f)) ?? '')

/** Filme une vidéo avec l'appareil de Nidoo (maxS secondes au plus). */
export function filmerVideo(o: OptionsAppareil & { maxS: number }): Promise<ReponseAppareil> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || formatVideo() === null) return Promise.resolve('natif')
  const { maxS, ...reste } = o
  return new Promise((resolve) => (ouvrir ? ouvrir({ ...reste, video: { maxS }, resolve }) : resolve('natif')))
}

/** À poser une fois, en haut de l'appli. */
export function AppareilHote() {
  const [demande, setDemande] = useState<Demande | null>(null)
  const [n, setN] = useState(0)
  // L'appareil est au-dessus des onglets. Un raccourci (notamment Urgences)
  // doit aussi l'annuler et libérer la caméra au démontage.
  useAvantWidget(() => {
    demande?.resolve(null)
    setDemande(null)
  })
  useEffect(() => {
    ouvrir = (d) => {
      setDemande((avant) => {
        avant?.resolve(null)
        return d
      })
      setN((x) => x + 1)
    }
    return () => {
      ouvrir = null
    }
  }, [])
  if (!demande) return null
  return (
    <Appareil
      key={n}
      demande={demande}
      fin={(r) => {
        demande.resolve(r)
        setDemande((actuelle) => actuelle === demande ? null : actuelle)
      }}
    />
  )
}

type Etat = 'allume' | 'pret' | 'refuse' | 'absent' | 'erreur'
type Face = 'environment' | 'user'
// le cadre et la photo : 3 × 4, en hauteur, comme une photo de téléphone
const LARGEUR_SUR_HAUTEUR = 3 / 4

function Appareil({ demande, fin }: { demande: Demande; fin: (r: ReponseAppareil) => void }) {
  const { titre = 'Une photo', consigne, galerie = false } = demande
  const filmer = !!demande.video
  const maxS = demande.video?.maxS ?? 30
  const video = useRef<HTMLVideoElement>(null)
  const flux = useRef<MediaStream | null>(null)
  const vivant = useRef(true)
  const occupe = useRef(false)
  const declencheur = useRef<HTMLButtonElement>(null)
  const [etat, setEtat] = useState<Etat>('allume')
  const [imagePrete, setImagePrete] = useState(false)
  const [face, setFace] = useState<Face>('environment')
  const [rotationCamera, setRotationCamera] = useState(0)
  const [deuxFaces, setDeuxFaces] = useState(true)
  const [zooms, setZooms] = useState<number[]>([])
  const [zoom, setZoom] = useState(1)
  const [zoomNatif, setZoomNatif] = useState(false)
  const [zoomEnCours, setZoomEnCours] = useState(false)
  const zoomVerrou = useRef(false)
  const zoomMinuteur = useRef<number | null>(null)
  const [consigneRepliee, setConsigneRepliee] = useState(false)
  const [retardateur, setRetardateur] = useState<Retardateur>(0)
  const [compte, setCompte] = useState<number | null>(null)
  const [eclair, setEclair] = useState(0)
  const [captureEnCours, setCaptureEnCours] = useState(false)
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null)
  // filmer : l'enregistrement en cours (les secondes écoulées), puis la vidéo prise
  const enregistreur = useRef<MediaRecorder | null>(null)
  const morceaux = useRef<Blob[]>([])
  const [enregistre, setEnregistre] = useState(false)
  const [ecoule, setEcoule] = useState(0)
  const [clip, setClip] = useState<{ blob: Blob; url: string; type: string; duree: number } | null>(null)
  // le temps filmé (pour la durée de la vidéo prise : celle du fichier n'est pas toujours connue)
  const ecouleRef = useRef(0)
  // la forme du cadre ne bouge plus dès qu'on filme (sinon il change de taille sous les yeux à la fin)
  const formeFigee = useRef(false)
  // la dernière image en direct, figée au moment où l'on arrête : la vidéo prise s'y pose en fondu (rien ne saute)
  const gel = useRef<HTMLCanvasElement>(null)
  const [gele, setGele] = useState(false)
  // filmer : le cadre a la forme exacte de ce que filme la caméra (9 × 16 sur un iPhone tenu droit) ; ce qu'on voit
  // est ce qui est enregistré, et la vidéo se rejoue sans bords noirs (Elisa, 29 nov.)
  const [forme, setForme] = useState(9 / 16)
  const pris = photo ?? clip
  // Pas de double capture ni de retour au viseur pendant que l'éditeur se prépare.
  const [depart, setDepart] = useState(false)
  const garde = useRef(false)
  const photoPrise = useRef(false)
  const [erreurCapture, setErreurCapture] = useState(false)
  const [erreurGarde, setErreurGarde] = useState(false)
  // on filme avec le micro : les boutons se taisent, sinon on les entendrait dans la vidéo
  const sansBruit = filmer && !clip
  useEffect(() => (sansBruit ? taireLesTouches() : undefined), [sansBruit])
  const minuteur = useRef<number | null>(null)
  const demandeFlux = useRef(0)
  const focusMinuteur = useRef<number | null>(null)
  // la caméra en cours, pour la rallumer au retour dans l'appli
  const faceRef = useRef<Face>(face)
  faceRef.current = face

  const micro = useRef<(() => void) | null>(null)
  const arreter = () => {
    const s = flux.current
    flux.current = null
    s?.getTracks().forEach((t) => t.stop())
    if (video.current) video.current.srcObject = null
    micro.current?.()
    micro.current = null
  }

  const demarrer = async (f: Face) => {
    const generation = ++demandeFlux.current
    annulerCompte()
    if (focusMinuteur.current !== null) window.clearTimeout(focusMinuteur.current)
    if (zoomMinuteur.current !== null) window.clearTimeout(zoomMinuteur.current)
    zoomVerrou.current = false
    setZoomEnCours(false)
    arreter()
    setEtat('allume')
    setImagePrete(false)
    setZooms([])
    setZoom(1)
    if (filmer) micro.current = prendreLeMicro()
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        // une vidéo : le son aussi, et une image plus légère (elle part dans le fil)
        audio: filmer,
        video: filmer ? { facingMode: { ideal: f }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } : { facingMode: { ideal: f }, width: { ideal: demande.document ? 2560 : 1920 }, height: { ideal: demande.document ? 1920 : 1440 } },
      })
      if (!vivant.current || generation !== demandeFlux.current) return s.getTracks().forEach((t) => t.stop())
      flux.current = s
      const piste = s.getVideoTracks()[0]
      piste?.addEventListener('ended', () => vivant.current && !photoPrise.current && !occupe.current && flux.current === s && document.visibilityState === 'visible' && void demarrer(f))
      const v = video.current
      if (v) {
        if (filmer) {
          const lire = () => !formeFigee.current && v.videoWidth && v.videoHeight && setForme(Math.min(4 / 3, Math.max(9 / 16, v.videoWidth / v.videoHeight)))
          v.onloadedmetadata = lire
          v.onresize = lire
        }
        v.srcObject = s
        await v.play().catch(() => undefined)
        if (vivant.current && generation === demandeFlux.current && v.readyState >= 2) setImagePrete(true)
      }
      if (!vivant.current || generation !== demandeFlux.current) return
      // le zoom : celui de la caméra quand elle le permet, sinon un recadrage (le cadre et la photo restent fidèles)
      const cap = (piste?.getCapabilities?.() ?? {}) as { zoom?: { min: number; max: number } }
      const natif = !!cap.zoom && cap.zoom.min <= 1 && cap.zoom.max >= 2
      setZoomNatif(natif)
      // en vidéo, seul le zoom de la caméra compte (un recadrage ne se verrait pas dans le film)
      setZooms(f === 'environment' && (natif || !filmer) ? [1, 2] : [])
      // y a-t-il une autre caméra ? (un ordinateur n'en a souvent qu'une)
      navigator.mediaDevices
        .enumerateDevices()
        .then((d) => vivant.current && generation === demandeFlux.current && setDeuxFaces(d.filter((x) => x.kind === 'videoinput').length > 1))
        .catch(() => undefined)
      setEtat('pret')
      focusMinuteur.current = window.setTimeout(() => declencheur.current?.focus({ preventScroll: true }), 50)
    } catch (e) {
      if (!vivant.current || generation !== demandeFlux.current) return
      const nom = (e as { name?: string })?.name
      warn()
      setEtat(nom === 'NotAllowedError' || nom === 'SecurityError' ? 'refuse' : nom === 'NotFoundError' || nom === 'OverconstrainedError' || nom === 'NotReadableError' ? 'absent' : 'erreur')
    }
  }

  useEffect(() => {
    vivant.current = true
    void demarrer('environment')
    // de retour dans l'appli : la caméra a pu être coupée par iOS, on la rallume
    const retour = () => {
      // l'appli passe derrière pendant qu'on filme : la vidéo s'arrête là, elle est gardée
      if (document.visibilityState !== 'visible') {
        annulerCompte()
        if (enregistreur.current?.state === 'recording') enregistreur.current.stop()
        return
      }
      if (photoPrise.current || occupe.current || garde.current) return
      const piste = flux.current?.getVideoTracks()[0]
      if (!piste || piste.readyState === 'ended') void demarrer(faceRef.current)
    }
    document.addEventListener('visibilitychange', retour)
    return () => {
      vivant.current = false
      demandeFlux.current++
      if (focusMinuteur.current !== null) window.clearTimeout(focusMinuteur.current)
      if (zoomMinuteur.current !== null) window.clearTimeout(zoomMinuteur.current)
      document.removeEventListener('visibilitychange', retour)
      if (minuteur.current !== null) window.clearInterval(minuteur.current)
      if (enregistreur.current?.state === 'recording') {
        enregistreur.current.ondataavailable = null
        enregistreur.current.onstop = null
        enregistreur.current.stop()
      }
      arreter()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // la vidéo prise, libérée quand on la refait ou qu'on s'en va
  useEffect(() => () => void (clip && URL.revokeObjectURL(clip.url)), [clip])
  // le temps qui passe pendant qu'on filme ; au bout du temps permis, ça s'arrête tout seul
  useEffect(() => {
    if (!enregistre) return
    const debut = Date.now()
    const t = window.setInterval(() => {
      const e = (Date.now() - debut) / 1000
      setEcoule(Math.min(e, maxS))
      ecouleRef.current = Math.min(e, maxS)
      if (e >= maxS) arreterFilm()
    }, 100)
    return () => window.clearInterval(t)
  }, [enregistre]) // eslint-disable-line react-hooks/exhaustive-deps

  // Le tirage est en place : arrêter la caméra avant de préparer les filtres de l'éditeur.
  useEffect(() => {
    if (!photo) return
    arreter()
    return () => URL.revokeObjectURL(photo.url)
  }, [photo]) // eslint-disable-line react-hooks/exhaustive-deps

  // Échap : on ferme (au clavier, sur ordinateur)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      fermer()
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }) // eslint-disable-line react-hooks/exhaustive-deps

  const fermer = () => {
    if (garde.current) return
    tap()
    fin(null)
  }

  const retourner = () => {
    if (etat !== 'pret' || minuteur.current !== null || occupe.current || zoomVerrou.current) return
    select()
    const f: Face = face === 'environment' ? 'user' : 'environment'
    setFace(f)
    setRotationCamera((n) => n + 1)
    void demarrer(f)
  }

  const choisirZoom = async (z: number) => {
    if (z === zoom || zoomVerrou.current || occupe.current || minuteur.current !== null) return
    select()
    zoomVerrou.current = true
    setZoomEnCours(true)
    const piste = flux.current?.getVideoTracks()[0]
    const generation = demandeFlux.current
    const courant = () => vivant.current && generation === demandeFlux.current
    let numerique = !zoomNatif
    if (zoomNatif && piste) {
      try {
        await piste.applyConstraints({ advanced: [{ zoom: z } as MediaTrackConstraintSet] })
        // Certains navigateurs ignorent les contraintes avancées sans les refuser.
        const effectif = (piste.getSettings() as MediaTrackSettings & { zoom?: number }).zoom
        if (effectif !== undefined && Math.abs(effectif - z) > 0.05) throw new Error('zoom')
      } catch {
        if (!courant()) return
        if (filmer) {
          zoomVerrou.current = false
          setZoomEnCours(false)
          return
        }
        // Ne pas superposer un recadrage numérique à un zoom optique déjà appliqué.
        try {
          await piste.applyConstraints({ advanced: [{ zoom: 1 } as MediaTrackConstraintSet] })
          const effectif = (piste.getSettings() as MediaTrackSettings & { zoom?: number }).zoom
          if (effectif !== undefined && Math.abs(effectif - 1) > 0.05) throw new Error('zoom')
        } catch {
          if (courant()) {
            zoomVerrou.current = false
            setZoomEnCours(false)
          }
          return
        }
        numerique = true
      }
    }
    if (!courant()) return
    setZoomNatif(!numerique)
    setZoom(z)
    // Le cadrage enregistré doit être le cadrage visible, pas un état intermédiaire de l'animation.
    zoomMinuteur.current = window.setTimeout(() => {
      zoomMinuteur.current = null
      zoomVerrou.current = false
      setZoomEnCours(false)
    }, numerique && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 260 : 0)
  }

  // ce qu'on voit dans le cadre, rien de plus : le milieu de l'image en 3 × 4 (et recadré si zoom sans la caméra)
  const capturer = async () => {
    const v = video.current
    if (!v || !v.videoWidth || v.readyState < 2 || occupe.current || zoomVerrou.current || document.visibilityState !== 'visible') return
    occupe.current = true
    setErreurCapture(false)
    setCaptureEnCours(true)
    const generation = demandeFlux.current
    const vw = v.videoWidth
    const vh = v.videoHeight
    const { sx, sy, sw, sh } = rectangleCadre(vw, vh, LARGEUR_SUR_HAUTEUR, { z: zoomNatif ? 1 : zoom, x: 0, y: 0 })
    // Les souvenirs restent légers. Les documents gardent plus de pixels pour la reconnaissance de texte.
    const k = Math.min(1, (demande.document ? 2048 : 1280) / Math.max(sw, sh))
    const cw = Math.max(1, Math.round(sw * k))
    const ch = Math.max(1, Math.round(sh * k))
    const c = document.createElement('canvas')
    c.width = cw
    c.height = ch
    const ctx = c.getContext('2d')
    if (!ctx) {
      setErreurCapture(true)
      occupe.current = false
      setCaptureEnCours(false)
      return
    }
    // la caméra de face : la photo comme dans le miroir, telle qu'on s'est vu
    if (face === 'user') {
      ctx.translate(cw, 0)
      ctx.scale(-1, 1)
    }
    try {
      ctx.drawImage(v, sx, sy, sw, sh, 0, 0, cw, ch)
      touche('declic')
      choc()
      setEclair((x) => x + 1)
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.92))
      if (!blob) throw new Error('IMAGE_ILLISIBLE')
      if (!vivant.current || generation !== demandeFlux.current) return
      const url = URL.createObjectURL(blob)
      // Ne cacher le viseur qu'une fois le tirage réellement décodé.
      const image = new Image()
      image.src = url
      try { await attendrePhoto(image) } catch (e) { URL.revokeObjectURL(url); throw e }
      if (!vivant.current || generation !== demandeFlux.current) { URL.revokeObjectURL(url); return }
      photoPrise.current = true
      setPhoto({ blob, url })
    } catch {
      if (vivant.current && generation === demandeFlux.current) setErreurCapture(true)
    } finally {
      c.width = c.height = 1 // libérer la surface de capture, surtout dans WebKit
      occupe.current = false
      if (vivant.current) setCaptureEnCours(false)
    }
  }

  const lancerFilm = () => {
    const s = flux.current
    const format = formatVideo()
    if (!s || format === null) return
    let r: MediaRecorder
    try {
      r = new MediaRecorder(s, { ...(format ? { mimeType: format } : {}), videoBitsPerSecond: 2_500_000, audioBitsPerSecond: 128_000 })
    } catch {
      warn()
      return setEtat('erreur')
    }
    morceaux.current = []
    r.ondataavailable = (e) => e.data.size && morceaux.current.push(e.data)
    r.onstop = () => {
      setEnregistre(false)
      const type = r.mimeType || format || 'video/mp4'
      const blob = new Blob(morceaux.current, { type })
      morceaux.current = []
      if (!vivant.current || !blob.size) return setGele(false)
      success()
      setClip({ blob, url: URL.createObjectURL(blob), type, duree: Math.max(1, Math.round(ecouleRef.current)) })
    }
    enregistreur.current = r
    formeFigee.current = true
    ecouleRef.current = 0
    r.start(1000)
    choc()
    setEcoule(0)
    setEnregistre(true)
  }
  const arreterFilm = () => {
    const r = enregistreur.current
    if (r?.state !== 'recording') return
    tap()
    // l'image du moment reste à l'écran pendant que la vidéo se termine
    const v = video.current
    const c = gel.current
    if (v && c && v.videoWidth) {
      c.width = v.videoWidth
      c.height = v.videoHeight
      c.getContext('2d')?.drawImage(v, 0, 0)
      setGele(true)
    }
    r.stop()
  }

  const annulerCompte = () => {
    if (minuteur.current !== null) window.clearInterval(minuteur.current)
    minuteur.current = null
    setCompte(null)
  }

  const declencher = () => {
    if (etat !== 'pret' || pris || occupe.current || zoomVerrou.current) return
    if (enregistre) return arreterFilm()
    if (minuteur.current !== null) {
      select()
      return annulerCompte()
    }
    if (!imagePrete) return
    const partir = () => (filmer ? lancerFilm() : void capturer())
    if (!retardateur) return partir()
    tap()
    const echeance = Date.now() + retardateur * 1000
    let precedent: number = retardateur
    setCompte(precedent)
    minuteur.current = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return annulerCompte()
      const reste = secondesRestantes(echeance, Date.now())
      if (reste === precedent) return
      precedent = reste
      if (reste === 0) {
        annulerCompte()
        partir()
      } else {
        touche(reste === 1 ? 'souriez' : 'compte')
        tap()
        setCompte(reste)
      }
    }, 100)
  }

  const reprendre = () => {
    if (garde.current) return
    tap()
    setErreurGarde(false)
    setEclair(0)
    photoPrise.current = false
    const etaitPhoto = !!photo
    setPhoto(null)
    setClip(null)
    setGele(false)
    setEcoule(0)
    formeFigee.current = false
    if (etaitPhoto) void demarrer(faceRef.current)
  }

  const garder = async () => {
    if (clip) {
      success()
      const ext = clip.type.includes('webm') ? 'webm' : 'mp4'
      return fin(new File([clip.blob], `nidoo-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${ext}`, { type: clip.type.split(';')[0] }))
    }
    if (!photo || depart) return
    if (garde.current) return
    garde.current = true
    setDepart(true)
    setErreurGarde(false)
    success()
    const nom = `nidoo-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.jpg`
    const fichier = new File([photo.blob], nom, { type: 'image/jpeg' })
    try {
      if (demande.preparerPhoto && !(await demande.preparerPhoto(fichier))) {
        if (vivant.current) setErreurGarde(true)
        return
      }
      if (vivant.current) fin(fichier)
    } catch {
      if (vivant.current) setErreurGarde(true)
    } finally {
      garde.current = false
      if (vivant.current) setDepart(false)
    }
  }

  const dateDuJour = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
  const ilFautDeLaLumiere = etat === 'allume'
  const fautVoirAilleurs = etat === 'refuse' || etat === 'absent' || etat === 'erreur'
  const tempsRetardateur = retardateur ? `${retardateur} s` : null

  // Ne pas demander une sortie en « fantôme » : le viseur a déjà libéré son flux et son URL.
  return (
    <div
      data-sans-place=""
      data-boite="haute"
      className="appareil anim-plein absolute inset-0 z-65 flex flex-col bg-fond text-encre"
      role="dialog"
      aria-modal="true"
      aria-label={titre}
      // le cadre : toute la largeur, ou ce que laisse la hauteur une fois le haut (56) et les boutons (176) posés
      style={{ paddingTop: 'var(--sat)', paddingBottom: 'var(--sab)', containerType: 'size', '--cadre': cq(`min(calc(100cqw - 32px), calc((100cqh - 232px) * ${filmer ? forme : 0.75}))`) } as CSSProperties}
    >
      {/* en haut : fermer, ce qu'on photographie, le retardateur */}
      {/* le titre est centré sur l'écran, quoi qu'il y ait sur les côtés : rien ne bouge quand le retardateur change
          (Elisa, 27 novembre : « le texte bouge ») */}
      <div className="relative flex h-[56px] shrink-0 items-center justify-between px-4">
        <button onClick={fermer} disabled={depart} className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-carte text-encre shadow-carte" aria-label="Fermer l’appareil photo">
          <X size={20} strokeWidth={2.6} />
        </button>
        <p className="pointer-events-none absolute inset-x-[72px] truncate text-center text-corps font-semibold">{photo ? 'Ta photo' : clip ? 'Ta vidéo' : titre}</p>
        {!pris && etat === 'pret' && !enregistre ? (
          // toujours un rond de 44 : l'horloge quand il est coupé, « 3 s » ou « 10 s » quand il est réglé ; pendant le
          // compte à rebours, le toucher l'arrête
          <button
            onClick={() => {
              if (compte !== null) {
                select()
                return annulerCompte()
              }
              select()
              setRetardateur(prochainRetardateur(retardateur))
            }}
            className={`presse flex h-11 w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full shadow-carte transition-colors motion-reduce:transition-none ${retardateur ? 'bg-teinte text-white' : 'bg-carte text-encre'}`}
            aria-label={compte !== null ? 'Arrêter le compte à rebours' : retardateur ? `Retardateur : ${retardateur} secondes. Toucher pour changer` : 'Retardateur : coupé. Toucher pour le régler'}
          >
            <Timer size={17} strokeWidth={2.4} aria-hidden="true" />
            <span className="text-[10px] font-extrabold leading-none tabular-nums">{tempsRetardateur ?? 'Off'}</span>
          </button>
        ) : (
          <span className="w-11 shrink-0" aria-hidden="true" />
        )}
      </div>

      {/* le cadre (ou la photo prise), aussi grand que l'écran le permet */}
      <div className="relative mx-auto mt-1 shrink-0 transition-[width] duration-200" style={{ width: 'var(--cadre)', aspectRatio: filmer ? String(forme) : '3 / 4' }}>
        {/* (la vidéo prise se pose par-dessus l'image en direct, qui reste dessous : rien ne clignote) */}
        <div className={`absolute inset-0 overflow-hidden rounded-[30px] bg-encre shadow-[0_16px_40px_-18px_rgba(36,16,110,0.55)] ${photo ? 'invisible' : ''}`}>
          <video
            ref={video}
            playsInline
            muted
            autoPlay
            onLoadedData={() => setImagePrete(true)}
            onPlaying={() => setImagePrete(true)}
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover transition-[opacity,filter,transform] duration-220 ease-out motion-reduce:transition-none ${ilFautDeLaLumiere ? 'opacity-0' : 'opacity-100'}`}
            style={{ transform: `${face === 'user' ? 'scaleX(-1) ' : ''}scale(${zoomNatif ? 1 : zoom})` }}
          />
          <canvas
            ref={gel}
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover ${gele ? '' : 'invisible'}`}
            style={{ transform: face === 'user' ? 'scaleX(-1)' : undefined }}
          />

          {/* en train de filmer : un point qui bat et le temps, en haut de l'image */}
          {enregistre && (
            <p className="absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/45 px-3.5 py-1.5 text-note font-bold tabular-nums text-white backdrop-blur-md" role="timer" aria-label={`Vidéo en cours : ${Math.floor(ecoule)} secondes sur ${maxS}`}>
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#FF5C8A]" aria-hidden="true" />
              {duree(ecoule)} <span className="font-semibold text-white/70">/ {duree(maxS)}</span>
            </p>
          )}

          {/* La consigne reste accessible, mais on peut la réduire à un petit bouton pour cadrer. */}
          {consigne && etat === 'pret' && !enregistre && !clip && compte === null && (
            <div className="pointer-events-none absolute inset-x-3 top-3 flex justify-center">
            <button
              type="button"
              onClick={() => (select(), setConsigneRepliee((r) => !r))}
              aria-expanded={!consigneRepliee}
              aria-label={consigneRepliee ? `Afficher la consigne : ${consigne}` : `Replier la consigne : ${consigne}`}
              className="presse pointer-events-auto flex min-h-11 max-w-full items-center gap-1.5 rounded-[22px] bg-black/55 px-3.5 py-2 text-left text-note font-semibold text-white backdrop-blur-md"
            >
              <span aria-hidden="true" className="shrink-0">📸</span>
              <span className="min-w-0 leading-snug">{consigneRepliee ? 'Consigne' : consigne}</span>
              {consigneRepliee ? <ChevronDown size={15} className="shrink-0" /> : <ChevronUp size={15} className="shrink-0" />}
            </button>
            </div>
          )}

          <span role="status" className="sr-only">{retardateur ? `Retardateur : ${retardateur} secondes` : 'Retardateur coupé'}</span>

          {ilFautDeLaLumiere && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white">
              <img src="./art/stickers/panda-heureux.webp" alt="" className="h-20 w-20 animate-pulse object-contain" />
              <p className="text-sous font-semibold text-white/85">On allume l’appareil photo…</p>
            </div>
          )}

          {fautVoirAilleurs && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#2A2340] px-6 text-center text-white">
              <img src="./art/stickers/panda-triste.webp" alt="" className="h-20 w-20 object-contain" />
              <p className="mt-3 font-rond text-titre3">
                {etat === 'refuse' ? (filmer ? 'Nidoo n’a pas accès à la caméra ou au micro' : 'Nidoo n’a pas accès à l’appareil photo') : etat === 'absent' ? 'Pas d’appareil photo ici' : 'L’appareil photo ne s’allume pas'}
              </p>
              <p className="mt-1.5 text-sous text-white/80 text-pretty">
                {etat === 'refuse'
                  ? filmer
                    ? `Autorise-les dans Réglages, puis Nidoo.${galerie ? ' Ou choisis une vidéo déjà prise.' : ''}`
                    : `Autorise-le dans Réglages, puis Nidoo, puis Appareil photo.${galerie ? ' Ou choisis une photo déjà prise.' : ''}`
                  : etat === 'absent'
                    ? galerie
                      ? filmer ? 'Choisis plutôt une vidéo déjà prise.' : 'Choisis plutôt une photo déjà prise.'
                      : 'Cette photo se prend avec l’appareil photo du téléphone.'
                    : 'Réessaie dans un instant, ou passe par l’appareil photo du téléphone.'}
              </p>
              {/* sans photothèque (le défi du jour se relève sur le moment), on ne propose que de réessayer ou
                  l'appareil du téléphone */}
              <div className="mt-5 flex w-full max-w-[280px] flex-col gap-2.5">
                {galerie && etat !== 'erreur' && (
                  <button onClick={() => (tap(), fin('galerie'))} className="presse flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-4 text-sous font-bold text-teinte-fonce">
                    <Images size={18} strokeWidth={2.4} /> Choisir dans la photothèque
                  </button>
                )}
                {etat === 'erreur' && (
                  <button onClick={() => (tap(), fin('natif'))} className="presse flex min-h-12 items-center justify-center rounded-full bg-white px-4 text-sous font-bold text-teinte-fonce">
                    L’appareil photo du téléphone
                  </button>
                )}
                {etat !== 'absent' && (
                  <button onClick={() => (tap(), void demarrer(face))} className="presse flex min-h-12 items-center justify-center rounded-full bg-white/15 px-4 text-sous font-bold text-white">
                    Réessayer
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 1× · 2× */}
          {etat === 'pret' && zooms.length > 1 && compte === null && !enregistre && !clip && (
            <div className="appareil-zoom absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-black/55 p-1 backdrop-blur-md" role="group" aria-label="Zoom">
              <span aria-hidden="true" className="pointer-events-none absolute left-1 top-1 h-11 w-11 rounded-full bg-white shadow-xs transition-transform duration-220 ease-out motion-reduce:transition-none" style={{ transform: `translateX(${zooms.indexOf(zoom) * 48}px)` }} />
              {zooms.map((z) => (
                <button
                  key={z}
                  onClick={() => void choisirZoom(z)}
                  disabled={zoomEnCours || captureEnCours}
                  aria-pressed={zoom === z}
                  className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-note font-bold transition-colors motion-reduce:transition-none ${zoom === z ? 'text-encre' : 'text-white'}`}
                >
                  {z}×
                </button>
              ))}
            </div>
          )}

          {/* le retardateur : le compte à rebours, en grand */}
          {compte !== null && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/20" role="timer" aria-live="polite">
              <span key={compte} className="appareil-compte flex h-24 w-24 items-center justify-center rounded-full bg-black/50 font-rond text-[64px] font-extrabold leading-none tabular-nums text-white backdrop-blur-md">
                {compte}
              </span>
              <span className="mt-2 rounded-full bg-black/35 px-3.5 py-1.5 text-sous font-semibold text-white backdrop-blur-md">{compte === 1 ? 'Souriez !' : 'Tout le monde dans le cadre'}</span>
            </div>
          )}

        </div>

        {/* la vidéo prise : elle se rejoue en boucle dans le cadre ; un toucher sur le haut-parleur met le son */}
        {clip && <ClipRejoue url={clip.url} duree={clip.duree} maxS={maxS} />}

        {/* la photo prise : un Polaroid qui se pose, net, avec l’éclair du déclic */}
        {photo && (
          <div className="absolute inset-0 flex items-center justify-center">
          <figure className="relative rounded-md flex max-h-full min-w-0 flex-col bg-white p-[10px] pb-0 shadow-[0_22px_48px_-18px_rgba(36,16,110,0.5)]" style={{ width: 'calc(var(--cadre) - 44px)' }}>
            <img src={photo.url} alt="La photo que tu viens de prendre" className="polaroid-image block min-h-0 aspect-3/4 w-full object-contain" />
            <figcaption className="grid min-h-[46px] shrink-0 place-items-center whitespace-normal px-1 py-1.5 text-center font-rond text-sous font-bold leading-snug text-brume [overflow-wrap:anywhere]">{consigne ?? dateDuJour}</figcaption>
          </figure>
          </div>
        )}
        {/* Au-dessus du viseur ET du tirage, afin que l'éclair ne soit pas coupé par le changement d'état. */}
        {eclair > 0 && <span key={eclair} className="appareil-eclair pointer-events-none absolute inset-0 z-10 rounded-[30px] bg-white" aria-hidden="true" />}
      </div>

      {/* en bas : la photothèque, le déclencheur, la caméra de face ; ou, la photo prise, la garder ou la reprendre */}
      {/* (deux rangées bien distinctes : sinon le déclencheur glissait à gauche en s'effaçant) */}
      {erreurCapture && <p role="alert" className="px-4 text-center text-note text-encre">Photo non prise. Réessaie.</p>}
      {erreurGarde && <p role="alert" className="px-4 text-center text-note text-encre">Impossible de préparer cette image.</p>}
      {pris ? (
        <div key="prise" className="flex min-h-0 flex-1 items-center gap-3 px-5 py-3">
          <button onClick={reprendre} disabled={depart} className="presse flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-carte text-corps font-bold text-encre shadow-carte">
            <RotateCcw size={19} strokeWidth={2.5} /> {clip ? 'Refaire' : 'Reprendre'}
          </button>
          <button onClick={() => void garder()} disabled={depart} className="presse ios-primary flex min-h-[56px] flex-[1.35] items-center justify-center gap-2 rounded-full text-corps font-bold text-white">
            <Check size={20} strokeWidth={2.8} /> {clip ? 'Utiliser la vidéo' : depart ? 'Préparation de l’image…' : 'Utiliser la photo'}
          </button>
        </div>
      ) : (
        <div key="visee" className={`grid min-h-0 flex-1 grid-cols-3 items-center px-6 py-3 ${fautVoirAilleurs ? 'invisible' : ''}`}>
          <div className="flex justify-start">
            {galerie && (
              <button onClick={() => (tap(), fin('galerie'))} disabled={compte !== null || enregistre || captureEnCours} className="presse flex w-[76px] flex-col items-center gap-1.5 disabled:opacity-40">
                <span className="flex h-[52px] w-[52px] items-center justify-center rounded-[17px] bg-carte text-teinte shadow-carte">
                  <Images size={22} strokeWidth={2.3} />
                </span>
                <span className="text-legende font-semibold text-brume">Photothèque</span>
              </button>
            )}
          </div>
          <div className="flex justify-center">
            <button
              ref={declencheur}
              data-calme
              onClick={declencher}
              disabled={etat !== 'pret' || (!imagePrete && compte === null && !enregistre) || zoomEnCours || captureEnCours}
              aria-label={
                compte !== null
                  ? 'Annuler le retardateur'
                  : filmer
                    ? enregistre ? 'Arrêter la vidéo' : tempsRetardateur ? `Filmer dans ${retardateur} secondes` : 'Filmer'
                    : tempsRetardateur ? `Prendre la photo dans ${retardateur} secondes` : 'Prendre la photo'
              }
              className="appareil-declencheur relative flex h-[84px] w-[84px] items-center justify-center rounded-full bg-carte shadow-[0_8px_22px_-8px_rgba(36,16,110,0.45)] disabled:opacity-50"
            >
              {/* filmer : l'anneau se remplit avec le temps qui passe */}
              {filmer && (
                <svg className="pointer-events-none absolute inset-0 -rotate-90" viewBox="0 0 84 84" aria-hidden="true">
                  <circle cx="42" cy="42" r="39" fill="none" stroke="#EEE9FB" strokeWidth="4" />
                  <circle cx="42" cy="42" r="39" fill="none" stroke="#FF5C8A" strokeWidth="4" strokeLinecap="round" strokeDasharray={2 * Math.PI * 39} strokeDashoffset={2 * Math.PI * 39 * (1 - ecoule / maxS)} style={{ transition: 'stroke-dashoffset 0.1s linear' }} />
                </svg>
              )}
              <span
                className="flex items-center justify-center text-white transition-[width,height,border-radius,background] duration-200"
                style={
                  enregistre
                    ? { width: 30, height: 30, borderRadius: 9, background: '#FF5C8A' }
                    : { width: 66, height: 66, borderRadius: 999, background: compte !== null ? '#B63855' : filmer ? 'linear-gradient(140deg, #FF86A8 0%, #F0507F 100%)' : 'linear-gradient(140deg, #8E6CF0 0%, #6646CC 100%)' }
                }
              >
                {compte !== null && <X size={28} strokeWidth={2.8} />}
              </span>
            </button>
          </div>
          <div className="flex justify-end">
            {deuxFaces && (
              <button onClick={retourner} disabled={etat !== 'pret' || compte !== null || enregistre || zoomEnCours || captureEnCours} className="presse flex w-[76px] flex-col items-center gap-1.5 disabled:opacity-40" aria-label={face === 'environment' ? 'Passer à la caméra de face' : 'Passer à la caméra de dos'}>
                <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-carte text-teinte shadow-carte">
                  <SwitchCamera key={rotationCamera} size={22} strokeWidth={2.3} className={rotationCamera ? "appareil-tourne" : undefined} />
                </span>
                <span className="text-legende font-semibold text-brume" aria-hidden="true">Retourner</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/** 0:07 */
const duree = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** La vidéo qu'on vient de filmer, rejouée en boucle dans le cadre (sans le son, comme dans le fil ; un toucher le met).
 *  Elle se pose en fondu sur la dernière image figée quand sa première image est prête : rien ne saute ni ne clignote
 *  (Elisa, 29 nov.). Même forme que le cadre : pas de bords noirs. En bas, sa durée et où on en est (« 0:04 / 0:12 »),
 *  avec le maximum permis : on voit qu'elle tient dans les 30 secondes. */
function ClipRejoue({ url, duree, maxS }: { url: string; duree: number; maxS: number }) {
  const v = useRef<HTMLVideoElement>(null)
  const [son, setSon] = useState(false)
  const [prete, setPrete] = useState(false)
  const [t, setT] = useState(0)
  // sans le son tant qu'on ne le demande pas : réglé sur l'élément lui-même (sinon iOS refuse de la lancer seule)
  useEffect(() => {
    const e = v.current
    if (!e) return
    e.muted = !son
    void e.play().catch(() => undefined)
  }, [son, url])
  // la durée du fichier quand elle est connue, sinon le temps filmé
  const total = (() => {
    const d = v.current?.duration
    return d && Number.isFinite(d) && d > 0 ? d : duree
  })()
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[30px] transition-opacity duration-300" style={{ opacity: prete ? 1 : 0 }}>
      <video
        ref={v}
        src={url}
        autoPlay
        loop
        muted
        playsInline
        disablePictureInPicture
        controls={false}
        onPlaying={() => setPrete(true)}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        className="appareil-clip absolute inset-0 h-full w-full object-cover"
        aria-label={`La vidéo que tu viens de filmer, ${Math.round(total)} secondes`}
      />
      {/* en bas : la durée, et un trait qui avance pendant qu'elle se rejoue */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-black/45 to-transparent" aria-hidden="true" />
      <div className="absolute inset-x-3 bottom-3 flex items-center gap-2.5">
        <div className="min-w-0 flex-1" aria-hidden="true">
          <p className="mb-1.5 text-note font-bold tabular-nums text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.35)]">
            {duree0(Math.min(t, total))} <span className="font-semibold text-white/70">/ {duree0(total)} · {duree0(maxS)} au plus</span>
          </p>
          <span className="block h-1 overflow-hidden rounded-full bg-white/30">
            <span className="block h-full rounded-full bg-white" style={{ width: `${total ? Math.min(100, (t / total) * 100) : 0}%`, transition: 'width 0.25s linear' }} />
          </span>
        </div>
        <button
          onClick={() => {
            select()
            setSon((x) => !x)
          }}
          aria-pressed={son}
          aria-label={son ? 'Couper le son' : 'Mettre le son'}
          className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md"
        >
          {son ? <Volume2 size={20} strokeWidth={2.4} /> : <VolumeX size={20} strokeWidth={2.4} />}
        </button>
      </div>
    </div>
  )
}
const duree0 = (s: number) => duree(Math.round(s))
