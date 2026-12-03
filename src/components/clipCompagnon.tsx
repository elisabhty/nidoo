import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react'
import { ombreAu, placement, type Clip } from '../lib/clips'

// Sa vraie animation (lib/clips.ts) : une vidéo H.264 dont chaque image porte en haut ses couleurs et en bas sa
// transparence ; on les recompose en WebGL sur un canevas posé exactement sur son dessin fixe. Pendant qu'elle joue,
// le dessin fixe s'efface (la 1re image de la vidéo est ce dessin) et son ombre suit ses pattes ; à la fin, le dessin
// revient (la dernière image est encore lui). Si l'iPhone refuse de lire la vidéo (mode économie d'énergie, WebGL
// absent), on retombe sur ses petits gestes (useGestes).

export type Reponse = 'joue' | 'deja' | 'non'
export type Controle = { jouer: (secours?: () => void) => Reponse }

const SOMMETS = `attribute vec2 p; varying vec2 uv;
void main() { uv = vec2((p.x + 1.0) * 0.5, (1.0 - p.y) * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`
const PIXELS = `precision mediump float; uniform sampler2D t; uniform float haut; uniform float bas; varying vec2 uv;
void main() {
  vec3 c = texture2D(t, vec2(uv.x, uv.y * haut)).rgb;
  float a = smoothstep(0.03, 0.97, texture2D(t, vec2(uv.x, bas + uv.y * haut)).r);
  gl_FragColor = vec4(c * a, a);
}`

function preparer(toile: HTMLCanvasElement, clip: Clip) {
  const gl = toile.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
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
  const tampon = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, tampon)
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

/** Les derniers instants de la vidéo (en s), fondus dans son dessin fixe. */
const FONDU = 0.35

type AvecImage = HTMLVideoElement & { requestVideoFrameCallback?: (f: (t: number, m: { mediaTime: number }) => void) => number }

/** À poser dans l'enveloppe de sa figure, à côté du dessin fixe (fixe : l'élément qui porte ce dessin, à la même
 *  taille que l'enveloppe ; ombre : son ombre sur l'herbe). ctrl.current.jouer() lance la vidéo. */
export function ClipCompagnon({ clip, ctrl, fixe, ombre }: { clip: Clip; ctrl: MutableRefObject<Controle | null>; fixe: RefObject<HTMLElement | null>; ombre?: RefObject<HTMLElement | null> }) {
  const toile = useRef<HTMLCanvasElement>(null)
  const video = useRef<HTMLVideoElement>(null)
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
    v.muted = true
    v.defaultMuted = true
    v.playsInline = true
    v.src = `./${clip.src}`
    v.load()
    const duree = clip.images / clip.fps
    let enCours = false
    let refuse = !dessiner
    let boucle = 0
    let montre = false
    const remettre = () => {
      enCours = false
      montre = false
      t.style.visibility = 'hidden'
      t.style.opacity = ''
      if (fixe.current) {
        fixe.current.style.visibility = ''
        fixe.current.style.opacity = ''
      }
      if (ombre?.current) {
        ombre.current.style.transform = ''
        ombre.current.style.opacity = ''
      }
    }
    const image = (temps: number) => {
      if (!enCours || !dessiner) return
      dessiner(v)
      if (!montre) {
        // la 1re image est dessinée : on passe du dessin fixe à la vidéo, sans trou
        montre = true
        t.style.visibility = 'visible'
        if (fixe.current) fixe.current.style.visibility = 'hidden'
      }
      // la vidéo ne revient pas toujours pile sur sa pose : les derniers instants, elle se fond dans son dessin fixe
      const reste = duree - temps
      if (reste < FONDU && fixe.current) {
        const x = Math.max(0, reste / FONDU)
        t.style.opacity = x.toFixed(3)
        fixe.current.style.visibility = ''
        fixe.current.style.opacity = (1 - x).toFixed(3)
      }
      const o = ombre?.current
      const boite = fixe.current?.getBoundingClientRect()
      if (o && boite) {
        const s = ombreAu(clip, temps)
        o.style.transform = `translateX(${(s.dx * boite.width).toFixed(1)}px) scale(${s.echelle})`
        o.style.opacity = String(s.opacite)
      }
    }
    const suivre = () => {
      if (!enCours) return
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
    const fin = () => {
      cancelAnimationFrame(boucle)
      remettre()
    }
    v.addEventListener('ended', fin)
    ctrl.current = {
      jouer: (secours) => {
        if (refuse || document.visibilityState !== 'visible' || matchMedia('(prefers-reduced-motion: reduce)').matches) return 'non'
        if (enCours) return 'deja'
        enCours = true
        montre = false
        v.currentTime = 0
        const lance = v.play()
        suivre()
        lance?.catch(() => {
          // économie d'énergie, ou l'iPhone ne lit pas : ses petits gestes à la place, et on n'insiste plus
          refuse = true
          fin()
          secours?.()
        })
        return 'joue'
      },
    }
    return () => {
      ctrl.current = null
      v.removeEventListener('ended', fin)
      cancelAnimationFrame(boucle)
      enCours = false
      v.pause()
      v.removeAttribute('src')
      v.load()
      remettre()
    }
  }, [clip, ctrl, fixe, ombre])
  const p = placement(clip)
  return (
    <span aria-hidden="true" className="pointer-events-none absolute block" style={{ left: `${p.left}%`, top: `${p.top}%`, width: `${p.width}%`, height: `${p.height}%` }}>
      <canvas ref={toile} width={clip.w} height={clip.h} className="block h-full w-full" style={{ visibility: 'hidden' }} />
      <video ref={video} muted playsInline preload="auto" className="absolute left-0 top-0 h-px w-px opacity-0" />
    </span>
  )
}
