import { Check } from 'lucide-react'
import { useState } from 'react'
import { success } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { HouseType } from '../lib/types'
import { HousePicker } from './pickers'
import { Btn, ChampRequis, CHAMP_REQUIS, Sheet } from './ui'

/** « Notre maison » : son nom et son style (Famille › Réglages, et l'arrivée, pour changer une réponse). */
export function MaisonSheet({ onClose, onSaved }: { onClose: () => void; /** enregistré, la feuille vient de redescendre */ onSaved?: (nouveauStyle: boolean) => void }) {
  const { state: { family }, run } = useHome()
  const [nom, setNom] = useState(family.name)
  const [type, setType] = useState<HouseType>(family.house_type)
  // (la relecture du 6 déc. : sans bannière) le bouton dit « Enregistré », puis la feuille redescend
  const [etape, setEtape] = useState<'non' | 'envoi' | 'fait' | 'ferme'>('non')
  const [avant] = useState(family)
  const enregistrer = async () => {
    if (etape !== 'non') return
    setEtape('envoi')
    if (!(await run((a) => a.updateFamily(family.id, { name: nom.trim(), house_type: type })))) return setEtape('non')
    success()
    setEtape('fait')
    window.setTimeout(() => setEtape('ferme'), 700)
    window.setTimeout(() => (onClose(), onSaved?.(type !== avant.house_type)), 1040)
  }
  return (
    <Sheet title="Notre maison" ferme={etape === 'ferme'} onClose={onClose}>
      <ChampRequis id="nom-maison-modif" label="Nom de la maison" aide="Toute la famille le voit en haut de l’accueil.">
        <input enterKeyHint="done" id="nom-maison-modif" required aria-describedby="nom-maison-modif-aide" className={`${CHAMP_REQUIS} font-semibold`} maxLength={40} placeholder="Notre maison" value={nom} onChange={(e) => setNom(e.target.value)} />
      </ChampRequis>
      <HousePicker value={type} onChange={(v) => etape === 'non' && setType(v)} />
      {/* rien de changé (le même nom, la même maison) : rien à enregistrer, le bouton reste pâle */}
      <Btn
        className="mt-5"
        disabled={etape === 'non' && nom.trim() === family.name && type === family.house_type}
        manque={!nom.trim() ? 'le nom de la maison' : null}
        onManque={() => document.getElementById('nom-maison-modif')?.focus()}
        onClick={() => void enregistrer()}
      >
        {etape === 'fait' || etape === 'ferme' ? <><Check size={19} strokeWidth={3} className="anim-pop" aria-hidden="true" /> Enregistré</> : 'Enregistrer'}
      </Btn>
    </Sheet>
  )
}
