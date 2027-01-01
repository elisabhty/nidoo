// « OK », juste au-dessus du clavier, pour les champs que le clavier ne sait pas finir : un texte où l'on va à la ligne, un
// prix, un téléphone (src/lib/validerChamp.ts). Elle prend sa place sous l'appli, au lieu de flotter sur les boutons.
import { Check } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { tap } from '../lib/haptic'
import { montrer } from '../lib/useKeyboardViewport'
import { validerChamp, veutOk, type Champ } from '../lib/validerChamp'

const enCours = (): Champ | null => {
  const c = document.activeElement
  return (c instanceof HTMLInputElement || c instanceof HTMLTextAreaElement) && veutOk(c) ? c : null
}

export function BarreOk() {
  const [champ, setChamp] = useState(enCours)
  const barre = useRef<HTMLDivElement>(null)
  const valide = useRef<Champ | null>(null)
  useEffect(() => {
    const suivre = (e: FocusEvent) => {
      // Le bouton reste atteignable par VoiceOver et un clavier externe.
      if (e.target instanceof Node && barre.current?.contains(e.target)) return
      valide.current = null
      setChamp(enCours())
    }
    document.addEventListener('focusin', suivre)
    return () => document.removeEventListener('focusin', suivre)
  }, [])
  // d'un champ à l'autre, clavier ouvert : la barre arrive, le champ reste au-dessus d'elle
  useEffect(() => {
    if (!champ) return
    const t = window.setTimeout(() => montrer(champ), 300)
    return () => window.clearTimeout(t)
  }, [champ])
  // l'appli lui laisse sa place (index.css, .avec-ok)
  const la = !!champ
  useLayoutEffect(() => {
    const autour = barre.current?.parentElement
    autour?.classList.add('avec-ok')
    return () => autour?.classList.remove('avec-ok')
  }, [la])
  if (!champ) return null
  return (
    <div ref={barre} className="barre-ok">
      {/* le toucher ne quitte pas le champ avant l'heure : sinon l'écran bouge sous le doigt et le bouton se dérobe */}
      <button type="button" aria-label="OK, j’ai fini d’écrire" onPointerDown={(e) => e.preventDefault()} onClick={(e) => {
        const actuel = enCours() ?? (document.activeElement === e.currentTarget && champ.isConnected ? champ : null)
        if (actuel && valide.current !== actuel) { valide.current = actuel; validerChamp(actuel, montrer); tap() }
      }}
        className="presse cible flex h-9 items-center gap-1.5 rounded-full bg-teinte-doux pl-3 pr-4 text-sous font-bold text-teinte-fonce">
        <Check size={17} strokeWidth={3} aria-hidden="true" /> OK
      </button>
    </div>
  )
}
