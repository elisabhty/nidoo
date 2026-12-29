// Le son de toute l'appli, d'un toucher (Elisa, 29 déc. : « avoir un bouton en haut à droite de l'appli pour pouvoir arrêter le son »).
import { Volume2, VolumeX } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { tap } from '../lib/haptic'
import { activerSons, jouer, memeEnSilencieux, silencieuxAuChoix, sonsActives, suivreSons } from '../lib/sons'
import { useHome } from '../lib/store'

export const useSons = () => useSyncExternalStore(suivreSons, sonsActives)

export function BoutonSonMaison() {
  const { toast } = useHome()
  const son = useSons()
  return (
    <button type="button" className="presse nidoo-home-son flex h-11 w-11 items-center justify-center rounded-full" aria-label={son ? 'Couper les sons' : 'Activer les sons'}
      onClick={() => {
        tap()
        activerSons(!son)
        if (son) return toast('Sons coupés', 'info')
        jouer('geste-coeur', 0.7)
        toast(silencieuxAuChoix() && memeEnSilencieux() ? 'Sons activés, même en mode silencieux' : 'Sons activés. Rien\u00a0? Regarde le mode silencieux de ton iPhone.', 'info')
      }}>
      {son ? <Volume2 size={20} strokeWidth={2.3} aria-hidden="true" /> : <VolumeX size={20} strokeWidth={2.3} aria-hidden="true" />}
    </button>
  )
}
