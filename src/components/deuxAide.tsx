// « Comment ça fonctionne », une fois le planning en place : ce que chacun veut savoir faire, montré sur les vrais écrans
// (Elisa, 25 déc.). Une question ouverte à la fois ; la présentation du premier jour se revoit tout en bas.
import { CalendarDays, CalendarPlus, FileText, MessageCircleReply, Pencil, Play, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import type { NomDemo } from '../lib/demos'
import { Carte, Entree } from './deuxBase'
import { ListeGuides } from './listeGuides'
import { UneLigne } from './uneLigne'

const I = { size: 19, strokeWidth: 2.3 }
const SUJETS: { k: string; titre: string; icone: ReactNode; seul?: 'a' }[] = [
  { k: 'lire', titre: 'Lire le calendrier', icone: <CalendarDays {...I} /> },
  { k: 'changer', titre: 'Proposer un changement', icone: <Pencil {...I} /> },
  { k: 'repondre', titre: 'Répondre à une demande', icone: <MessageCircleReply {...I} /> },
  { k: 'code', titre: 'Valider l’accès de l’autre parent', icone: <ShieldCheck {...I} />, seul: 'a' },
  { k: 'agenda', titre: 'Voir les relais dans ton agenda', icone: <CalendarPlus {...I} /> },
  { k: 'document', titre: 'Réunir vos échanges dans un document', icone: <FileText {...I} /> },
]
export type SujetAide = 'lire' | 'changer' | 'repondre' | 'code' | 'agenda' | 'document'
export function AideDeux({ vert, code, sujet, onHistoire }: { /** la page du lien */ vert?: boolean; /** c'est moi qui valide l'accès de l'autre */ code?: boolean; /** celui de la page d'où l'on vient : déjà ouvert */ sujet?: SujetAide; onHistoire: () => void }) {
  return (
    <div className="pb-6">
      <UneLigne className="mx-5 mb-3 text-[16px] leading-snug text-brume">Des exemples avec Noé, sur les vrais écrans de Nidoo.</UneLigne>
      <ListeGuides vert={vert} sujet={sujet} guides={SUJETS.filter((s) => !s.seul || code).map((s) => ({ ...s, demo: `${s.k}-${vert ? 'b' : 'a'}` as NomDemo }))} />
      <Carte className="mt-3 py-1"><Entree vert={vert} icone={<Play {...I} />} titre="Revoir la présentation" dit="Deux maisons, un même planning" onClick={onHistoire} /></Carte>
    </div>
  )
}
