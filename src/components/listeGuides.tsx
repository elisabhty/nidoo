// Une liste de guides filmés (« Comment ça fonctionne ») : un seul ouvert à la fois, et on en voit toujours le début
// (Elisa, 27 déc. : « l'autre se referme, et on monte au tout début »). Sert aux deux maisons, au Fil et aux Courses.
import { ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { NomDemo } from '../lib/demos'
import { select } from '../lib/haptic'
import { TEINTES, verre } from '../lib/deuxTeintes'
import { allerAuDebut, bornesVisibles, zoneQuiDefile } from '../lib/suivreDepli'
import { Carte } from './deuxBase'
import { Demo } from './demo'
import { Repli } from './gestes'

export type Guide = { k: string; titre: string; icone: ReactNode; demo: NomDemo; /** on y est déjà : les premières étapes sont passées */ des?: number }
export function ListeGuides({ guides, sujet, vert }: { guides: Guide[]; /** celui de la page d'où l'on vient : déjà ouvert */ sujet?: string; vert?: boolean }) {
  const depart = guides.some((g) => g.k === sujet) ? sujet! : guides[0].k
  const [ouvert, setOuvert] = useState<string | null>(depart)
  // (la démonstration qu'on referme reste le temps de se replier)
  const [vus, setVus] = useState<string[]>([depart])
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
    if (depart === guides[0].k) return
    const n = requestAnimationFrame(() => {
      const ligne = lignes.current[depart], zone = ligne && zoneQuiDefile(ligne)
      if (ligne && zone) zone.scrollTop += ligne.getBoundingClientRect().top - bornesVisibles(zone).haut - 14
    })
    return () => cancelAnimationFrame(n)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Carte className="py-1">
      {guides.map((g) => {
        const la = ouvert === g.k
        return (
          <div key={g.k} ref={(n) => { lignes.current[g.k] = n }} className="deux-ligne">
            <h3><button type="button" data-au-debut="" aria-expanded={la} onClick={() => toucher(g.k)} className="presse flex min-h-[62px] w-full items-center gap-3 px-4 py-2.5 text-left">
              <span className="grid h-10 w-10 flex-none place-items-center rounded-[13px]" style={vert ? verre(TEINTES.b) : { background: '#f3eefb', color: 'var(--color-teinte-fonce)' }} aria-hidden="true">{g.icone}</span>
              <span className="min-w-0 flex-1 text-[16.5px] font-bold leading-tight">{g.titre}</span>
              <ChevronDown size={18} strokeWidth={2.4} className={`flex-none text-[#3b3450] transition-transform duration-300 ${la ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button></h3>
            <Repli ferme={!la}><div className="px-3 pb-3 pt-1">{vus.includes(g.k) && <Demo key={`${g.k}-${tours.current[g.k] ?? 0}`} nom={g.demo} des={g.des} vert={vert} />}</div></Repli>
          </div>
        )
      })}
    </Carte>
  )
}
