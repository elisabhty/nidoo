// Le « ? », en haut à droite de chaque page qui a son guide (Elisa, 27 déc. : « quand on appuie, on bascule direct dans cette
// page ; quand il y a un guide, à chaque fois », puis « juste le point d'interrogation, parce que c'est trop long »). Il ouvre
// « Comment ça fonctionne » par-dessus, sur le sujet de la page : en revenant, on retrouve ce qu'on faisait.
import { CircleHelp } from 'lucide-react'
import { select } from '../lib/haptic'

export function BoutonGuide({ onClick, vert = false }: { onClick: () => void; vert?: boolean }) {
  return (
    <button type="button" onClick={() => (select(), onClick())} aria-haspopup="dialog" aria-label="Comment ça fonctionne" className="bouton-guide presse verre cible" data-vert={vert || undefined}>
      <CircleHelp size={22} strokeWidth={2.3} aria-hidden="true" />
    </button>
  )
}
