// Copier le code d'invitation, et le voir (Elisa, 26 novembre : « il faut une micro-interaction quand on copie ») : le
// téléphone vibre, des étincelles partent du bouton, les lettres du code font la vague en passant au vert, et
// « Code copié ! » jaillit au-dessus. Pas de bandeau en haut de l'écran : tout se passe là où on a touché.
import { useEffect, useRef, useState } from 'react'
import { petille } from '../lib/fete'
import { success } from '../lib/haptic'
import { copy } from '../lib/share'

/** `copie` : vrai pendant le retour (deux secondes) ; `copier(texte, bouton)` : copie, puis le retour. */
export function useCopie(duree = 2000) {
  const [copie, setCopie] = useState(0)
  const fin = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(fin.current), [])
  const copier = async (texte: string, el?: Element | null) => {
    if (!(await copy(texte))) return false
    success()
    petille(el)
    // recopié aussitôt : la vague repart (le compteur sert de clé aux lettres)
    setCopie((n) => n + 1)
    window.clearTimeout(fin.current)
    fin.current = window.setTimeout(() => setCopie(0), duree)
    return true
  }
  return { copie: copie > 0, vague: copie, copier }
}

/** Les lettres du code : elles font la vague, l'une après l'autre, quand on vient de le copier. */
export function LettresCode({ code, vague, className = '' }: { code: string; vague: number; className?: string }) {
  return (
    <span className={className} aria-hidden="true">
      {[...code].map((l, i) => (
        <span key={`${vague}-${i}`} className="inline-block" style={vague ? { animation: `vagueCode 0.62s ${i * 55}ms cubic-bezier(0.3, 0.7, 0.4, 1) both` } : undefined}>
          {l}
        </span>
      ))}
    </span>
  )
}
