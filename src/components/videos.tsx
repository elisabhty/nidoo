// Les vidéos à l'écran : couper le passage à garder (comme sur Snap), préparer la vidéo qu'on va envoyer (avec sa
// progression), et la regarder dans le fil.
import { Image as ImageIcon, Maximize2, Pause, Play, RotateCcw, Scissors, Trash2, Volume2, VolumeX, X } from 'lucide-react'
import { Cadrage, imageCadree } from './cadrage'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as PE } from 'react'
import { createPortal } from 'react-dom'
import { select, tap } from '../lib/haptic'
import { sonsActives } from '../lib/sons'
import type { Moment } from '../lib/types'
import { dureeEnMots, infosVideo, mmss, preparerVideo, texteErreurVideo, vignettes, type Extrait, type Preparation } from '../lib/video'
import { useGlisserPourFermer } from '../lib/glisserFermer'

export type VideoEnCours = {
  /** la vidéo choisie (pour l'aperçu pendant la préparation, et pour la recouper) */
  fichier: Blob
  url: string
  dureeOrigine: number
  extrait: Extrait | null
  etat: 'prep' | 'pret'
  progres: number
  prep?: Preparation
  /** la vidéo préparée et son affiche, pour l'aperçu */
  urlPrete?: string
  afficheUrl?: string
}

type ACouper = { fichier: Blob; duree: number; extrait: Extrait }

/** Choisir une vidéo, choisir le passage à garder si elle dure plus de `maxS` secondes (comme sur Snap), la préparer
 *  (720p) et suivre la préparation. */
export function useVideoAPreparer(maxS: number | null, onErreur: (message: string) => void) {
  const [video, setVideo] = useState<VideoEnCours | null>(null)
  const [coupe, setCoupe] = useState<ACouper | null>(null)
  const ctrl = useRef<AbortController | null>(null)
  const urls = useRef<string[]>([])
  const garder = (u: string) => (urls.current.push(u), u)
  const liberer = () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u))
    urls.current = []
  }
  useEffect(
    () => () => {
      ctrl.current?.abort()
      liberer()
    },
    [],
  )

  const retirer = () => {
    ctrl.current?.abort()
    ctrl.current = null
    liberer()
    setVideo(null)
    setCoupe(null)
  }

  const preparer = async (f: Blob, dureeOrigine: number, extrait: Extrait | null) => {
    ctrl.current?.abort()
    liberer()
    const c = new AbortController()
    ctrl.current = c
    const url = garder(URL.createObjectURL(f))
    setVideo({ fichier: f, url, dureeOrigine, extrait, etat: 'prep', progres: 0 })
    try {
      const prep = await preparerVideo(f, {
        maxS,
        extrait,
        signal: c.signal,
        onProgres: (p) => !c.signal.aborted && setVideo((x) => (x && x.url === url ? { ...x, progres: p } : x)),
      })
      if (c.signal.aborted) return
      const urlPrete = garder(URL.createObjectURL(prep.blob))
      const afficheUrl = prep.affiche ? garder(URL.createObjectURL(prep.affiche)) : undefined
      setVideo((x) => (x && x.url === url ? { ...x, etat: 'pret', progres: 1, prep, urlPrete, afficheUrl } : x))
    } catch (e) {
      if (c.signal.aborted) return
      const m = texteErreurVideo(e, maxS)
      if (m) onErreur(m)
      retirer()
    }
  }

  /** Une vidéo choisie : trop longue, on choisit d'abord le passage à garder. */
  const lancer = async (f: Blob) => {
    retirer()
    const infos = await infosVideo(f).catch(() => null)
    if (infos && maxS !== null && infos.duree > maxS + 0.25) {
      setCoupe({ fichier: f, duree: infos.duree, extrait: { debut: 0, fin: maxS } })
      return
    }
    void preparer(f, infos?.duree ?? 0, null)
  }

  /** Couper la vidéo déjà choisie (raccourcir, choisir un autre passage). */
  const recouper = () => {
    if (!video?.dureeOrigine) return
    const d = video.dureeOrigine
    setCoupe({ fichier: video.fichier, duree: d, extrait: video.extrait ?? { debut: 0, fin: Math.min(d, maxS ?? d) } })
  }

  const validerCoupe = (e: Extrait) => {
    const c = coupe
    setCoupe(null)
    if (!c) return
    const entiere = e.debut <= 0.05 && e.fin >= c.duree - 0.05
    void preparer(c.fichier, c.duree, entiere ? null : e)
  }

  /** Une autre affiche, prise dans la vidéo et cadrée : c'est elle qui montre la vidéo dans le fil. */
  const changerAffiche = (b: Blob) =>
    setVideo((x) => (x && x.prep ? { ...x, prep: { ...x.prep, affiche: b }, afficheUrl: garder(URL.createObjectURL(b)) } : x))

  return {
    video,
    lancer,
    retirer,
    recouper,
    changerAffiche,
    enPreparation: video?.etat === 'prep',
    /** la coupe en cours, à afficher avec <CoupeVideo> */
    coupe: coupe ? { ...coupe, maxS: maxS ?? coupe.duree, valider: validerCoupe, annuler: () => setCoupe(null) } : null,
  }
}

const MIN_S = 1
const NB_IMAGES = 10

/**
 * Couper une vidéo, comme sur Snap : la vidéo en haut, qui tourne en boucle sur le passage gardé ; en bas, la bande
 * des images, avec un cadre à tirer par ses poignées (le début, la fin) ou à faire glisser (le passage entier).
 */
