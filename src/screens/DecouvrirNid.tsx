// « Ajouter [la vidéo] avant de rentrer dans la maison, avec un bouton Découvrir mon nid » (Elisa, 17 déc.). Panda fait
// coucou devant la maison de laine, ouvre la porte et attend : le film se joue une fois et reste sur la porte ouverte. Le
// bouton est là tout de suite ou presque, pour ne retenir personne ; quand Panda a ouvert, il respire. On le touche : on
// passe la porte (le film avance dans la lumière), et la vraie maison est derrière.
import { ArrowRight, House, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { success, tap } from '../lib/haptic'
import { jouer, sonsActives } from '../lib/sons'
import { familyLabel } from '../lib/util'
import '../components/parcours.css'
import './bienvenue.css'
import './decouvrirNid.css'

/** Le temps de passer la porte (voir decouvrirNid.css). */
const ENTREE_MS = 1050

/** « Entrer dans ma maison » vient d'être touché : le film part au moment où Panda ouvre la porte, et on passe tout seul. */
const OUVRE_A = 2.7, PASSE_MS = 3300

export default function DecouvrirNid({ seul, arrivee, direct = false, onOuvre, onEntrer }: {
  /** à l'ouverture de l'appli : rien à montrer dessous pendant qu'il arrive en fondu */ seul: boolean
  /** tout juste accepté dans la maison (Elisa, 21 déc.) : le nom de la maison en haut, « Bienvenue chez toi, Ely ! »,
   *  les lumières de la maison qui s'allument, et « Entrer dans la maison » */
  arrivee?: { prenom: string; maison: string }
  /** on entre sans un bouton de plus (toucher l'écran passe tout de suite) */ direct?: boolean
  /** la porte est passée : la maison peut s'animer dessous */ onOuvre: () => void
  onEntrer: () => void
}) {
  const film = useRef<HTMLVideoElement>(null)
  const racine = useRef<HTMLDivElement>(null)
  const [calme] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [son, setSon] = useState(sonsActives)
  const [image, setImage] = useState(false)
  // sans film (animations réduites, fichier illisible) : la porte est déjà ouverte, en photo
  const [fixe, setFixe] = useState(calme)
  const [ouverte, setOuverte] = useState(calme)
  const [part, setPart] = useState(false)
  const parti = useRef(false)

  // Safari peut refuser un film avec le son tant qu'on n'a rien touché : il part alors muet
  const lancer = () => {
    const v = film.current
    if (!v || v.ended || document.hidden || parti.current) return
    void v.play().catch(() => {
      if (v.muted || !v.paused || document.hidden) return
      v.muted = true
      setSon(false)
      void v.play().catch(() => undefined)
    })
  }
  useEffect(() => {
    racine.current?.focus({ preventScroll: true })
    if (fixe) return
    if (direct && film.current) film.current.currentTime = OUVRE_A
    lancer()
    const visible = () => (document.hidden ? film.current?.pause() : lancer())
    document.addEventListener('visibilitychange', visible)
    // quoi qu'il arrive au film (réseau lent sur le site), le bouton finit par respirer ; l'arrivée tourne en boucle :
    // le bouton respire une fois la maison allumée
    const t = window.setTimeout(() => setOuverte(true), arrivee ? 2800 : 9500)
    return () => {
      document.removeEventListener('visibilitychange', visible)
      window.clearTimeout(t)
    }
  }, [fixe]) // eslint-disable-line react-hooks/exhaustive-deps

  const entrer = () => {
    if (parti.current) return
    parti.current = true
    success()
    if (son) jouer('maison-prete', 0.7)
    setPart(true)
    onOuvre()
    window.setTimeout(() => film.current?.pause(), 420)
    window.setTimeout(onEntrer, calme ? 320 : ENTREE_MS)
  }
  useEffect(() => {
    if (!direct) return
    const t = window.setTimeout(entrer, calme ? 700 : PASSE_MS)
    return () => window.clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const basculerSon = () => {
    tap()
    const v = film.current
    if (v) v.muted = son
    setSon(!son)
    // rallumé une fois le film fini : on le revoit, avec le son
    if (!son && v?.ended) {
      v.currentTime = 0
      setOuverte(false)
      lancer()
    }
  }

  return (
    <div ref={racine} tabIndex={-1} className="entree nid" data-seul={seul || undefined} data-arrivee={arrivee ? '' : undefined} data-part={part || undefined} data-ouverte={ouverte || undefined} role="dialog" aria-modal="true" onClick={direct ? entrer : undefined}
      aria-label={arrivee ? `Bienvenue chez toi, ${arrivee.prenom} ! Ta demande a été acceptée.` : 'Panda t’ouvre la porte de ta maison'}>
      <div className="nid-decor" aria-hidden="true">
      <div className="nid-ciel" data-bande="#793ae3" />
      <div className="nid-scene">
        <div className="nid-cadre">
          {/* l'arrivée (Elisa, 21 déc.) : sa maquette animée avec ElevenLabs, Mochi à la porte fait coucou, en boucle */}
          <img src={arrivee ? './video/arrivee-porte.jpg' : fixe ? './video/nid-porte-fin.jpg' : './video/nid-porte.jpg'} alt="" draggable={false} />
          {!fixe && (
            <video ref={film} src={arrivee ? './video/arrivee-porte.mp4' : './video/nid-porte.mp4'} playsInline muted={!son || !!arrivee} loop={!!arrivee} preload="auto" disablePictureInPicture disableRemotePlayback controls={false}
              style={{ opacity: image ? 1 : 0 }} onPlaying={() => setImage(true)} onEnded={() => setOuverte(true)} onError={() => (setFixe(true), setOuverte(true))} />
          )}
        </div>
        {/* les fenêtres qui s'allument (une lueur chaude sur la maison) */}
        {arrivee && <span className="nid-chaleur" />}
        <span className="nid-lumiere" />
      </div>
      </div>
      {arrivee && (
        <p className="nid-maison">
          <House aria-hidden="true" />
          <span>{familyLabel(arrivee.maison)}</span>
        </p>
      )}
      {!fixe && !arrivee && !direct && (
        <button type="button" className="nid-son" onClick={basculerSon} aria-pressed={son} aria-label={son ? 'Couper le son du film' : 'Activer le son du film'}>
          {son ? <Volume2 /> : <VolumeX />}
        </button>
      )}
      {!direct && <div className="nid-bas">
        {arrivee ? (
          <>
            <h1 className="nid-titre">Bienvenue chez toi, <em>{arrivee.prenom}</em> !</h1>
            <p className="nid-sous">Ta demande a été acceptée. Tes proches t’attendent !</p>
            <button type="button" className="serie-ok nid-bouton nid-entrer" disabled={part} onClick={entrer}><House aria-hidden="true" /> Entrer dans la maison</button>
          </>
        ) : (
          <button type="button" className="pc-suite nid-bouton" disabled={part} onClick={entrer}>Découvrir mon nid <ArrowRight aria-hidden="true" /></button>
        )}
      </div>}
    </div>
  )
}
