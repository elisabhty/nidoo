import { useEffect, useRef, useState, type CSSProperties } from 'react'
import CLIPS from '../lib/clipsPanda.json'

// Panda et sa flamme, en vrai mouvement (Elisa, 5 déc. : « fais une vidéo… comme avec le chien, mais pour le panda, de
// manière rigolote : une pour le jour allumé et une pour la série complète »). Deux courtes vidéos faites sur
// ElevenLabs à partir de son dessin sur fond vert, détourées par scripts/clip_panda.py : chaque image porte en haut ses
// couleurs et en bas sa transparence, recomposées ici en WebGL sur un canevas posé exactement sur son dessin. La 1re
// image de la vidéo est son dessin (les pattes vides pour le jour, la flamme dans les pattes pour la semaine), la
// dernière est son dessin avec la flamme : on passe de l'un à l'autre sans saut. Si l'iPhone refuse la vidéo (WebGL
// absent, lecture bloquée), on reste sur le dessin et sa flamme qui s'allume en CSS.

export type ClipPanda = {
  src: string
  /** une image de la vidéo : sa moitié haute (les couleurs) ; la moitié basse est la transparence */
  w: number
  h: number
  /** lignes noires entre les deux moitiés */
  entre: number
  fps: number
  images: number
  /** son dessin dans l'image : gauche, haut, largeur, hauteur, en proportion de l'image */
  dessin: [number, number, number, number]
  /** quand la vidéo ne revient pas sur son dessin (bon appétit : la toque et la cuillère), sa dernière image détourée,
   *  posée comme la vidéo : elle reste après la vidéo, et la remplace quand les animations sont réduites */
  fin?: string
}
// jour, semaine : la flamme (serie.tsx) ; coucou : sa tête qui fait coucou au tout premier écran ; victoire : sa danse
// quand on gagne une partie ou le mot mystère ; regal : la fin d'une recette, il goûte et se régale (Elisa, 5 déc. :
// « est-ce qu'on peut animer d'autres choses » → « Coucou de Panda, Jeu gagné, Bon appétit ») ; anniv : il souffle les
// bougies ; bienvenue : un câlin à qui arrive dans la maison ; minuteur : il tape sur sa casserole ; photo : clic, le
// défi photo relevé (Elisa, 6 déc.)
export type NomClip = 'jour' | 'semaine' | 'coucou' | 'victoire' | 'regal' | 'anniv' | 'bienvenue' | 'minuteur' | 'photo'

const TOUS = CLIPS as unknown as Partial<Record<NomClip, ClipPanda>>
export const clipPanda = (nom: NomClip): ClipPanda | null => TOUS[nom] ?? null

/** Le canevas posé sur son dessin, en % de la boîte du dessin (la vidéo déborde autour de lui, là où il saute). */
export function placementClip(c: ClipPanda) {
  const [l, t, w, h] = c.dessin
  return { left: (-l / w) * 100, top: (-t / h) * 100, width: 100 / w, height: 100 / h }
}

const SOMMETS = `attribute vec2 p; varying vec2 uv;
void main() { uv = vec2((p.x + 1.0) * 0.5, (1.0 - p.y) * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`
const PIXELS = `precision mediump float; uniform sampler2D t; uniform float haut; uniform float bas; varying vec2 uv;
void main() {
  vec3 c = texture2D(t, vec2(uv.x, uv.y * haut)).rgb;
  float a = smoothstep(0.03, 0.97, texture2D(t, vec2(uv.x, bas + uv.y * haut)).r);
  gl_FragColor = vec4(c * a, a);
}`

function preparer(toile: HTMLCanvasElement, clip: ClipPanda) {
  const gl = toile.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true })
  if (!gl) return null
  const shader = (type: number, code: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, code)
    gl.compileShader(s)
    return s
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, SOMMETS))
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, PIXELS))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  const total = clip.h * 2 + clip.entre
  // un demi-pixel de retrait : jamais de ligne de l'autre moitié au bord
  gl.uniform1f(gl.getUniformLocation(prog, 'haut'), (clip.h - 0.5) / total)
  gl.uniform1f(gl.getUniformLocation(prog, 'bas'), (clip.h + clip.entre + 0.25) / total)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.clearColor(0, 0, 0, 0)
  return (video: HTMLVideoElement) => {
    gl.viewport(0, 0, toile.width, toile.height)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
}

/** Les derniers instants, fondus dans son dessin (la vidéo ne revient pas toujours pile sur sa pose). */
const FONDU = 0.3

type AvecImage = HTMLVideoElement & { requestVideoFrameCallback?: (f: (t: number, m: { mediaTime: number }) => void) => number }

/** À poser dans la boîte de son dessin. Joue la vidéo une fois après `attente` ms : onDebut quand la 1re image est
 *  dessinée (on cache le dessin), onFondu quand elle commence à s'effacer (le dessin revient dessous), onFin à la fin,
 *  ou tout de suite si la vidéo ne peut pas jouer. */
