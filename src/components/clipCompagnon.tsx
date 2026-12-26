import { useEffect, useState, type CSSProperties } from 'react'
import CLIPS from '../lib/clipsCompagnon.json'
import { ClipPandaJoue, type ClipPanda } from './clipPanda'
import { PetFigure } from './pet'

// Les compagnons en vrai mouvement (Elisa, 12 déc. : « le personnage il réagit pas. Normalement, on a fait des vidéos
// où le personnage il joue et tout… avec ElevenLabs »). Une vidéo par compagnon (flow ElevenLabs « NIDOO — Moka
// animé ») qui part de son dessin assis et y revient : il se lève, joue, saute de joie et se rassoit. Détourées par
// scripts/clip_compagnon.py, jouées par le même lecteur que Mochi (clipPanda.tsx), posées exactement sur son dessin.

const TOUS = CLIPS as unknown as Record<string, ClipPanda | undefined>
export const clipCompagnon = (espece: string): ClipPanda | null => TOUS[espece] ?? null

const calme = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Le compagnon, son dessin ; chaque fois que `joue` change (et n'est pas 0), il joue sa vidéo une fois par-dessus. Sans
 *  vidéo (refusée par l'iPhone, animations réduites), le dessin fait un petit bond. */
export function CompagnonAnime({ espece, joue, attente = 0, yeux = 'cligne', className = '', style, onFin }: {
  espece: string
  joue: number
  attente?: number
  yeux?: 'ouverts' | 'cligne' | 'fermes'
  className?: string
  style?: CSSProperties
  onFin?: () => void
}) {
  const clip = clipCompagnon(espece)
  const [phase, setPhase] = useState<'fixe' | 'avant' | 'joue' | 'fondu'>('fixe')
  const [bond, setBond] = useState(0)
  useEffect(() => {
    if (!joue) return
    if (clip && !calme()) setPhase('avant')
    else {
      setBond((b) => b + 1)
      onFin?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joue, espece])
  return (
    <span className={`relative block ${className}`} style={style}>
      <span key={bond} className={`block ${bond ? 'anim-pop' : ''}`}>
        <PetFigure pet={{ species: espece, outfit: null }} yeux={yeux} immobile={phase !== 'fixe'} className="w-full" style={phase === 'joue' ? { visibility: 'hidden' } : undefined} />
      </span>
      {clip && phase !== 'fixe' && (
        <ClipPandaJoue
          key={`${espece}-${joue}`}
          clip={clip}
          net
          attente={attente}
          onDebut={() => setPhase('joue')}
          onFondu={() => setPhase('fondu')}
          onFin={() => {
            setPhase('fixe')
            onFin?.()
          }}
        />
      )}
    </span>
  )
}
