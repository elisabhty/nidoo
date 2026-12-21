import { Heart, House } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { animationsCalmes, confettisDoux } from '../lib/fete'
import { success } from '../lib/haptic'
import { jouer } from '../lib/sons'
import type { Member } from '../lib/types'
import { familyLabel } from '../lib/util'
import { Avatar } from './ui'

// L'arrivée d'un proche, côté famille (Elisa, 21 déc., sa maquette « Ely nous rejoint ! ») : Mochi tient le personnage
// du nouveau venu dans un cadre, le nom de la maison en haut, combien on est maintenant, des confettis discrets ; le
// bouton jaune envoie une petite attention. Pour le responsable qui vient d'accepter, et pour les autres à leur
// prochaine ouverture de l'appli (lib/scenesAccueil.ts).

/** Le rond du cadre dans l'animation (public/video/arrivee-cadre.mp4, carrée ; son image : public/art/arrivee-cadre.webp,
 *  852 × 852) : son centre et son rayon. */
const ROND = { x: 434.5 / 852, y: 459 / 852, r: 128 / 852 }
/** Le cœur posé sur le cadre, remis par-dessus le personnage (public/art/arrivee-coeur.webp). */
const COEUR = { x: 478 / 852, y: 523 / 852, l: 76 / 852 }
/** Mochi bouge un peu le cadre pendant l'animation : où est le rond, image après image (relevé dans la vidéo), pour que
 *  le personnage et le cœur le suivent. [seconde, décalage en x, décalage en y], en fraction de la largeur. */
const SUIVI: [number, number, number][] = [
  [0.0, -0.0006, 0.0],
  [0.125, -0.0006, 0.0001],
  [0.25, -0.0007, 0.0006],
  [0.375, -0.0012, 0.0022],
  [0.5, -0.0022, 0.0044],
  [0.625, -0.0036, 0.0062],
  [0.75, -0.005, 0.0072],
  [0.875, -0.0062, 0.0072],
  [1.0, -0.007, 0.0072],
  [1.125, -0.0074, 0.0071],
  [1.25, -0.0076, 0.0071],
  [1.375, -0.0077, 0.007],
  [1.5, -0.0078, 0.007],
  [1.625, -0.0078, 0.007],
  [1.75, -0.0078, 0.007],
  [1.875, -0.0078, 0.007],
  [2.0, -0.008, 0.0073],
  [2.125, -0.0078, 0.0081],
  [2.25, -0.0072, 0.0092],
  [2.375, -0.0062, 0.0097],
  [2.5, -0.005, 0.0095],
  [2.625, -0.0037, 0.0088],
  [2.75, -0.0024, 0.0081],
  [2.875, -0.0015, 0.0077],
  [3.0, -0.0009, 0.0075],
  [3.125, -0.0005, 0.0073],
  [3.25, -0.0002, 0.0072],
  [3.375, -0.0001, 0.0071],
  [3.5, -0.0, 0.0071],
  [3.625, -0.0023, 0.0034],
  [3.75, -0.0022, 0.0034],
  [3.875, -0.0013, 0.0043],
  [4.0, -0.0, 0.0072],
  [4.125, -0.0, 0.0076],
  [4.25, -0.0, 0.0081],
  [4.375, -0.0002, 0.0067],
  [4.5, -0.0002, 0.004],
  [4.625, -0.0002, 0.0018],
  [4.75, -0.0003, 0.0009],
  [4.875, -0.0004, 0.0004],
  [5.0, -0.0006, 0.0001],
]