export function ClipPandaJoue({ clip, attente = 0, onDebut, onFondu, onFin, boucleContinue = false }: { boucleContinue?: boolean; clip: ClipPanda; attente?: number; onDebut: () => void; onFondu: () => void; onFin: () => void }) {
  const toile = useRef<HTMLCanvasElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const rappels = useRef({ onDebut, onFondu, onFin })
  rappels.current = { onDebut, onFondu, onFin }
  useEffect(() => {
    const t = toile.current
    const v = video.current as AvecImage | null
    if (!t || !v) return
    let dessiner: ReturnType<typeof preparer> = null
    try {
      dessiner = preparer(t, clip)
    } catch {
      dessiner = null
    }
    let fini = false
    const finir = () => {
      if (fini) return
      fini = true
      rappels.current.onFin()
    }
    if (!dessiner) {
      finir()
      return
    }
    v.loop = boucleContinue
    v.muted = true
    v.defaultMuted = true
    v.playsInline = true
    v.src = `./${clip.src}`
    v.load()
    const duree = clip.images / clip.fps
    let montre = false
    let fond = false
    let boucle = 0
    const image = (temps: number) => {
      if (fini || !dessiner) return
      try { dessiner(v) } catch { finir(); return }
      if (!montre) {
        montre = true
        t.style.visibility = 'visible'
        rappels.current.onDebut()
      }
      // les derniers instants : son dessin revient dessous, la vidéo s'efface dessus
      const reste = duree - temps
      if (!boucleContinue && reste < FONDU) {
        if (!fond) {
          fond = true
          rappels.current.onFondu()
        }
        t.style.opacity = Math.max(0, reste / FONDU).toFixed(3)
      }
    }
    const suivre = () => {
      if (fini) return
      if (v.requestVideoFrameCallback) {
        v.requestVideoFrameCallback((_, m) => {
          image(m.mediaTime)
          suivre()
        })
      } else {
        boucle = requestAnimationFrame(() => {
          if (v.readyState >= 2) image(v.currentTime)
          suivre()
        })
      }
    }
    const surFin = () => finir()
    v.addEventListener('ended', surFin)
    const depart = window.setTimeout(() => {
      v.play().then(suivre, finir)
    }, attente)
    // filet : si rien n'est venu bien après la durée prévue, on rend la main au dessin
    const filet = window.setTimeout(() => { if (!boucleContinue || !montre) finir() }, attente + duree * 1000 + 2500)
    return () => {
      fini = true
      window.clearTimeout(depart)
      window.clearTimeout(filet)
      cancelAnimationFrame(boucle)
      v.removeEventListener('ended', surFin)
      v.pause()
      v.removeAttribute('src')
      v.load()
    }
  }, [clip, attente, boucleContinue])
  const pl = placementClip(clip)
  return (
    <>
      <canvas
        ref={toile}
        width={clip.w}
        height={clip.h}
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{ left: `${pl.left}%`, top: `${pl.top}%`, width: `${pl.width}%`, height: `${pl.height}%`, visibility: 'hidden' }}
      />
      <video ref={video} className="pointer-events-none absolute left-0 top-0 h-px w-px opacity-0" muted playsInline preload="auto" aria-hidden="true" />
    </>
  )
}

const calme = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Panda en vidéo sur son dessin : le dessin d'abord, la vidéo par-dessus dès sa 1re image, puis de nouveau le dessin
 *  (ou la dernière image de la vidéo, quand elle a la sienne). Sans la vidéo (pas encore là, refusée par l'iPhone,
 *  animations réduites), le dessin seul. La boîte prend la taille qu'on lui donne, aux proportions du dessin. Pour la
 *  rejouer, changer sa `key`. */
export function PandaAnime({
  nom,
  dessin,
  w,
  h,
  attente = 0,
  className = '',
  imgClassName = '',
  style,
}: {
  nom: NomClip
  dessin: string
  w: number
  h: number
  attente?: number
  className?: string
  imgClassName?: string
  style?: CSSProperties
}) {
  const [clip] = useState(() => clipPanda(nom))
  const [phase, setPhase] = useState<'sans' | 'avant' | 'joue' | 'fondu' | 'apres'>(() => (clip && !calme() ? 'avant' : 'sans'))
  const fin = clip?.fin
  // la dernière image de la vidéo, quand elle a la sienne : en fin de vidéo, ou tout de suite sans les animations
  const avecFin = !!fin && (phase === 'fondu' || phase === 'apres' || (phase === 'sans' && !!clip))
  const pl = clip ? placementClip(clip) : null
  return (
    <span className={`relative block ${className}`} style={{ aspectRatio: `${w} / ${h}`, ...style }}>
      <img
        src={dessin}
        alt=""
        width={w}
        height={h}
        draggable={false}
        className={`block h-full w-full select-none object-contain ${imgClassName}`}
        style={phase === 'joue' || avecFin ? { visibility: 'hidden' } : undefined}
      />
      {avecFin && pl && (
        <img
          src={`./${fin}`}
          alt=""
          draggable={false}
          className={`pointer-events-none absolute max-w-none select-none ${imgClassName}`}
          style={{ left: `${pl.left}%`, top: `${pl.top}%`, width: `${pl.width}%`, height: `${pl.height}%`, animation: 'none' }}
        />
      )}
      {clip && (phase === 'avant' || phase === 'joue' || phase === 'fondu') && (
        <ClipPandaJoue clip={clip} attente={attente} onDebut={() => setPhase('joue')} onFondu={() => setPhase('fondu')} onFin={() => setPhase('apres')} />
      )}
    </span>
  )
}
