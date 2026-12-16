// « OK », juste au-dessus du clavier, pour les champs que le clavier ne sait pas finir : un texte où l'on va à la ligne, un
// prix, un téléphone (src/lib/validerChamp.ts). Elle prend sa place sous l'appli, au lieu de flotter sur les boutons.
import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { tap } from '../lib/haptic'
import { montrer } from '../lib/useKeyboardViewport'
import { validerChamp, veutOk, type Champ } from '../lib/validerChamp'

const enCours = (): Champ | null => {
  const c = document.activeElement
  return (c instanceof HTMLInputElement || c instanceof HTMLTextAreaElement) && veutOk(c) ? c : null
}

export function BarreOk() {
  const [champ, setChamp] = useState(enCours)
  useEffect(() => {
    const suivre = () => setChamp(enCours())
    document.addEventListener('focusin', suivre)
    return () => document.removeEventListener('focusin', suivre)
  }, [])
  // d'un champ à l'autre, clavier ouvert : la barre arrive, le champ reste au-dessus d'elle
  useEffect(() => {
    if (!champ) return
    const t = window.setTimeout(() => montrer(champ), 300)
    return () => window.clearTimeout(t)
  }, [champ])
  if (!champ) return null
  return (
    <div className="barre-ok">
      {/* le toucher ne quitte pas le champ avant l'heure : sinon l'écran bouge sous le doigt et le bouton se dérobe */}
      <button type="button" aria-label="OK, j’ai fini d’écrire" onPointerDown={(e) => e.preventDefault()} onClick={() => (tap(), validerChamp(champ, montrer))}
        className="presse cible flex h-9 items-center gap-1.5 rounded-full bg-teinte-doux pl-3 pr-4 text-sous font-bold text-teinte-fonce">
        <Check size={17} strokeWidth={3} aria-hidden="true" /> OK
      </button>
    </div>
  )
}