export function CoupeVideo({ fichier, duree, maxS, extrait, valider, annuler }: { fichier: Blob; duree: number; maxS: number; extrait: Extrait; valider: (e: Extrait) => void; annuler: () => void }) {
  const max = Math.min(maxS, duree)
  const [debut, setDebut] = useState(extrait.debut)
  const [fin, setFin] = useState(Math.min(extrait.fin, duree))
  const [instant, setInstant] = useState(extrait.debut)
  const [lecture, setLecture] = useState(true)
  // le son (Elisa, 30 nov. : « entendre le son ») : la vidéo démarre muette (iOS ne laisse pas jouer le son tout seul),
  // un toucher sur le haut-parleur le met
  const [son, setSon] = useState(false)
  const [images, setImages] = useState<(string | null)[]>(() => Array(NB_IMAGES).fill(null))
  const url = useMemo(() => URL.createObjectURL(fichier), [fichier])
  const lecteur = useRef<HTMLVideoElement>(null)
  const bande = useRef<HTMLDivElement>(null)
  const glisse = useRef<{ mode: 'debut' | 'fin' | 'tout'; x0: number; d0: number; f0: number } | null>(null)
  const bornes = useRef({ debut, fin })
  bornes.current = { debut, fin }

  useEffect(() => () => URL.revokeObjectURL(url), [url])
  useEffect(() => {
    const c = new AbortController()
    const crees: string[] = []
    void vignettes(fichier, NB_IMAGES, 28, (i, u) => {
      if (u.startsWith('blob:')) crees.push(u)
      setImages((l) => l.map((x, k) => (k === i ? u : x)))
    }, c.signal)
    return () => {
      c.abort()
      crees.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [fichier])
  useEffect(() => {
    const k = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && annuler()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [annuler])

  // la vidéo tourne en boucle sur le passage gardé
  const auDebut = () => {
    const v = lecteur.current
    if (!v) return
    v.currentTime = bornes.current.debut
    if (lecture) void v.play().catch(() => undefined)
  }
  const temps = () => {
    const v = lecteur.current
    if (!v || glisse.current) return
    setInstant(v.currentTime)
    if (v.currentTime >= bornes.current.fin - 0.04 || v.currentTime < bornes.current.debut - 0.3) v.currentTime = bornes.current.debut
  }
  const basculer = () => {
    const v = lecteur.current
    if (!v) return
    tap()
    if (v.paused) {
      if (v.currentTime < debut || v.currentTime >= fin - 0.05) v.currentTime = debut
      void v.play().catch(() => undefined)
      setLecture(true)
    } else {
      v.pause()
      setLecture(false)
    }
  }

  const pct = (t: number) => `${(t / duree) * 100}%`
  const commencer = (mode: 'debut' | 'fin' | 'tout') => (e: PE<HTMLElement>) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    glisse.current = { mode, x0: e.clientX, d0: debut, f0: fin }
    lecteur.current?.pause()
    select()
  }
  const bouger = (e: PE<HTMLElement>) => {
    const g = glisse.current
    const b = bande.current
    if (!g || !b) return
    const dt = ((e.clientX - g.x0) / b.clientWidth) * duree
    let d = g.d0
    let f = g.f0
    if (g.mode === 'tout') {
      const l = g.f0 - g.d0
      d = Math.min(Math.max(0, g.d0 + dt), duree - l)
      f = d + l
    } else if (g.mode === 'debut') d = Math.min(Math.max(0, f - max, g.d0 + dt), f - MIN_S)
    else f = Math.max(Math.min(duree, d + max, g.f0 + dt), d + MIN_S)
    setDebut(d)
    setFin(f)
    // on montre l'image sous le doigt
    const v = lecteur.current
    const t = g.mode === 'fin' ? Math.max(d, f - 0.05) : d
    if (v) v.currentTime = t
    setInstant(t)
  }
  const lacher = () => {
    if (!glisse.current) return
    glisse.current = null
    select()
    auDebut()
  }
  // au clavier : les flèches déplacent le début, la fin (une seconde)
  const clavier = (mode: 'debut' | 'fin') => (e: KeyboardEvent) => {
    const pas = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0
    if (!pas) return
    e.preventDefault()
    if (mode === 'debut') setDebut((d) => Math.min(Math.max(0, fin - max, d + pas), fin - MIN_S))
    else setFin((f) => Math.max(Math.min(duree, debut + max, f + pas), debut + MIN_S))
  }

  const longueur = fin - debut
  const auMax = longueur >= max - 0.05 && max < duree
  return createPortal(
    <div data-sortie="fondu" className="anim-fondu fixed inset-0 z-96 flex flex-col bg-fond text-encre" role="dialog" aria-modal="true" aria-label="Choisir le passage de la vidéo">
      {/* en haut : fermer, le titre, lecture / pause (comme l'appareil photo de Nidoo) */}
      <div className="relative flex h-[56px] shrink-0 items-center justify-between px-4" style={{ marginTop: 'var(--sat)' }}>
        <button onClick={() => { tap(); annuler() }} className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-carte text-encre shadow-carte" aria-label="Annuler">
          <X size={20} />
        </button>
        <p className="pointer-events-none absolute inset-x-[72px] truncate text-center text-corps font-semibold">Choisis le passage</p>
        <button onClick={basculer} className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-carte text-encre shadow-carte" aria-label={lecture ? 'Mettre en pause' : 'Lire le passage'}>
          {lecture ? <Pause size={18} fill="currentColor" strokeWidth={0} /> : <Play size={18} fill="currentColor" strokeWidth={0} className="ml-0.5" />}
        </button>
      </div>

      {/* la vidéo, en boucle sur le passage gardé ; la toucher : pause / lecture ; en bas à droite, le son */}
      <div className="relative mx-4 mt-1 min-h-0 flex-1">
      <button onClick={basculer} className="absolute inset-0 overflow-hidden rounded-[30px] bg-encre shadow-[0_16px_40px_-18px_rgba(36,16,110,0.55)]" aria-label={lecture ? 'Mettre en pause' : 'Lire le passage'}>
        <video
          ref={lecteur}
          src={url}
          muted={!son}
          playsInline
          autoPlay
          preload="auto"
          onLoadedMetadata={auDebut}
          onTimeUpdate={temps}
          className="absolute inset-0 h-full w-full object-contain"
        />
        <span className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-black/40 px-3.5 py-1.5 text-note font-semibold tabular-nums text-white backdrop-blur-md">
          {mmss(debut)} → {mmss(fin)}
        </span>
        {!lecture && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-teinte shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
              <Play size={28} fill="currentColor" strokeWidth={0} className="ml-1" />
            </span>
          </span>
        )}
      </button>
      <button
        onClick={() => {
          tap()
          const v = lecteur.current
          const s2 = !son
          setSon(s2)
          if (v) {
            v.muted = !s2
            // mettre le son relance aussi la lecture (le toucher le permet, même sur iPhone)
            if (s2 && v.paused) void v.play().then(() => setLecture(true)).catch(() => undefined)
          }
        }}
        aria-pressed={son}
        aria-label={son ? 'Couper le son' : 'Mettre le son'}
        className="presse absolute bottom-3 right-3 flex h-11 items-center gap-1.5 rounded-full bg-black/45 pl-3 pr-3.5 text-note font-semibold text-white backdrop-blur-md"
      >
        {son ? <Volume2 size={18} strokeWidth={2.4} /> : <VolumeX size={18} strokeWidth={2.4} />}
        {son ? 'Son' : 'Mettre le son'}
      </button>
      </div>

      {/* en bas : la bande, la durée gardée, et les boutons */}
      <div className="shrink-0 px-4 pt-4" style={{ paddingBottom: 'calc(var(--sab) + 12px)' }}>
        <div className="rounded-[24px] bg-carte p-3 shadow-carte">
          <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
            <span className="flex min-w-0 items-center gap-2">
              <img src="./art/stickers/panda-heureux.webp" alt="" className="h-7 w-7 shrink-0 object-contain" />
              <span className="truncate text-note font-semibold text-brume">{max < duree ? 'Glisse le cadre violet' : 'Tire les poignées'}</span>
            </span>
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-note font-bold tabular-nums transition-colors ${auMax ? 'bg-teinte text-white' : 'bg-teinte-doux text-teinte-fonce'}`} aria-live="polite">
              {dureeEnMots(Math.round(longueur))}
              {max < duree ? ` / ${dureeEnMots(max)}` : ''}
            </span>
          </div>
          <div ref={bande} className="relative mx-[11px] h-14 touch-none select-none" onPointerMove={bouger} onPointerUp={lacher} onPointerCancel={lacher}>
            {/* les images */}
            <div className="absolute inset-0 flex overflow-hidden rounded-[12px] bg-teinte-doux">
              {images.map((u, k) => (
                <span key={k} className={`h-full min-w-0 flex-1 bg-cover bg-center ${u ? '' : 'animate-pulse bg-teinte-doux'}`} style={u ? { backgroundImage: `url("${u}")` } : undefined} />
              ))}
            </div>
            {/* ce qui n'est pas gardé : voilé */}
            <span className="pointer-events-none absolute inset-y-0 left-0 rounded-l-[12px] bg-carte/75" style={{ width: pct(debut) }} />
            <span className="pointer-events-none absolute inset-y-0 right-0 rounded-r-[12px] bg-carte/75" style={{ width: `${((duree - fin) / duree) * 100}%` }} />
            {/* le cadre : glisser pour déplacer le passage */}
            <div
              className="absolute inset-y-[-3px] cursor-grab rounded-[14px] border-[3px] border-teinte shadow-[0_4px_14px_-4px_rgba(102,70,204,0.55)]"
              style={{ left: pct(debut), width: pct(longueur) }}
              onPointerDown={commencer('tout')}
              aria-hidden="true"
            >
              {/* là où en est la lecture */}
              <span className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 rounded-full bg-white shadow-[0_0_0_1px_rgba(102,70,204,0.45)]" style={{ left: `${Math.min(100, Math.max(0, ((instant - debut) / Math.max(longueur, 0.1)) * 100))}%` }} />
            </div>
            {/* les poignées : le début, la fin */}
            {(['debut', 'fin'] as const).map((mode) => (
              <span
                key={mode}
                role="slider"
                tabIndex={0}
                aria-label={mode === 'debut' ? 'Début du passage' : 'Fin du passage'}
                aria-valuemin={0}
                aria-valuemax={Math.round(duree)}
                aria-valuenow={Math.round(mode === 'debut' ? debut : fin)}
                aria-valuetext={mmss(mode === 'debut' ? debut : fin)}
                onPointerDown={commencer(mode)}
                onKeyDown={clavier(mode)}
                className="absolute inset-y-[-3px] z-10 flex w-11 cursor-ew-resize items-center justify-center rounded-[10px] outline-hidden focus-visible:ring-2 focus-visible:ring-teinte/50"
                style={{ left: `calc(${pct(mode === 'debut' ? debut : fin)} - 22px)` }}
              >
                <span className="flex h-full w-[20px] items-center justify-center rounded-[9px] bg-teinte shadow-[0_2px_8px_rgba(36,16,110,0.35)]">
                  <span className="h-5 w-[3px] rounded-full bg-white/85" />
                </span>
              </span>
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <button onClick={() => { tap(); annuler() }} className="presse flex min-h-[56px] flex-1 items-center justify-center rounded-full bg-carte text-corps font-bold text-encre shadow-carte">
            Annuler
          </button>
          <button onClick={() => { tap(); valider({ debut, fin }) }} className="presse ios-primary flex min-h-[56px] flex-[1.35] items-center justify-center gap-2 rounded-full text-corps font-bold text-white">
            <Scissors size={19} strokeWidth={2.4} /> Garder ce passage
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** L'aperçu de la vidéo qu'on va envoyer : pendant la préparation, un anneau qui se remplit ; ensuite, la vidéo prête,
 *  qu'on peut encore couper. */
export function ApercuVideo({ v, onRetirer, onCouper, onAffiche }: { v: VideoEnCours; onRetirer: () => void; onCouper?: () => void; onAffiche?: (b: Blob) => void }) {
  const [choixAffiche, setChoixAffiche] = useState(false)
  const pct = Math.round(v.progres * 100)
  // L'aperçu a la forme de la vidéo (Elisa, 29 nov. : « je veux pas les bords noirs ») : il attend de la connaître pour
  // apparaître (en fondu), et ne change plus de taille ensuite.
  const [ratio, setRatio] = useState<number | null>(v.prep?.largeur && v.prep.hauteur ? v.prep.largeur / v.prep.hauteur : null)
  const lire = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const { videoWidth: w, videoHeight: h } = e.currentTarget
    if (w && h && !ratio) setRatio(w / h)
  }
  const r = ratio ?? 3 / 4
  // la lecture : notre bouton, pas celui d'iOS ; un trait en bas avance pendant qu'elle se joue
  const el = useRef<HTMLVideoElement>(null)
  const [joue, setJoue] = useState(false)
  // arrivée à la fin : le bouton du milieu devient « revoir » (Elisa, 30 nov.)
  const [finie, setFinie] = useState(false)
  const [t, setT] = useState(0)
  const total = v.prep?.duree ?? v.dureeOrigine
  const basculer = () => {
    const e = el.current
    if (!e) return
    tap()
    if (e.paused) void e.play().catch(() => undefined)
    else e.pause()
  }
  return (
    <>
    <div
      className="relative mx-auto mt-2 overflow-hidden rounded-groupe bg-black transition-opacity duration-200"
      style={{ aspectRatio: String(r), width: `min(100%, ${Math.round(360 * r)}px)`, opacity: ratio ? 1 : 0 }}
    >
      {v.etat === 'pret' && v.urlPrete ? (
        <>
          <video
            ref={el}
            key={v.urlPrete}
            src={v.urlPrete}
            poster={v.afficheUrl}
            playsInline
            preload="metadata"
            controls={false}
            onLoadedMetadata={lire}
            onPlay={() => (setJoue(true), setFinie(false))}
            onPause={() => setJoue(false)}
            onEnded={() => (setJoue(false), setFinie(true))}
            onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
            onClick={basculer}
            className="appareil-clip absolute inset-0 h-full w-full object-cover"
          />
          {!joue && (
            <button onClick={basculer} className="absolute inset-0 flex items-center justify-center" aria-label={finie ? 'Revoir la vidéo' : `Regarder la vidéo, ${dureeEnMots(total)}`}>
              <span key={String(finie)} className="anim-pop flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-teinte shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
                {finie ? <RotateCcw size={21} strokeWidth={2.6} /> : <Play size={21} fill="currentColor" strokeWidth={0} className="ml-0.5" />}
              </span>
            </button>
          )}
          {joue && (
            <span className="pointer-events-none absolute inset-x-3 bottom-3 block h-1 overflow-hidden rounded-full bg-white/35" aria-hidden="true">
              <span className="block h-full rounded-full bg-white" style={{ width: `${total ? Math.min(100, (t / total) * 100) : 0}%`, transition: 'width 0.25s linear' }} />
            </span>
          )}
        </>
      ) : (
        <video key={v.url} src={v.url} muted playsInline preload="metadata" onLoadedMetadata={lire} className="absolute inset-0 h-full w-full object-cover opacity-40" />
      )}
      {v.etat === 'prep' && (
        <div className="absolute inset-0 flex items-center justify-center p-3" role="status" aria-live="polite">
          <div className="anim-pop flex w-full max-w-[250px] flex-col items-center rounded-groupe bg-carte/95 px-4 pb-4 pt-3 text-center text-encre shadow-[0_12px_32px_-12px_rgba(36,16,110,0.45)]">
            <img src="./art/stickers/panda-heureux.webp" alt="" className="anim-flotte h-14 w-14 object-contain" />
            <p className="mt-1 font-rond text-sous font-bold">On prépare ta vidéo…</p>
            <span className="mt-2.5 block h-2 w-full overflow-hidden rounded-full bg-teinte-doux">
              <span className="block h-full rounded-full bg-teinte transition-[width] duration-300 ease-out" style={{ width: `${Math.max(4, pct)}%` }} />
            </span>
            <p className="mt-1.5 text-note tabular-nums text-brume">{pct} %</p>
          </div>
        </div>
      )}
      {/* sa durée et son poids, en bas (en haut, les boutons ; pendant la lecture, le trait qui avance) */}
      {v.etat === 'pret' && v.prep && !joue && (
        <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-black/55 px-2.5 py-1 text-note font-semibold tabular-nums text-white">
          {mmss(v.prep.duree)} · {(v.prep.blob.size / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo
        </span>
      )}
      {/* dans la vidéo (Elisa, 30 nov.) : en haut à gauche, choisir sa couverture (une image prise dedans, cadrée) et
          la couper, l'un sous l'autre pour tenir dans une vidéo étroite ; en haut à droite, la retirer (une poubelle, pas une croix : la croix ferme la fenêtre, Elisa 30 nov.). Pendant la
          lecture, ils s'effacent (un toucher remet en pause et les ramène). */}
      {v.etat === 'pret' && v.prep && !joue && (onAffiche || (onCouper && v.dureeOrigine > MIN_S + 0.5)) && (
        <div className="anim-fondu absolute left-2 top-2 flex flex-col items-start gap-1.5">
          {onAffiche && (
            <button onClick={() => { tap(); setChoixAffiche(true) }} className="presse flex min-h-10 items-center gap-1.5 rounded-full bg-black/55 pl-2.5 pr-3 text-note font-semibold text-white">
              <ImageIcon size={15} strokeWidth={2.4} aria-hidden="true" /> Couverture
            </button>
          )}
          {onCouper && v.dureeOrigine > MIN_S + 0.5 && (
            <button onClick={() => { tap(); onCouper() }} className="presse flex min-h-10 items-center gap-1.5 rounded-full bg-black/55 pl-2.5 pr-3 text-note font-semibold text-white">
              <Scissors size={15} strokeWidth={2.4} aria-hidden="true" /> Raccourcir
            </button>
          )}
        </div>
      )}
      <div className="absolute right-2 top-2 flex gap-2">
        <button onClick={() => { tap(); onRetirer() }} className="presse verre flex h-11 w-11 items-center justify-center rounded-full text-encre" aria-label="Retirer la vidéo">
          <Trash2 size={18} />
        </button>
      </div>
    </div>
    {choixAffiche && v.prep && v.urlPrete && onAffiche && (
      <ChoixAffiche
        url={v.urlPrete}
        fichier={v.prep.blob}
        duree={v.prep.duree}
        onClose={() => setChoixAffiche(false)}
        onAffiche={(b) => {
          onAffiche(b)
          setChoixAffiche(false)
        }}
      />
    )}
    </>
  )
}

/** Une seule vidéo joue à la fois dans le fil : celle qu'on lance arrête les autres. */
const UNE_SEULE = 'nidoo-video-joue'

/** La forme de chaque vidéo déjà vue (largeur / hauteur), gardée sur le téléphone : revenue à l'écran (un autre onglet
 *  de l'album, une note ajoutée), sa boîte a tout de suite la bonne taille, au lieu de partir en 4/3 puis de changer de
 *  hauteur et de pousser ce qui est dessous (Elisa, 19 déc. : « les vidéos sautent »). */
const CLE_FORMES = 'nidoo.videos.formes'
const formes: Map<string, number> = (() => {
  try {
    const brut = JSON.parse(localStorage.getItem(CLE_FORMES) ?? '[]') as [string, number][]
    return new Map(Array.isArray(brut) ? brut.filter(([k, r]) => typeof k === 'string' && r > 0.2 && r < 5) : [])
  } catch {
    return new Map()
  }
})()
function retenirForme(id: string, r: number) {
  if (formes.get(id) === r) return
  formes.delete(id)
  formes.set(id, r)
  // les 300 dernières suffisent
  while (formes.size > 300) formes.delete(formes.keys().next().value as string)
  try {
    localStorage.setItem(CLE_FORMES, JSON.stringify([...formes]))
  } catch {
    /* stockage plein ou refusé : elle restera en mémoire */
  }
}

/** Les petits ronds clairs posés sur la vidéo (son, agrandir) : 44 points à toucher, un rond de 36 à voir. */
function RondVideo({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); tap(); onClick() }}
      className="flex h-11 w-11 items-center justify-center"
      aria-label={label}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/25 backdrop-blur-md">{children}</span>
    </button>
  )
}

/** Une vidéo dans le fil, avec nos boutons (pas ceux d'iOS) : sa forme à elle, sans bords noirs (comme une photo, le
 *  fond clair du fil sur les côtés si elle est en hauteur) ; elle ne se télécharge qu'au moment où on la lance. Un
 *  toucher la met en pause, un trait avance en bas ; le son, et « agrandir » pour la voir en entier sur tout l'écran.
 *  Elle s'arrête quand on la fait sortir de l'écran ou qu'on en lance une autre. */
export function VideoDuFil({ mo }: { mo: Moment }) {
  if (!mo.video_url) return <div className="mt-3 flex aspect-video w-full items-center justify-center bg-remplissage text-sous text-brume">Vidéo indisponible</div>
  return <LecteurVideo id={mo.id} url={mo.video_url} poster={mo.poster_url ?? null} duree={mo.duree ?? 0} />
}

/** Notre lecteur (le fil, les albums) : la forme de la vidéo, nos boutons, jamais ceux d'iOS. Sans affiche (une vidéo
 *  gardée dans un album), sa première image en tient lieu. */
export function LecteurVideo({ id, url, poster, duree = 0, fond = 'transparent' }: { id: string; url: string; poster: string | null; duree?: number; fond?: string }) {
  const el = useRef<HTMLVideoElement>(null)
  const boite = useRef<HTMLDivElement>(null)
  const [lancee, setLancee] = useState(false)
  const [joue, setJoue] = useState(false)
  const [t, setT] = useState(0)
  const [total, setTotal] = useState(duree)
  // les sons de l'appli coupés : la vidéo part muette, son haut-parleur la remet
  const [muet, setMuet] = useState(() => !sonsActives())
  const [ratio, setRatio] = useState<number | null>(() => formes.get(id) ?? null)
  const [enGrand, setEnGrand] = useState(false)
  // arrivée à la fin : « revoir » au milieu (Elisa, 30 nov.)
  const [finie, setFinie] = useState(false)
  // elle sort de l'écran : on l'arrête ; une autre démarre : on l'arrête aussi
  useEffect(() => {
    const b = boite.current
    if (!b || typeof IntersectionObserver === 'undefined') return
    const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) el.current?.pause() }, { threshold: 0.2 })
    o.observe(b)
    const autre = (e: Event) => { if ((e as CustomEvent).detail !== id) el.current?.pause() }
    window.addEventListener(UNE_SEULE, autre)
    return () => { o.disconnect(); window.removeEventListener(UNE_SEULE, autre) }
  }, [id])
  const basculer = () => {
    const v = el.current
    if (!v) return
    tap()
    if (v.paused) {
      setLancee(true)
      window.dispatchEvent(new CustomEvent(UNE_SEULE, { detail: id }))
      // lancée dans le toucher même : iOS la laisse jouer avec le son
      void v.play().catch(() => { v.muted = true; setMuet(true); void v.play().catch(() => undefined) })
    } else v.pause()
  }
  const agrandir = () => {
    el.current?.pause()
    setEnGrand(true)
  }
  const fini = total > 0 ? Math.min(100, (t / total) * 100) : 0
  // sans affiche, la boîte prend la forme de la vidéo dès qu'on la connaît (en fondu) ; avant, 4/3
  const r = ratio ?? 4 / 3
  return (
    <div className="flex justify-center" style={{ background: fond }}>
      <div
        ref={boite}
        // la vidéo a sa forme et ses coins arrondis, sans bandes autour (Elisa, 30 nov.)
        className="relative max-w-full cursor-pointer overflow-hidden rounded-[14px]"
        role="button"
        tabIndex={0}
        aria-label={joue ? 'Mettre la vidéo en pause' : finie ? 'Revoir la vidéo' : `Regarder la vidéo${total ? `, ${dureeEnMots(total)}` : ''}`}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); basculer() } }}
        style={poster ? undefined : { aspectRatio: String(r), width: `min(100%, calc(min(58dvh, 440px) * ${r}))`, opacity: ratio ? 1 : 0, transition: 'opacity 0.2s' }}
        onClick={basculer}
      >
        {poster ? (
          <img src={poster} alt="" loading="lazy" className="block h-auto max-h-[min(58dvh,440px)] w-auto max-w-full" />
        ) : (
          <span className="absolute inset-0 block bg-linear-to-br from-[#3A3358] to-[#17141F]" />
        )}
        <video
          ref={el}
          src={poster ? url : `${url}#t=0.1`}
          poster={poster ?? undefined}
          preload={poster ? 'none' : 'metadata'}
          playsInline
          controls={false}
          muted={muet}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget
            if (v.videoWidth && v.videoHeight) {
              setRatio(v.videoWidth / v.videoHeight)
              retenirForme(id, v.videoWidth / v.videoHeight)
            }
            if (Number.isFinite(v.duration) && v.duration > 0) setTotal(v.duration)
          }}
          onPlay={() => (setJoue(true), setFinie(false))}
          onPause={() => setJoue(false)}
          onEnded={(e) => { setJoue(false); setFinie(true); e.currentTarget.currentTime = 0; setT(0); setLancee(false) }}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
          className={`appareil-clip absolute inset-0 h-full w-full object-cover ${lancee || !poster ? '' : 'opacity-0'}`}
          style={{ maxHeight: 'none' }}
        />
        {!joue && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            {/* plus petit (Elisa, 1er déc. : le bouton « revoir » cachait la vidéo) */}
            <span key={String(finie)} className="anim-pop flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-teinte shadow-[0_6px_16px_rgba(0,0,0,0.25)]">
              {finie ? <RotateCcw size={20} strokeWidth={2.6} /> : <Play size={21} fill="currentColor" strokeWidth={0} className="ml-0.5" />}
            </span>
          </span>
        )}
        {/* une fois lancée : le son, et la voir en entier sur tout l'écran */}
        {lancee && (
          <div className="absolute right-1 top-1 flex">
            <RondVideo onClick={agrandir} label="Voir la vidéo sur tout l'écran"><Maximize2 size={16} strokeWidth={2.4} /></RondVideo>
            <RondVideo onClick={() => { const v = el.current; const m = !muet; if (v) v.muted = m; setMuet(m) }} label={muet ? 'Mettre le son' : 'Couper le son'}>
              {muet ? <VolumeX size={17} strokeWidth={2.4} /> : <Volume2 size={17} strokeWidth={2.4} />}
            </RondVideo>
          </div>
        )}
        {/* la durée (au repos) ; où on en est (en pause) */}
        {!joue && total > 0 && (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-black/55 px-2.5 py-1 text-note font-semibold tabular-nums text-white">
            {lancee ? `${mmss(t)} / ${mmss(total)}` : mmss(total)}
          </span>
        )}
        {lancee && (
          <span className="pointer-events-none absolute inset-x-3 bottom-2 block h-1 overflow-hidden rounded-full bg-white/35" aria-hidden="true">
            <span className="block h-full rounded-full bg-white" style={{ width: `${fini}%`, transition: joue ? 'width 0.25s linear' : 'none' }} />
          </span>
        )}
        <span className="sr-only" aria-live="polite">{joue ? 'Lecture' : lancee ? 'En pause' : ''}</span>
      </div>
      {enGrand && (
        <VideoEnGrand
          url={url}
          poster={poster ?? undefined}
          depart={el.current?.currentTime ?? 0}
          muet={muet}
          onClose={(fin, m) => {
            setEnGrand(false)
            setMuet(m)
            const v = el.current
            if (v) { v.muted = m; if (fin > 0) { v.currentTime = fin; setT(fin); setLancee(true) } }
          }}
        />
      )}
    </div>
  )
}

