import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { confettis } from '../lib/fete'
import { success, tap } from '../lib/haptic'
import { jouer } from '../lib/sons'
import { PandaAnime } from './clipPanda'

// Jeu gagné (Elisa, 5 déc. : « Coucou de Panda, Jeu gagné, Bon appétit ») : quand on gagne une partie ou qu'on trouve
// le mot mystère, Panda fait sa danse de victoire sur le violet de l'accueil, comme la flamme du jour (serie.tsx) :
// l'étiquette jaune, le titre, ce que gagne la maison, le bouton jaune. Un toucher sur Panda : il redanse.

const MOTS = ['Hihi, je danse pour toi !', 'Quelle partie !', 'On fait la revanche ?', 'Encore une ?']

export function VictoirePanda({ prenom, titre, sous, etoiles, onClose }: { prenom: string; titre: ReactNode; sous?: string; etoiles?: number; onClose: () => void }) {
  const id = useId()
  const cadre = useRef<HTMLDivElement>(null)
  const [fois, setFois] = useState(0)
  const [mot, setMot] = useState(-1)
  useEffect(() => {
    cadre.current?.focus({ preventScroll: true })
    success()
    const t1 = window.setTimeout(() => confettis(), 380)
    const t2 = window.setTimeout(() => jouer('etoiles', 0.6), 700)
    return () => (window.clearTimeout(t1), window.clearTimeout(t2))
  }, [])
  // au-dessus de tout (la page du jeu glisse avec un transform : un « fixed » dedans resterait pris dans la page)
  return createPortal(
    <div ref={cadre} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} className="ob serie-ecran outline-none" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="serie-ecran-in">
        <button
          type="button"
          data-calme
          aria-label="Caresser Panda"
          className="serie-scene"
          onClick={() => {
            tap()
            setFois((n) => n + 1)
            setMot((m) => m + 1)
          }}
        >
          <PandaAnime key={fois} nom="victoire" dessin="./art/porte-panda.webp" w={316} h={386} className="h-full w-full" attente={fois ? 0 : 650} imgClassName={fois ? 'serie-panda !animate-none' : 'serie-panda'} />
        </button>
        <p key={mot} className={`serie-bravo ${mot >= 0 ? 'bulle-rebond' : ''}`} aria-hidden="true">
          {mot >= 0 ? MOTS[mot % MOTS.length] : `Bravo ${prenom} !`}
        </p>
        <h2 id={id} className="serie-titre">
          {titre}
        </h2>
        {sous && <p className="serie-sous">{sous}</p>}
        {!!etoiles && (
          <p className="serie-gain">
            +{etoiles} <img src="./art/picto-etoile.webp" alt="" className="h-6 w-6" /> pour la maison
          </p>
        )}
      </div>
      <button type="button" className="serie-ok" onClick={onClose}>
        Continuer
      </button>
    </div>,
    document.body,
  )
}
