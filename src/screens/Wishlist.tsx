import { BoiteEnvies } from '../components/boiteEnvies'
import { Screen } from '../components/ui'
import { useHome } from '../lib/store'

export default function Wishlist() {
  const { state } = useHome()
  return (
    <Screen principal title="Wishlist">
      <BoiteEnvies key={state.family.id + state.me.id} />
    </Screen>
  )
}