export function ArriveeProche({ membre, maison, nombre, onBienvenue, onContinuer }: {
  membre: Pick<Member, 'avatar' | 'color' | 'display_name'> & Partial<Member>
  /** le nom de la maison */
  maison: string
  /** combien on est dans la maison, le nouveau venu compris */
  nombre: number
  onBienvenue: () => void
  onContinuer: () => void
}) {
  const id = useId()
  const racine = useRef<HTMLDivElement>(null)
  const art = useRef<HTMLDivElement>(null)
  // le personnage prend la taille du rond, quelle que soit la largeur de l'écran
  const [largeur, setLargeur] = useState(0)
  const film = useRef<HTMLVideoElement>(null)
  const suit = useRef<HTMLDivElement>(null)
  const [calme] = useState(animationsCalmes)
  const [lecture, setLecture] = useState(false)
  // le personnage et le cœur suivent le cadre, image après image
  useEffect(() => {
    if (calme || SUIVI.length < 2) return
    let id = 0
    const pas = () => {
      const v = film.current
      const el = suit.current
      if (v && el) {
        const t = v.currentTime
        let i = SUIVI.findIndex((k) => k[0] > t)
        if (i < 1) i = i === 0 ? 1 : SUIVI.length - 1
        const [t0, x0, y0] = SUIVI[i - 1]
        const [t1, x1, y1] = SUIVI[i]
        const f = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 0
        el.style.translate = `${(x0 + (x1 - x0) * f) * 100}cqw ${(y0 + (y1 - y0) * f) * 100}cqw`
      }
      id = requestAnimationFrame(pas)
    }
    id = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(id)
  }, [calme])
  useLayoutEffect(() => {
    const el = art.current
    if (!el) return
    const mesurer = () => setLargeur(el.getBoundingClientRect().width)
    mesurer()
    const ro = new ResizeObserver(mesurer)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    racine.current?.focus({ preventScroll: true })
    success()
    const t1 = window.setTimeout(() => confettisDoux(), 520)
    const t2 = window.setTimeout(() => jouer('etoiles', 0.5), 600)
    return () => (window.clearTimeout(t1), window.clearTimeout(t2))
  }, [])
  const prenom = membre.display_name.split(' ')[0]
  const taille = Math.round(largeur * ROND.r * 2)

  return createPortal(
    <div data-sortie="fondu" ref={racine} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} className="serie-ecran arrivee outline-hidden" onKeyDown={(e) => e.key === 'Escape' && onContinuer()}>
      <p className="arrivee-maison">
        <House aria-hidden="true" />
        <span>{familyLabel(maison)}</span>
      </p>
      <div className="arrivee-centre">
        <div ref={art} className="arrivee-art" aria-hidden="true">
          <div className="arrivee-flotte">
          {/* l'animation de sa maquette (ElevenLabs) : Mochi cligne des yeux, sourit, remue la queue, en boucle */}
          <img src="./art/arrivee-cadre.webp" alt="" draggable={false} className="arrivee-mochi" />
          {!calme && (
            <video ref={film} className="arrivee-mochi" src="./video/arrivee-cadre.mp4" autoPlay muted loop playsInline preload="auto"
              disablePictureInPicture disableRemotePlayback controls={false} style={{ opacity: lecture ? 1 : 0 }} onPlaying={() => setLecture(true)} />
          )}
          <div ref={suit} className="arrivee-suit">
            {taille > 0 && (
              <span className="arrivee-photo" style={{ left: `${ROND.x * 100}%`, top: `${ROND.y * 100}%`, width: taille, height: taille }}>
                <Avatar m={membre} size={taille} />
              </span>
            )}
            <img src="./art/arrivee-coeur.webp" alt="" draggable={false} className="arrivee-coeur" style={{ left: `${COEUR.x * 100}%`, top: `${COEUR.y * 100}%`, width: `${COEUR.l * 100}%` }} />
          </div>
          </div>
        </div>
        <h2 id={id} className="serie-titre arrivee-titre">
          <em>{prenom}</em> nous rejoint !
        </h2>
        <p className="serie-sous arrivee-sous">Vous êtes maintenant {nombre} dans la maison.</p>
      </div>
      <button type="button" className="serie-ok arrivee-ok" onClick={onBienvenue}>
        <Heart aria-hidden="true" strokeWidth={2.6} /> Lui souhaiter la bienvenue
      </button>
      <button type="button" className="serie-autre" onClick={onContinuer}>
        Continuer
      </button>
    </div>,
    document.body,
  )
}
