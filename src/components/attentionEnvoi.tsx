// Une attention qui part (Elisa, 28 déc. : « quand on envoie, ça met du temps, rien ne dit que ça charge ; ça flash, ça monte
// en haut, ça descend en bas »). La feuille où on l'a préparée devient, sur place, celle qui dit où elle en est : ce qu'on
// envoie est là tout de suite, trois points pendant qu'elle part, puis la coche. Elle redescend toute seule ; on peut la
// fermer avant, l'envoi continue.
import { Check } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { forme } from '../lib/drawing'
import type { DrawingData, Member } from '../lib/types'
import { DrawingCanvas } from './drawing'
import { TEINTE_GESTE } from './scenesGestes'
import { CadreScene, SceneVivante, type SceneJouee } from './sceneVivante'
import { Art, Avatar, Envol, Sheet } from './ui'
import { DUREE } from '../lib/hauteurFeuille'

export type Depart = {
  etat: 'part' | 'parti'
  /** « Envoi à Papa », puis « Envoyé à Papa » */
  part: string; parti: string
  /** un geste ou un petit mot : la scène qu'il verra (à plusieurs, l'image du geste et leurs têtes) */
  geste?: { k: SceneJouee['k']; scene?: SceneJouee | null }
  /** un dessin, une carte ou une photo */
  dessin?: { data: DrawingData; photo?: string }
}

/** Le temps de voir la coche ; et, pour une scène, de la voir jouer. */
const COCHE_MS = 1500, SCENE_MS = 3200
/** Au-delà, on dit qu'on n'est pas obligé d'attendre. */
const LONG_MS = 4500

export function AttentionEnvoi({ titre, d, pour, onFini }: { titre: string; d: Depart; pour: Member[]; onFini: () => void }) {
  const parti = d.etat === 'parti', scene = d.geste?.scene
  const fini = useRef(onFini)
  fini.current = onFini
  const debut = useRef(0)
  const [joue, setJoue] = useState(false)
  const [long, setLong] = useState(false)
  // la scène se prépare une fois la feuille arrivée à sa place : ensemble, le mouvement s'arrêtait en route
  const [posee, setPosee] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setPosee(true), DUREE + 60)
    return () => window.clearTimeout(t)
  }, [])
  useEffect(() => {
    if (parti) return
    const t = window.setTimeout(() => setLong(true), LONG_MS)
    return () => window.clearTimeout(t)
  }, [parti])
  useEffect(() => {
    if (!parti) return
    const reste = scene ? Math.max(COCHE_MS, SCENE_MS - (joue ? performance.now() - debut.current : 0)) : COCHE_MS
    const t = window.setTimeout(() => fini.current(), reste)
    return () => window.clearTimeout(t)
  }, [parti, joue, !!scene]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Sheet title={titre} onClose={onFini} rapide>
      {parti && <Envol art={d.geste ? `geste-${d.geste.k}` : 'geste-coeur'} count={8} />}
      <div className="envoi" onClick={onFini}>
        {d.geste ? (
          <CadreScene teinte={TEINTE_GESTE[d.geste.k]} className="rounded-[26px]">
            {(large) => (
              <>
                {/* le temps que la scène se prépare : l'image du geste, jamais un cadre vide */}
                <span aria-hidden="true" className={`envoi-geste ${scene && joue ? 'opacity-0' : ''}`}>
                  <Art name={`geste-${d.geste!.k}`} size={large * 0.34} />
                  {!scene && <span className="envoi-tetes">{pour.slice(0, 5).map((m) => <Avatar key={m.id} m={m} size={42} />)}</span>}
                </span>
                {scene && posee && <span className="absolute inset-0"><SceneVivante large={large} s={scene} onPret={() => { debut.current = performance.now(); setJoue(true) }} /></span>}
              </>
            )}
          </CadreScene>
        ) : d.dessin ? (
          // (sa forme d'avance : la feuille va droit à sa hauteur, sans remonter quand il est peint)
          <div className="envoi-tirage"><div className="overflow-hidden rounded-[11px]" style={{ aspectRatio: forme(d.dessin.data) }}><DrawingCanvas data={d.dessin.data} photo={d.dessin.photo} label="Ce que tu envoies" /></div></div>
        ) : null}
        <div className="envoi-mot" aria-hidden="true">
          <p data-la={!parti || undefined}><span className="envoi-points"><i /><i /><i /></span>{d.part}</p>
          <p data-la={parti || undefined}><i className="envoi-coche"><Check size={16} strokeWidth={3.4} /></i>{d.parti}</p>
        </div>
        <p role="status" className="sr-only">{parti ? d.parti : `${d.part}…`}</p>
        <p className={`envoi-long ${long && !parti ? '' : 'opacity-0'}`} aria-hidden={!long || parti || undefined}>Tu peux fermer, l’envoi continue.</p>
      </div>
    </Sheet>
  )
}
