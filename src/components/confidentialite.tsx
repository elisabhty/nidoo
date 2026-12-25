import { CalendarHeart, HeartPulse, House, MapPin, ShieldCheck, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { useHome } from '../lib/store'
import { Sheet } from './ui'

/** Ce qu'on garde, et pour qui (Notre famille › Réglages). La position des proches n'existe plus dans Nidoo (Elisa,
 *  25 déc.) : il ne reste que la mienne, lue au moment d'une urgence, sans quitter ce téléphone. */
export function ConfidentialiteSheet({ onClose }: { onClose: () => void }) {
  const { state } = useHome()
  const points: { icone: ReactNode; teinte: string; titre: string; detail: string }[] = [
    { icone: <Users size={18} strokeWidth={2.4} />, teinte: 'bg-[#E3F1FD] text-[#2F7FD0]', titre: 'Ta maison, rien que vous', detail: 'Seuls ses membres voient ce que vous y mettez. Un responsable accepte chaque arrivée.' },
    { icone: <ShieldCheck size={18} strokeWidth={2.4} />, teinte: 'bg-teinte-doux text-teinte-fonce', titre: 'Les demandes d’entrée', detail: 'Seuls ceux qui y répondent voient l’historique, gardé un an. Un compte bloqué le reste, même sous un autre nom.' },
    { icone: <MapPin size={18} strokeWidth={2.4} />, teinte: 'bg-vert-doux text-vert-fonce', titre: 'Personne ne te suit', detail: 'Nidoo ne montre à personne où tu es. Ta position se lit seulement quand tu la demandes : dans « Urgences », ou pour enregistrer un lieu.' },
    { icone: <HeartPulse size={18} strokeWidth={2.4} />, teinte: 'bg-[#FDE8E8] text-[#C9252C]', titre: 'Contacts d’urgence', detail: 'Ils restent sur ce téléphone.' },
    { icone: <House size={18} strokeWidth={2.4} />, teinte: 'bg-teinte-doux text-teinte-fonce', titre: 'Nos lieux', detail: state.endroitsPartages ? 'Maison, École… : toute la famille les voit et peut les modifier.' : 'Maison, École… : pour l’instant, ils restent sur ce téléphone.' },
    { icone: <CalendarHeart size={18} strokeWidth={2.4} />, teinte: 'bg-peche-doux text-peche-fonce', titre: 'Un planning de garde', detail: 'Privé par défaut. Tu choisis de le montrer à ta maison. Nidoo garde 5 ans le contenu de chaque historique téléchargé, pour qu’on puisse le vérifier, même si vos comptes sont supprimés.' },
  ]
  return (
    <Sheet title="Confidentialité" onClose={onClose}>
      <div className="flex flex-col items-center pb-4 pt-1 text-center">
        <span className="anim-pop grid h-16 w-16 place-items-center rounded-[20px] bg-vert-doux text-vert-fonce"><ShieldCheck size={30} strokeWidth={2.2} /></span>
        <p className="mt-2.5 font-rond text-titre3">Ce que Nidoo garde, et pour qui</p>
      </div>
      <ul className="groupe carte-evt">
        {points.map((p, i) => (
          <li key={p.titre} className="flex items-start gap-3 pl-3.5">
            <span className="py-3"><span className={`grid h-9 w-9 place-items-center rounded-[11px] ${p.teinte}`}>{p.icone}</span></span>
            <span className={`min-w-0 flex-1 py-3 pr-3.5 ${i ? 'border-t border-trait' : ''}`}>
              <span className="block text-sous font-semibold text-encre">{p.titre}</span>
              <span className="block text-note text-brume">{p.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
