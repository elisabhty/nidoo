import { useEffect, useRef, useState, type CSSProperties } from 'react'
import CLIPS from '../lib/clipsPanda.json'

// Panda en vrai mouvement (Elisa, 5 déc. : « fais une vidéo… comme avec le chien, mais pour le panda, de manière
// rigolote »). De courtes vidéos faites sur ElevenLabs à partir de son dessin sur fond vert, détourées par
// scripts/clip_panda.py : chaque image porte en haut ses couleurs et en bas sa transparence, recomposées ici en WebGL sur
// un canevas posé exactement sur son dessin. Si l'iPhone refuse la vidéo (WebGL absent, lecture bloquée), on reste sur
// le dessin. (La flamme du jour et sa série sont retirées : Elisa, 22 déc.)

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
// coucou : sa tête qui fait coucou au tout premier écran ; regal : la fin d'une recette, il goûte et se régale (Elisa, 5 déc. :
// « est-ce qu'on peut animer d'autres choses » → « Coucou de Panda, Jeu gagné, Bon appétit ») ; anniv : il souffle les
// bougies ; bienvenue : un câlin à qui arrive dans la maison ; minuteur : il tape sur sa casserole ; photo : clic, le
// défi photo relevé (Elisa, 6 déc.). (Sa danse de victoire est partie avec l'écran violet des jeux, 23 déc.)
export type NomClip = 'coucou' | 'regal' | 'anniv' | 'bienvenue' | 'minuteur' | 'photo'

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

/** Un bord plus net (les compagnons, vus en grand dans leur prairie, Elisa, 26 déc. : des découpes sans aucun défaut) : le
 *  contour se resserre d'un pixel, et les mèches du bord prennent la couleur du pelage juste derrière. Sans quoi le vert du
 *  fond d'origine laissait des reflets jaunes au sommet de leur tête. */
const PIXELS_NETS = `precision highp float; uniform sampler2D t; uniform float haut; uniform float bas; uniform vec2 pas; varying vec2 uv;
vec2 ou(vec2 d) { return clamp(uv + d * pas, 0.0, 1.0); }
float A(vec2 d) { vec2 q = ou(d); return texture2D(t, vec2(q.x, bas + q.y * haut)).r; }
vec3 C(vec2 d) { vec2 q = ou(d); return texture2D(t, vec2(q.x, q.y * haut)).rgb; }
void main() {
  float a0 = A(vec2(0.0));
  float pres = (a0 + A(vec2(2.0, 0.0)) + A(vec2(-2.0, 0.0)) + A(vec2(0.0, 2.0)) + A(vec2(0.0, -2.0))) / 5.0;
  float a = smoothstep(0.42, 0.98, min(a0, pres));
  vec2 g = vec2(-6.0, 0.0), d = vec2(6.0, 0.0), h = vec2(0.0, -6.0), b = vec2(0.0, 6.0);
  vec4 v = vec4(A(g), A(d), A(h), A(b));
  float bord = 1.0 - smoothstep(0.6, 0.99, (v.x + v.y + v.z + v.w) * 0.25);
  vec4 p = v * v * v * v;
  vec3 c = C(vec2(0.0));
  vec3 dedans = (c * a0 * 0.2 + C(g) * p.x + C(d) * p.y + C(h) * p.z + C(b) * p.w) / (a0 * 0.2 + p.x + p.y + p.z + p.w + 0.001);
  c = mix(c, dedans, bord);
  gl_FragColor = vec4(c * a, a);
}`

function preparer(toile: HTMLCanvasElement, clip: ClipPanda, net = false) {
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
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, net ? PIXELS_NETS : PIXELS))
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
  if (net) gl.uniform2f(gl.getUniformLocation(prog, 'pas'), 1 / clip.w, 1 / clip.h)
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
export function ClipPandaJoue({ clip, attente = 0, onDebut, onFondu, onFin, onImage, net = false, boucleContinue = false }: { boucleContinue?: boolean; /** un bord plus net (les compagnons) */ net?: boolean; clip: ClipPanda; attente?: number; /** à chaque image, l'instant de la vidéo (s) : de quoi rester calé sur elle */ onImage?: (t: number) => void; onDebut: () => void; onFondu: () => void; onFin: () => void }) {
  const toile = useRef<HTMLCanvasElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const rappels = useRef({ onDebut, onFondu, onFin, onImage })
  rappels.current = { onDebut, onFondu, onFin, onImage }
  useEffect(() => {
    const t = toile.current
    const v = video.current as AvecImage | null
    if (!t || !v) return
    let dessiner: ReturnType<typeof preparer> = null
    try {
      dessiner = preparer(t, clip, net)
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
      rappels.current.onImage?.(temps)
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
    // l'iPhone reprend parfois la mémoire du dessin pendant qu'on est ailleurs : la toile se vide, sans erreur, et Mochi avait
    // disparu au retour (son dessin reste caché tant que la vidéo « joue »). On rend la main au dessin (28 déc.)
    t.addEventListener('webglcontextlost', surFin)
    // revenu dans l'appli : la vidéo que l'iPhone a mise en pause repart
    const retour = () => { if (document.visibilityState === 'visible' && montre && !fini && v.paused && !v.ended) v.play().catch(finir) }
    document.addEventListener('visibilitychange', retour)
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
      t.removeEventListener('webglcontextlost', surFin)
      document.removeEventListener('visibilitychange', retour)
      v.pause()
      v.removeAttribute('src')
      v.load()
    }
  }, [clip, attente, boucleContinue, net])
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
