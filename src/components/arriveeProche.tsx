import { Heart, House } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { confettisDoux } from '../lib/fete'
import { success } from '../lib/haptic'
import { jouer } from '../lib/sons'
import type { Member } from '../lib/types'
import { familyLabel } from '../lib/util'
import { Avatar } from './ui'

// L'arrivée d'un proche, côté famille (Elisa, 21 déc., sa maquette « Ely nous rejoint ! ») : Mochi tient le personnage
// du nouveau venu dans un cadre, le nom de la maison en haut, combien on est maintenant, des confettis discrets ; le
// bouton jaune envoie une petite attention. Pour le responsable qui vient d'accepter, et pour les autres à leur
// prochaine ouverture de l'appli (lib/scenesAccueil.ts).

/** Le rond du cadre dans l'image (public/art/arrivee-mochi.webp, 852 × 830) : son centre et son rayon. */
const ROND = { x: 434.5 / 852, y: 448 / 830, r: 128 / 852 }
/** Le cœur posé sur le cadre, remis par-dessus le personnage (public/art/arrivee-coeur.webp). */
const COEUR = { x: 478 / 852, y: 512 / 830, l: 76 / 852 }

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
    <div ref={racine} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} className="serie-ecran arrivee outline-hidden" onKeyDown={(e) => e.key === 'Escape' && onContinuer()}>
      <p className="arrivee-maison">
        <House aria-hidden="true" />
        <span>{familyLabel(maison)}</span>
      </p>
      <div className="arrivee-centre">
        <div ref={art} className="arrivee-art" aria-hidden="true">
          {/* Mochi, le personnage et le cœur flottent ensemble */}
          <div className="arrivee-flotte">
          <img src="./art/arrivee-mochi.webp" alt="" draggable={false} className="arrivee-mochi" />
          {taille > 0 && (
            <span className="arrivee-photo" style={{ left: `${ROND.x * 100}%`, top: `${ROND.y * 100}%`, width: taille, height: taille }}>
              <Avatar m={membre} size={taille} />
            </span>
          )}
          <img src="./art/arrivee-coeur.webp" alt="" draggable={false} className="arrivee-coeur" style={{ left: `${COEUR.x * 100}%`, top: `${COEUR.y * 100}%`, width: `${COEUR.l * 100}%` }} />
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
