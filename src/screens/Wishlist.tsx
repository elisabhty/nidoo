import { Plus } from 'lucide-react'
import { BoiteEnvies } from '../components/boiteEnvies'
import { BoutonRetour, Rond, Screen, type Retour } from '../components/ui'
import { useHome } from '../lib/store'
import { tap } from '../lib/haptic'

/** Le « + » en haut à droite (Elisa, 14 déc. : « pour ajouter, juste un plus en haut à droite ») : il ouvre l'ajout de
 *  l'onglet affiché (un cadeau, un resto, une sortie), qui l'écoute. */
export const AJOUTER_ENVIE = 'nidoo-envie-ajouter'

export default function Wishlist({ retour }: { /** ouverte depuis un événement : « ‹ Agenda » y ramène */ retour?: Retour }) {
  const { state } = useHome()
  return (
    <Screen principal title="Wishlist" leading={retour && <BoutonRetour retour={retour} />} barreClasse={retour ? 'left-[152px] right-[68px]' : undefined} trailing={<Rond label="Ajouter à la wishlist" tint onClick={() => (tap(), window.dispatchEvent(new Event(AJOUTER_ENVIE)))}><Plus size={21} strokeWidth={2.4} /></Rond>}>
      <BoiteEnvies key={state.family.id + state.me.id} />
    </Screen>
  )
}
