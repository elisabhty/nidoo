// « Comment ça fonctionne », une fois le planning en place : ce que chacun veut savoir faire, montré sur les vrais écrans
// (Elisa, 25 déc.). Une question ouverte à la fois ; la présentation du premier jour se revoit tout en bas.
import { CalendarDays, CalendarPlus, ChevronDown, FileText, MessageCircleReply, Pencil, Play, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { NomDemo } from '../lib/demos'
import { select } from '../lib/haptic'
import { TEINTES, verre } from '../lib/deuxTeintes'
import { Carte, Entree } from './deuxBase'
import { Demo } from './demo'
import { allerAuDebut, bornesVisibles, zoneQuiDefile } from '../lib/suivreDepli'
import { Repli } from './gestes'

const I = { size: 19, strokeWidth: 2.3 }
const SUJETS: { k: string; titre: string; icone: ReactNode; seul?: 'a' }[] = [
  { k: 'lire', titre: 'Lire le calendrier', icone: <CalendarDays {...I} /> },
  { k: 'changer', titre: 'Proposer un changement', icone: <Pencil {...I} /> },
  { k: 'repondre', titre: 'Répondre à une demande', icone: <MessageCircleReply {...I} /> },
  { k: 'code', titre: 'Valider l’accès de l’autre parent', icone: <ShieldCheck {...I} />, seul: 'a' },
  { k: 'agenda', titre: 'Voir les relais dans ton agenda', icone: <CalendarPlus {...I} /> },
  { k: 'document', titre: 'Garder une trace', icone: <FileText {...I} /> },
]
export type SujetAide = 'lire' | 'changer' | 'repondre' | 'code' | 'agenda' | 'document'
export function AideDeux({ vert, code, sujet = 'lire', onHistoire }: { /** la page du lien */ vert?: boolean; /** c'est moi qui valide l'accès de l'autre */ code?: boolean; /** celui de la page d'où l'on vient : déjà ouvert */ sujet?: SujetAide; onHistoire: () => void }) {
  const la = SUJETS.some((s) => s.k === sujet && (!s.seul || code)) ? sujet : 'lire'
  const [ouvert, setOuvert] = useState<string | null>(la)
  // (la démonstration qu'on referme reste le temps de se replier)
  const [vus, setVus] = useState<string[]>([la])
  // rouvert, un guide repart du début : sa vidéo et sa première étape
  const [tour, setTour] = useState(0), tours = useRef<Record<string, number>>({})
  const lignes = useRef<Record<string, HTMLDivElement | null>>({})
  const toucher = (k: string) => {
    select()
    const n = ouvert === k ? null : k
    setOuvert(n)
    if (!n) return
    tours.current[n] = tour + 1
    setTour(tour + 1)
    setVus([n, ...(ouvert ? [ouvert] : [])])
    allerAuDebut(lignes.current[n])
  }
  // on arrive sur le sujet de la page d'où l'on vient : son titre est déjà en haut quand le guide apparaît
  useEffect(() => {
    if (la === SUJETS[0].k) return
    const n = requestAnimationFrame(() => {
      const ligne = lignes.current[la], zone = ligne && zoneQuiDefile(ligne)
      if (ligne && zone) zone.scrollTop += ligne.getBoundingClientRect().top - bornesVisibles(zone).haut - 14
    })
    return () => cancelAnimationFrame(n)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="pb-6">
      <p className="mx-6 mb-3 text-[16px] leading-snug text-brume">Des exemples avec Noé, sur les vrais écrans de Nidoo.</p>
      <Carte className="py-1">
        {SUJETS.filter((s) => !s.seul || code).map((s) => {
          const la = ouvert === s.k
          return (
            <div key={s.k} ref={(n) => { lignes.current[s.k] = n }} className="deux-ligne">
              <h3><button type="button" data-au-debut="" aria-expanded={la} onClick={() => toucher(s.k)} className="presse flex min-h-[62px] w-full items-center gap-3 px-4 py-2.5 text-left">
                <span className="grid h-10 w-10 flex-none place-items-center rounded-[13px]" style={vert ? verre(TEINTES.b) : { background: '#f3eefb', color: 'var(--color-teinte-fonce)' }} aria-hidden="true">{s.icone}</span>
                <span className="min-w-0 flex-1 text-[16.5px] font-bold leading-tight">{s.titre}</span>
                <ChevronDown size={18} strokeWidth={2.4} className={`flex-none text-[#3b3450] transition-transform duration-300 ${la ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button></h3>
              <Repli ferme={!la}><div className="px-3 pb-3 pt-1">{vus.includes(s.k) && <Demo key={`${s.k}-${tours.current[s.k] ?? 0}`} nom={`${s.k}-${vert ? 'b' : 'a'}` as NomDemo} vert={vert} />}</div></Repli>
            </div>
          )
        })}
      </Carte>
      <Carte className="mt-3 py-1"><Entree vert={vert} icone={<Play {...I} />} titre="Revoir la présentation" dit="Deux maisons, un même planning" onClick={onHistoire} /></Carte>
    </div>
  )
}
