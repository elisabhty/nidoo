import { CalendarHeart, HeartPulse, House, Images, Link2, MapPin, ReceiptText, ShieldAlert, ShieldCheck, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { useHome } from '../lib/store'
import { Nounours } from './habitudesIcones'
import { Sheet } from './ui'

/** Ce qu'on garde, et pour qui (Notre famille › Réglages). La position des proches n'existe plus dans Nidoo (Elisa,
 *  25 déc.) : il ne reste que la mienne, lue au moment d'une urgence, sans quitter ce téléphone. */
export function ConfidentialiteSheet({ onClose }: { onClose: () => void }) {
  const { state } = useHome()
  const points: { icone: ReactNode; teinte: string; titre: string; detail: string }[] = [
    { icone: <Users size={18} strokeWidth={2.4} />, teinte: 'bg-[#FDE8F1] text-[#B4406F]', titre: 'Ta maison, rien que vous', detail: 'Seuls ses membres voient ce que vous y mettez. Un responsable accepte chaque arrivée.' },
    { icone: <ShieldCheck size={18} strokeWidth={2.4} />, teinte: 'bg-teinte-doux text-teinte-fonce', titre: 'Les demandes d’entrée', detail: 'Seuls ceux qui y répondent voient l’historique, gardé un an. Un compte bloqué le reste, même sous un autre nom.' },
    { icone: <MapPin size={18} strokeWidth={2.4} />, teinte: 'bg-vert-doux text-vert-fonce', titre: 'Personne ne te suit', detail: 'Nidoo ne montre à personne où tu es. Ta position se lit seulement quand tu la demandes : dans « Urgences », ou pour enregistrer un lieu.' },
    { icone: <Images size={18} strokeWidth={2.4} />, teinte: 'bg-[#FBEADB] text-[#A4602A]', titre: 'Tes photos et tes documents', detail: 'Un billet, une recette, l’emploi du temps, une photo de toi : Nidoo les lit dans ton téléphone, sans les envoyer à un autre service.' },
    { icone: <Link2 size={18} strokeWidth={2.4} />, teinte: 'bg-peche-doux text-peche-fonce', titre: 'Les liens que tu ajoutes', detail: 'TikTok, Insta, YouTube, un site : Nidoo ouvre la page et garde ce qu’elle dit, pour aller plus vite la prochaine fois. Ton téléphone en fait une recette, une envie ou une sortie, sans IA.' },
    { icone: <HeartPulse size={18} strokeWidth={2.4} />, teinte: 'bg-[#FDE8E8] text-[#C9252C]', titre: 'Contacts d’urgence', detail: 'Ils restent sur ce téléphone.' },
    { icone: <House size={18} strokeWidth={2.4} />, teinte: 'bg-teinte-doux text-teinte-fonce', titre: 'Nos lieux', detail: state.endroitsPartages ? 'Maison, École… : toute la famille les voit et peut les modifier.' : 'Maison, École… : pour l’instant, ils restent sur ce téléphone.' },
    { icone: <ShieldAlert size={18} strokeWidth={2.4} />, teinte: 'bg-[#FBE0DD] text-[#B03A2E]', titre: 'La fiche « En cas d’urgence »', detail: 'Allergies, personnes à prévenir, bon à savoir : gardés seulement avec l’accord de qui les note, qui choisit qui les voit. Les allergies servent aussi aux repas et aux courses, à rien d’autre. Tout se supprime à tout moment. Confiée à quelqu’un sans Nidoo, elle demande un code, a une fin, et l’accès se retire quand on veut ; ce qu’il propose de corriger reste une suggestion.' },
    { icone: <Nounours size={18} strokeWidth={2.1} />, teinte: 'bg-[#FBEADB] text-[#A4602A]', titre: 'Les petites habitudes', detail: 'Privées au départ. La personne qui les note choisit qui les voit dans la maison : une personne, plusieurs, ou tout le monde.' },
    { icone: <ReceiptText size={18} strokeWidth={2.4} />, teinte: 'bg-teinte-doux text-teinte-fonce', titre: 'Le budget', detail: 'La personne qui l’ouvre choisit qui voit les dépenses. « Moi uniquement » : personne d’autre ne la voit. Ton iPhone lit le ticket lui-même : sa photo n’est ni envoyée ni gardée. Nidoo garde le magasin, la date, le total et les articles (pas ceux d’une pharmacie).' },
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
