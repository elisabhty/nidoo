import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { confettis } from '../lib/fete'
import { success, tap } from '../lib/haptic'
import { jouer } from '../lib/sons'
import { PandaAnime, type NomClip } from './clipPanda'

// Les grands moments avec Panda en vidéo, sur le violet de l'accueil comme la flamme du jour (serie.tsx) : l'étiquette
// jaune, le titre, ce que gagne la maison, le bouton jaune. Un toucher sur Panda : il rejoue sa scène, et dit un mot.
//  - Jeu gagné (Elisa, 5 déc. : « Coucou de Panda, Jeu gagné, Bon appétit ») : une partie gagnée, le mot mystère trouvé ;
//  - l'anniversaire, l'arrivée d'un proche, le minuteur qui sonne, le défi photo relevé (Elisa, 6 déc.).

export function EcranPanda({
  nom,
  tag,
  titre,
  sous,
  etoiles,
  ok = 'Continuer',
  onOk,
  autre,
  mots,
  fete = true,
}: {
  nom: NomClip
  tag: string
  titre: ReactNode
  sous?: string
  etoiles?: number
  ok?: string
  onOk: () => void
  /** un second choix, plus discret (« Plus tard ») ; sans lui, fermer = le bouton jaune */
  autre?: { label: string; onClick: () => void }
  /** ce que dit Panda quand on le caresse */
  mots: string[]
  /** les confettis (le carillon sonne toujours) */
  fete?: boolean
}) {
  const id = useId()
  const cadre = useRef<HTMLDivElement>(null)
  const [fois, setFois] = useState(0)
  const [mot, setMot] = useState(-1)
  useEffect(() => {
    cadre.current?.focus({ preventScroll: true })
    success()
    const t1 = fete ? window.setTimeout(() => confettis(), 380) : 0
    const t2 = window.setTimeout(() => jouer('etoiles', 0.6), 700)
    return () => (window.clearTimeout(t1), window.clearTimeout(t2))
  }, [fete])
  const fermer = autre?.onClick ?? onOk
  // au-dessus de tout (une page qui glisse avec un transform garderait un « fixed » prisonnier)
  return createPortal(
    <div data-sortie="fondu" ref={cadre} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} className="ob serie-ecran outline-hidden" onKeyDown={(e) => e.key === 'Escape' && fermer()}>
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
          <PandaAnime
            key={fois}
            nom={nom}
            dessin="./art/porte-panda.webp"
            w={316}
            h={386}
            className="h-full w-full"
            attente={fois ? 0 : 650}
            imgClassName={fois ? 'serie-panda animate-none!' : 'serie-panda'}
          />
        </button>
        <p key={mot} className={`serie-bravo ${mot >= 0 ? 'bulle-rebond' : ''}`} aria-hidden="true">
          {mot >= 0 ? mots[mot % mots.length] : tag}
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
      <button type="button" className="serie-ok" onClick={onOk}>
        {ok}
      </button>
      {autre && (
        <button type="button" className="serie-autre" onClick={autre.onClick}>
          {autre.label}
        </button>
      )}
    </div>,
    document.body,
  )
}

/** Une partie gagnée, le mot mystère trouvé : Panda fait sa danse de victoire. Quand on peut, la revanche se lance
 *  d'ici, d'un toucher (Panda la propose déjà quand on le caresse). */
export function VictoirePanda({ prenom, titre, sous, etoiles, onClose, onRevanche, revanche = 'Revanche' }: { prenom: string; titre: ReactNode; sous?: string; etoiles?: number; onClose: () => void; onRevanche?: () => void; revanche?: string }) {
  return (
    <EcranPanda
      nom="victoire"
      tag={`Bravo ${prenom} !`}
      titre={titre}
      sous={sous}
      etoiles={etoiles}
      ok={onRevanche ? revanche : 'Continuer'}
      onOk={onRevanche ?? onClose}
      autre={onRevanche ? { label: 'Continuer', onClick: onClose } : undefined}
      mots={['Hihi, je danse pour toi !', 'Quelle partie !', 'On fait la revanche ?', 'Encore une ?']}
    />
  )
}
