// Retirer quelqu'un de la maison et le bloquer (Elisa, 27 déc. : « pouvoir retirer et bloquer aussi ! »). On ne pouvait bloquer
// qu'une demande d'entrée. Tout dans la même feuille : ce que ça change, le code qu'on renouvelle si on veut, puis c'est fait.
// La base vérifie tout (20261227231500_retirer_et_bloquer.sql) ; on débloque dans « Confidentialité et sécurité ».
import { ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { success, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { Case, NouveauCode, Texte } from './requests'
import { Avatar, HauteurDouce, Sheet } from './ui'

export function BloquerMembreSheet({ membre, onClose }: { membre: Member; onClose: () => void }) {
  const { run } = useHome()
  // (une fois retirée, la personne n'est plus dans la maison : la feuille garde son portrait)
  const [m] = useState(membre)
  const [changerCode, setChangerCode] = useState(true)
  const [enCours, setEnCours] = useState(false)
  const [fait, setFait] = useState<{ code: string | null } | null>(null)
  const nom = m.display_name
  const bloquer = async () => {
    if (enCours) return
    setEnCours(true)
    let code: string | null = null
    try {
      if (!(await run(async (api) => { code = await api.retirerEtBloquer(m.id, changerCode) }))) return
      success()
      setFait({ code })
    } finally {
      setEnCours(false)
    }
  }
  return (
    <Sheet title={fait ? 'C’est fait' : `Retirer et bloquer ${nom} ?`} onClose={onClose}>
      <HauteurDouce className="-mx-5 px-5 pb-1">
        <div key={fait ? 'fait' : 'choix'} className={fait ? 'anim-fondu' : ''}>
          {fait ? <Texte
            haut={<span className="protegee" aria-hidden="true"><img src="./art/porte-panda.webp" alt="" draggable={false} /><i><ShieldCheck size={34} strokeWidth={2.1} /></i></span>}
            texte={`${nom} ne fait plus partie de la maison et ne pourra plus demander à entrer avec ce compte. Pour revenir en arrière : Réglages, puis « Confidentialité et sécurité ».`}>
            {fait.code && <NouveauCode code={fait.code} />}
            <button type="button" onClick={() => (tap(), onClose())} className="presse mt-1 min-h-11 w-full rounded-full text-sous font-semibold text-teinte-fonce">Terminer</button>
          </Texte> : <Texte
            haut={<span className="mb-3 flex justify-center"><Avatar m={m} size={84} /></span>}
            texte={`${nom} ne verra plus rien de la maison, et ses photos et messages seront retirés. Même avec un code d’invitation, ${nom} ne pourra plus demander à entrer.`}>
            <div className="groupe mb-4 border border-trait text-left shadow-carte">
              <Case on={changerCode} onChange={setChangerCode} last>Désactiver l’ancien code d’invitation et en créer un nouveau</Case>
            </div>
            <button type="button" data-haptique="alerte" disabled={enCours} onClick={() => void bloquer()} className="presse flex min-h-[50px] w-full items-center justify-center rounded-full bg-rouge px-5 text-corps font-bold text-white disabled:opacity-60">{enCours ? 'Un instant…' : 'Retirer et bloquer'}</button>
            <button type="button" onClick={() => (tap(), onClose())} className="presse mt-1 min-h-11 w-full rounded-full text-sous font-semibold text-teinte-fonce">Annuler</button>
            <p className="mt-1 text-note text-brume">Rien ne lui dira que son compte est bloqué.</p>
          </Texte>}
        </div>
      </HauteurDouce>
    </Sheet>
  )
}
