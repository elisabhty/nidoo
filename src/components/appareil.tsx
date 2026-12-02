// L'appareil photo de Nidoo (Elisa, 27 novembre : « améliore l'UI UX en mode Nidoo quand on prend une photo ») :
// plus l'écran noir de l'iPhone, mais un appareil aux couleurs de la maison. Le cadre arrondi et le défi du jour
// posé sur l'image ; un déclencheur violet ; le retardateur pour la photo de famille (le compte à
// rebours s'affiche en grand) ; puis la photo qui se développe comme un Polaroid, avant de la garder ou de la reprendre.
// L'image vient de la caméra du téléphone (getUserMedia : la coque iOS l'autorise déjà, rien de natif à changer).
// Pas de caméra ici (ordinateur) ou pas d'autorisation : la photothèque, ou l'appareil de l'iPhone.
// Filmer aussi (Elisa, 29 novembre : « le filmer une vidéo n'est pas dans l'UX de Nidoo ») : le même appareil, le
// déclencheur devient un bouton d'enregistrement, un anneau montre le temps qui reste, puis la vidéo se rejoue avant
// de la garder ou de la refaire (MediaRecorder ; le micro est déjà autorisé par la coque, pour les vocaux).
import { Check, Images, RotateCcw, SwitchCamera, Timer, Volume2, VolumeX, X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { choc, select, success, tap, warn } from '../lib/haptic'

/** La photo prise ; « galerie » : la personne préfère sa photothèque ; « natif » : pas de caméra possible ici,
 *  on passe par l'appareil du téléphone ; null : fermé sans photo. */
export type ReponseAppareil = File | 'galerie' | 'natif' | null
type Options = { titre?: string; consigne?: string; galerie?: boolean }
type Demande = Options & { video?: { maxS: number }; resolve: (r: ReponseAppareil) => void }

let ouvrir: ((d: Demande) => void) | null = null

/** Ouvre l'appareil photo de Nidoo, par-dessus tout le reste. */
export function prendrePhoto(o: Options = {}): Promise<ReponseAppareil> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return Promise.resolve('natif')
  return new Promise((resolve) => (ouvrir ? ouvrir({ ...o, resolve }) : resolve('natif')))
}

/** Les formats que le téléphone sait enregistrer, du préféré (l'iPhone : MP4) au plus courant ailleurs. */
const FORMATS_VIDEO = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
const formatVideo = () => (typeof MediaRecorder === 'undefined' ? null : FORMATS_VIDEO.find((f) => MediaRecorder.isTypeSupported?.(f)) ?? '')

/** Filme une vidéo avec l'appareil de Nidoo (maxS secondes au plus). */
export function filmerVideo(o: Options & { maxS: number }): Promise<ReponseAppareil> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || formatVideo() === null) return Promise.resolve('natif')
  const { maxS, ...reste } = o
  return new Promise((resolve) => (ouvrir ? ouvrir({ ...reste, video: { maxS }, resolve }) : resolve('natif')))
}

/** À poser une fois, en haut de l'appli. */
export function AppareilHote() {
  const [demande, setDemande] = useState<Demande | null>(null)
  const [n, setN] = useState(0)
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
        setDemande(null)
      }}
    />
  )
}

