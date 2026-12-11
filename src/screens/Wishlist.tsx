// La wishlist, son onglet à elle (Elisa, 11 déc. : « fais un onglet wishlist dans la barre de navigation ») : les
// cadeaux de chacun, les restos à tester, les sorties à faire — sortis d'Organiser, où ils étaient un quatrième onglet.
import { useState } from 'react'
import { Plus } from 'lucide-react'
import { BoiteEnvies } from '../components/boiteEnvies'
import { Rond, Screen } from '../components/ui'
import { useHome } from '../lib/store'

export default function Wishlist() {
  const { state } = useHome()
  const [ajout, setAjout] = useState(false)
  return (
    <Screen principal title="Wishlist" trailing={<Rond label="Ajouter une envie" tint onClick={() => setAjout(true)}><Plus size={21} strokeWidth={2.4} /></Rond>}>
      <BoiteEnvies key={state.family.id + state.me.id} ouvrirAjout={ajout} fermerAjout={() => setAjout(false)} />
    </Screen>
  )
}