/** La vidéo en entier sur tout l'écran, avec nos boutons : un toucher met en pause, on avance ou on recule en faisant
 *  glisser le trait du bas ; la croix referme et la vidéo du fil reprend là où on s'est arrêté. */
function VideoEnGrand({ url, poster, depart, muet: muet0, onClose }: { url: string; poster?: string; depart: number; muet: boolean; onClose: (t: number, muet: boolean) => void }) {
  const el = useRef<HTMLVideoElement>(null)
  const [joue, setJoue] = useState(false)
  const [t, setT] = useState(depart)
  const [total, setTotal] = useState(0)
  const [muet, setMuet] = useState(muet0)
  const [finie, setFinie] = useState(false)
  const fermer = () => { tap(); onClose(el.current?.currentTime ?? t, muet) }
  // tirer vers le bas : elle se ferme, comme une photo en grand (Elisa, 1er déc.)
  const g = useGlisserPourFermer(fermer)
  useEffect(() => {
    const k = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onClose(el.current?.currentTime ?? 0, muet)
    window.addEventListener('keydown', k)
    // ouverte d'un toucher : on la lance tout de suite
    const v = el.current
    if (v) {
      v.currentTime = depart
      void v.play().catch(() => { v.muted = true; setMuet(true); void v.play().catch(() => undefined) })
    }
    return () => window.removeEventListener('keydown', k)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const basculer = () => {
    const v = el.current
    if (!v) return
    tap()
    if (v.paused) void v.play().catch(() => undefined)
    else v.pause()
  }
  return createPortal(
    <div data-sortie="fondu" className="anim-fondu fixed inset-0 z-90" role="dialog" aria-label="La vidéo sur tout l'écran" {...g.gestes}>
      <div className="absolute inset-0 bg-[#0B0A10]" style={g.fond} aria-hidden="true" />
      <div className="absolute inset-x-0 flex items-center justify-center px-3" style={{ top: 'calc(var(--sat) + 68px)', bottom: 'calc(var(--sab) + 92px)', touchAction: 'none', ...g.contenu }} onClick={() => !g.vientDeGlisser() && basculer()}>
        <video
          ref={el}
          src={url}
          poster={poster}
          playsInline
          controls={false}
          muted={muet}
          preload="auto"
          onLoadedMetadata={(e) => { const d = e.currentTarget.duration; if (Number.isFinite(d)) setTotal(d) }}
          onPlay={() => (setJoue(true), setFinie(false))}
          onPause={() => setJoue(false)}
          onEnded={() => (setJoue(false), setFinie(true))}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
          className="appareil-clip max-h-full max-w-full rounded-[14px] object-contain"
        />
        {!joue && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span key={String(finie)} className="anim-pop flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-teinte shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
              {finie ? <RotateCcw size={27} strokeWidth={2.6} /> : <Play size={28} fill="currentColor" strokeWidth={0} className="ml-1" />}
            </span>
          </span>
        )}
      </div>
      {/* en bas : où on en est, et le trait qu'on fait glisser pour avancer ou reculer */}
      <div className="absolute inset-x-5 flex items-center gap-3" style={{ bottom: 'calc(var(--sab) + 28px)' }}>
        <span className="w-10 text-right text-note font-semibold tabular-nums text-white/90">{mmss(t)}</span>
        <input
          type="range"
          min={0}
          max={total || 1}
          step={0.05}
          value={Math.min(t, total || 1)}
          onChange={(e) => { const v = el.current; const x = Number(e.target.value); if (v) v.currentTime = x; setT(x) }}
          className="video-trait h-11 flex-1"
          style={{ ['--fini' as string]: `${total ? (t / total) * 100 : 0}%` }}
          aria-label="Avancer ou reculer dans la vidéo"
          aria-valuetext={`${mmss(t)} sur ${mmss(total)}`}
        />
        <span className="w-10 text-note font-semibold tabular-nums text-white/60">{mmss(total)}</span>
      </div>
      <div className="absolute left-3 flex" style={{ top: 'calc(var(--sat) + 12px)' }}>
        <RondVideo onClick={() => { const v = el.current; const m = !muet; if (v) v.muted = m; setMuet(m) }} label={muet ? 'Mettre le son' : 'Couper le son'}>
          {muet ? <VolumeX size={18} strokeWidth={2.4} /> : <Volume2 size={18} strokeWidth={2.4} />}
        </RondVideo>
      </div>
      <button onClick={fermer} className="absolute right-4 flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white shadow-[0_4px_14px_rgba(0,0,0,0.35)] ring-1 ring-white/30 backdrop-blur-md" style={{ top: 'calc(var(--sat) + 12px)' }} aria-label="Fermer">
        <X size={22} />
      </button>
    </div>,
    document.body,
  )
}

/** Choisir l'affiche d'une vidéo (Elisa, 29 nov. : « une photo de couverture prise dans la vidéo ») : on fait glisser
 *  le repère sur la bande des images jusqu'au bon moment, puis on cadre cette image (zoomer, dézoomer). */
function ChoixAffiche({ url, fichier, duree, onClose, onAffiche }: { url: string; fichier: Blob; duree: number; onClose: () => void; onAffiche: (b: Blob) => void }) {
  const el = useRef<HTMLVideoElement>(null)
  const bande = useRef<HTMLDivElement>(null)
  const [t, setT] = useState(0)
  const [images, setImages] = useState<string[]>([])
  const [image, setImage] = useState<Blob | null>(null)
  const [ratio, setRatio] = useState(9 / 16)
  const total = duree || 1
  useEffect(() => {
    const c = new AbortController()
    const faites: string[] = []
    void vignettes(fichier, 8, 56, (i, u) => {
      faites.push(u)
      setImages((x) => {
        const n = [...x]
        n[i] = u
        return n
      })
    }, c.signal)
    return () => {
      c.abort()
      faites.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [fichier])
  const aller = (clientX: number) => {
    const b = bande.current
    const v = el.current
    if (!b || !v) return
    const r = b.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (clientX - r.left) / r.width))
    const nt = x * Math.max(0, total - 0.05)
    setT(nt)
    v.currentTime = nt
  }
  // l'image du moment choisi, à la taille de la vidéo (720p au plus)
  const prendre = async () => {
    const v = el.current
    if (!v || !v.videoWidth) return
    tap()
    const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(v.videoWidth * k)
    c.height = Math.round(v.videoHeight * k)
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height)
    const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.9))
    if (b) setImage(b)
  }
  return createPortal(
    <div data-sortie="fondu" className="anim-fondu fixed inset-0 z-92 flex flex-col bg-[#0B0A10] text-white" role="dialog" aria-modal="true" aria-label="Choisir la couverture de la vidéo">
      <div className="flex items-center justify-between gap-3 px-4" style={{ paddingTop: 'calc(var(--sat) + 10px)' }}>
        <button onClick={() => { tap(); onClose() }} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15" aria-label="Annuler">
          <X size={21} />
        </button>
        <p className="min-w-0 flex-1 truncate text-center text-corps font-semibold">Couverture de la vidéo</p>
        <button onClick={() => void prendre()} className="presse flex h-11 items-center rounded-full bg-teinte px-4 text-sous font-bold text-white">Suivant</button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-6 py-4">
        <video
          ref={el}
          src={url}
          muted
          playsInline
          preload="auto"
          controls={false}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget
            if (v.videoWidth && v.videoHeight) setRatio(v.videoWidth / v.videoHeight)
            v.currentTime = 0.05
          }}
          className="appareil-clip max-h-full max-w-full rounded-[16px] object-contain"
          style={{ aspectRatio: String(ratio) }}
        />
      </div>
      <div className="px-5" style={{ paddingBottom: 'calc(var(--sab) + 18px)' }}>
        <p className="mb-3 text-center text-note text-white/70">Fais glisser le repère jusqu’à la bonne image : {mmss(t)}</p>
        <div
          ref={bande}
          className="relative h-14 touch-none overflow-hidden rounded-[12px] bg-white/10"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); aller(e.clientX) }}
          onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') aller(e.clientX) }}
          role="slider"
          tabIndex={0}
          aria-label="Moment de la vidéo pour la couverture"
          aria-valuemin={0}
          aria-valuemax={Math.round(total)}
          aria-valuenow={Math.round(t)}
          aria-valuetext={mmss(t)}
          onKeyDown={(e) => {
            const v = el.current
            if (!v) return
            const pas = e.key === 'ArrowRight' ? 0.5 : e.key === 'ArrowLeft' ? -0.5 : 0
            if (!pas) return
            const nt = Math.max(0, Math.min(total - 0.05, t + pas))
            setT(nt)
            v.currentTime = nt
          }}
        >
          <div className="flex h-full">
            {Array.from({ length: 8 }, (_, i) => (images[i] ? <img key={i} src={images[i]} alt="" className="h-full min-w-0 flex-1 object-cover" /> : <span key={i} className="h-full flex-1 bg-white/5" />))}
          </div>
          <span
            className="pointer-events-none absolute top-0 h-full w-9 -translate-x-1/2 rounded-[10px] ring-[3px] ring-white shadow-[0_0_0_9999px_rgba(11,10,16,0.45)]"
            style={{ left: `${(t / total) * 100}%` }}
          />
        </div>
      </div>
      {image && (
        <Cadrage
          src={image}
          ratio={ratio}
          titre="Cadrer la couverture"
          valider="Utiliser"
          onClose={() => setImage(null)}
          onCadre={async (c) => onAffiche(await imageCadree(image, ratio, c, 1080))}
        />
      )}
    </div>,
    document.body,
  )
}