type Etat = 'allume' | 'pret' | 'refuse' | 'absent' | 'erreur'
type Face = 'environment' | 'user'
const RETARDATEURS = [0, 3, 10] as const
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
  const [face, setFace] = useState<Face>('environment')
  const [deuxFaces, setDeuxFaces] = useState(true)
  const [zooms, setZooms] = useState<number[]>([])
  const [zoom, setZoom] = useState(1)
  const [zoomNatif, setZoomNatif] = useState(false)
  const [retardateur, setRetardateur] = useState<(typeof RETARDATEURS)[number]>(0)
  const [compte, setCompte] = useState<number | null>(null)
  const [eclair, setEclair] = useState(0)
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
  // ce qu'on vient de régler, dit sur l'image un court instant (« Retardateur : 3 secondes »)
  const [annonce, setAnnonce] = useState<{ n: number; texte: string } | null>(null)
  useEffect(() => {
    if (!annonce) return
    const t = window.setTimeout(() => setAnnonce(null), 1500)
    return () => window.clearTimeout(t)
  }, [annonce])
  const minuteur = useRef<number | null>(null)
  // la caméra en cours, pour la rallumer au retour dans l'appli
  const faceRef = useRef<Face>(face)
  faceRef.current = face

  const arreter = () => {
    flux.current?.getTracks().forEach((t) => t.stop())
    flux.current = null
  }

  const demarrer = async (f: Face) => {
    arreter()
    setEtat('allume')
    setZooms([])
    setZoom(1)
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        // une vidéo : le son aussi, et une image plus légère (elle part dans le fil)
        audio: filmer,
        video: filmer ? { facingMode: { ideal: f }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } : { facingMode: { ideal: f }, width: { ideal: 1920 }, height: { ideal: 1440 } },
      })
      if (!vivant.current) return s.getTracks().forEach((t) => t.stop())
      flux.current = s
      const piste = s.getVideoTracks()[0]
      piste?.addEventListener('ended', () => vivant.current && document.visibilityState === 'visible' && void demarrer(f))
      const v = video.current
      if (v) {
        if (filmer) {
          const lire = () => !formeFigee.current && v.videoWidth && v.videoHeight && setForme(Math.min(4 / 3, Math.max(9 / 16, v.videoWidth / v.videoHeight)))
          v.onloadedmetadata = lire
          v.onresize = lire
        }
        v.srcObject = s
        await v.play().catch(() => undefined)
      }
      // le zoom : celui de la caméra quand elle le permet, sinon un recadrage (le cadre et la photo restent fidèles)
      const cap = (piste?.getCapabilities?.() ?? {}) as { zoom?: { min: number; max: number } }
      const natif = !!cap.zoom && cap.zoom.max >= 2
      setZoomNatif(natif)
      // en vidéo, seul le zoom de la caméra compte (un recadrage ne se verrait pas dans le film)
      setZooms(f === 'environment' && (natif || !filmer) ? [1, 2] : [])
      // y a-t-il une autre caméra ? (un ordinateur n'en a souvent qu'une)
      navigator.mediaDevices
        .enumerateDevices()
        .then((d) => vivant.current && setDeuxFaces(d.filter((x) => x.kind === 'videoinput').length > 1))
        .catch(() => undefined)
      setEtat('pret')
      window.setTimeout(() => declencheur.current?.focus({ preventScroll: true }), 50)
    } catch (e) {
      if (!vivant.current) return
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
      if (document.visibilityState !== 'visible') return void (enregistreur.current?.state === 'recording' && enregistreur.current.stop())
      const piste = flux.current?.getVideoTracks()[0]
      if (!piste || piste.readyState === 'ended') void demarrer(faceRef.current)
    }
    document.addEventListener('visibilitychange', retour)
    return () => {
      vivant.current = false
      document.removeEventListener('visibilitychange', retour)
      if (minuteur.current) window.clearInterval(minuteur.current)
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

  // la photo affichée, libérée quand on la reprend ou qu'on s'en va
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo])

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
    tap()
    fin(null)
  }

  const retourner = () => {
    if (etat === 'allume') return
    select()
    const f: Face = face === 'environment' ? 'user' : 'environment'
    setFace(f)
    void demarrer(f)
  }

  const choisirZoom = async (z: number) => {
    select()
    setZoom(z)
    const piste = flux.current?.getVideoTracks()[0]
    if (zoomNatif && piste) await piste.applyConstraints({ advanced: [{ zoom: z } as MediaTrackConstraintSet] }).catch(() => setZoomNatif(false))
  }

  // ce qu'on voit dans le cadre, rien de plus : le milieu de l'image en 3 × 4 (et recadré si zoom sans la caméra)
  const capturer = async () => {
    const v = video.current
    if (!v || !v.videoWidth || occupe.current) return
    occupe.current = true
    choc()
    setEclair((x) => x + 1)
    const vw = v.videoWidth
    const vh = v.videoHeight
    let sw = vw
    let sh = vh
    if (vw / vh > LARGEUR_SUR_HAUTEUR) sw = Math.round(vh * LARGEUR_SUR_HAUTEUR)
    else sh = Math.round(vw / LARGEUR_SUR_HAUTEUR)
    const z = zoomNatif ? 1 : zoom
    const cw = Math.round(sw / z)
    const ch = Math.round(sh / z)
    const sx = Math.round((vw - cw) / 2)
    const sy = Math.round((vh - ch) / 2)
    const c = document.createElement('canvas')
    c.width = cw
    c.height = ch
    const ctx = c.getContext('2d')
    if (!ctx) {
      occupe.current = false
      return
    }
    // la caméra de face : la photo comme dans le miroir, telle qu'on s'est vu
    if (face === 'user') {
      ctx.translate(cw, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(v, sx, sy, cw, ch, 0, 0, cw, ch)
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.92))
    occupe.current = false
    if (!blob || !vivant.current) return
    setPhoto({ blob, url: URL.createObjectURL(blob) })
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
    if (minuteur.current) window.clearInterval(minuteur.current)
    minuteur.current = null
    setCompte(null)
  }

  const declencher = () => {
    if (etat !== 'pret' || pris) return
    if (enregistre) return arreterFilm()
    if (compte !== null) {
      select()
      return annulerCompte()
    }
    const partir = () => (filmer ? lancerFilm() : void capturer())
    if (!retardateur) return partir()
    tap()
    let reste: number = retardateur
    setCompte(reste)
    minuteur.current = window.setInterval(() => {
      reste -= 1
      if (reste <= 0) {
        annulerCompte()
        partir()
      } else {
        tap()
        setCompte(reste)
      }
    }, 1000)
  }

  const reprendre = () => {
    tap()
    setPhoto(null)
    setClip(null)
    setGele(false)
    setEcoule(0)
    formeFigee.current = false
  }

  const garder = () => {
    if (clip) {
      success()
      const ext = clip.type.includes('webm') ? 'webm' : 'mp4'
      return fin(new File([clip.blob], `nidoo-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${ext}`, { type: clip.type.split(';')[0] }))
    }
    if (!photo) return
    success()
    const nom = `nidoo-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.jpg`
    fin(new File([photo.blob], nom, { type: 'image/jpeg' }))
  }

  const dateDuJour = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
  const ilFautDeLaLumiere = etat === 'allume'
  const fautVoirAilleurs = etat === 'refuse' || etat === 'absent' || etat === 'erreur'
  const tempsRetardateur = retardateur ? `${retardateur} s` : null

  return (
    <div
      className="appareil absolute inset-0 z-[65] flex flex-col bg-fond text-encre"
      role="dialog"
      aria-modal="true"
      aria-label={titre}
      // le cadre : toute la largeur, ou ce que laisse la hauteur une fois le haut (56) et les boutons (176) posés
      style={{ paddingTop: 'var(--sat)', paddingBottom: 'var(--sab)', containerType: 'size', '--cadre': `min(calc(100cqw - 32px), calc((100cqh - 232px) * ${filmer ? forme : 0.75}))` } as CSSProperties}
    >
      {/* en haut : fermer, ce qu'on photographie, le retardateur */}
      {/* le titre est centré sur l'écran, quoi qu'il y ait sur les côtés : rien ne bouge quand le retardateur change
          (Elisa, 27 novembre : « le texte bouge ») */}
      <div className="relative flex h-[56px] shrink-0 items-center justify-between px-4">
        <button onClick={fermer} className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-carte text-encre shadow-carte" aria-label="Fermer l’appareil photo">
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
              const suivant = RETARDATEURS[(RETARDATEURS.indexOf(retardateur) + 1) % RETARDATEURS.length]
              setRetardateur(suivant)
              setAnnonce({ n: Date.now(), texte: suivant ? `Retardateur : ${suivant} secondes` : 'Retardateur coupé' })
            }}
            className={`presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-carte transition-colors ${retardateur ? 'bg-teinte text-white' : 'bg-carte text-encre'}`}
            aria-label={compte !== null ? 'Arrêter le compte à rebours' : retardateur ? `Retardateur : ${retardateur} secondes. Toucher pour changer` : 'Retardateur : coupé. Toucher pour le régler'}
          >
            {tempsRetardateur ? <span className="text-note font-extrabold leading-none">{tempsRetardateur}</span> : <Timer size={20} strokeWidth={2.4} />}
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
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover transition-[opacity,filter] duration-300 ${ilFautDeLaLumiere ? 'opacity-0' : 'opacity-100'}`}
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

          {/* ce qu'on photographie, posé sur l'image */}
          {consigne && etat === 'pret' && !enregistre && !clip && (
            <p className="absolute left-1/2 top-3 flex max-w-[88%] -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/40 px-3.5 py-1.5 text-note font-semibold text-white backdrop-blur-md">
              <span aria-hidden="true">📸</span>
              <span className="truncate">{consigne}</span>
            </p>
          )}

          {annonce && etat === 'pret' && compte === null && (
            <p key={annonce.n} role="status" className="appareil-annonce absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-black/45 px-4 py-2 text-sous font-bold text-white backdrop-blur-md">
              {annonce.texte}
            </p>
          )}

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
              <p className="mt-1.5 text-sous text-white/80 [text-wrap:pretty]">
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
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-black/35 p-1 backdrop-blur-md" role="group" aria-label="Zoom">
              {zooms.map((z) => (
                <button
                  key={z}
                  onClick={() => void choisirZoom(z)}
                  aria-pressed={zoom === z}
                  className={`presse cible flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-note font-bold transition-colors ${zoom === z ? 'bg-white text-encre' : 'text-white'}`}
                >
                  {z}×
                </button>
              ))}
            </div>
          )}

          {/* le retardateur : le compte à rebours, en grand */}
          {compte !== null && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/15" aria-live="assertive">
              <span key={compte} className="anim-pop font-rond text-[120px] font-extrabold leading-none text-white [text-shadow:0_4px_24px_rgba(0,0,0,0.35)]">
                {compte}
              </span>
              <span className="mt-2 rounded-full bg-black/35 px-3.5 py-1.5 text-sous font-semibold text-white backdrop-blur-md">{compte === 1 ? 'Souriez !' : 'Tout le monde dans le cadre'}</span>
            </div>
          )}

          {/* le petit éclair blanc du déclic */}
          {eclair > 0 && <span key={eclair} className="appareil-eclair pointer-events-none absolute inset-0 bg-white" aria-hidden="true" />}
        </div>

        {/* la vidéo prise : elle se rejoue en boucle dans le cadre ; un toucher sur le haut-parleur met le son */}
        {clip && <ClipRejoue url={clip.url} duree={clip.duree} maxS={maxS} />}

        {/* la photo prise : un Polaroid qui se pose, net, avec l’éclair du déclic */}
        {photo && (
          <div className="absolute inset-0 flex items-center justify-center">
          <figure className="polaroid bg-white p-[10px] pb-0 shadow-[0_22px_48px_-18px_rgba(36,16,110,0.5)]" style={{ width: 'calc(var(--cadre) - 44px)' }}>
            <img src={photo.url} alt="La photo que tu viens de prendre" className="polaroid-image block aspect-[3/4] w-full object-cover" />
            <figcaption className="flex h-[46px] items-center justify-center truncate px-2 text-center font-rond text-sous font-bold text-brume">{consigne ?? dateDuJour}</figcaption>
          </figure>
          </div>
        )}
      </div>

      {/* en bas : la photothèque, le déclencheur, la caméra de face ; ou, la photo prise, la garder ou la reprendre */}
      {pris ? (
        <div className="flex min-h-0 flex-1 items-center gap-3 px-5 py-3">
          <button onClick={reprendre} className="presse flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-carte text-corps font-bold text-encre shadow-carte">
            <RotateCcw size={19} strokeWidth={2.5} /> {clip ? 'Refaire' : 'Reprendre'}
          </button>
          <button onClick={garder} className="presse ios-primary flex min-h-[56px] flex-[1.35] items-center justify-center gap-2 rounded-full text-corps font-bold text-white">
            <Check size={20} strokeWidth={2.8} /> {clip ? 'Utiliser la vidéo' : 'Utiliser la photo'}
          </button>
        </div>
      ) : (
        <div className={`grid min-h-0 flex-1 grid-cols-3 items-center px-6 py-3 ${fautVoirAilleurs ? 'invisible' : ''}`}>
          <div className="flex justify-start">
            {galerie && (
              <button onClick={() => (tap(), fin('galerie'))} disabled={compte !== null || enregistre} className="presse flex w-[76px] flex-col items-center gap-1.5 disabled:opacity-40">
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
              disabled={etat !== 'pret'}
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
                    : { width: 66, height: 66, borderRadius: 999, background: filmer ? 'linear-gradient(140deg, #FF86A8 0%, #F0507F 100%)' : 'linear-gradient(140deg, #8E6CF0 0%, #6646CC 100%)' }
                }
              >
                {compte !== null && <X size={28} strokeWidth={2.8} />}
              </span>
            </button>
          </div>
          <div className="flex justify-end">
            {deuxFaces && (
              <button onClick={retourner} disabled={etat !== 'pret' || compte !== null || enregistre} className="presse flex w-[76px] flex-col items-center gap-1.5 disabled:opacity-40" aria-label={face === 'environment' ? 'Passer à la caméra de face' : 'Passer à la caméra de dos'}>
                <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-carte text-teinte shadow-carte">
                  <SwitchCamera key={face} size={22} strokeWidth={2.3} className="appareil-tourne" />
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
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent" aria-hidden="true" />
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
