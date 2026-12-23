// « On personnalise ton expérience » (Elisa, 17 déc. : « une page avant, avec un truc qui fait 0, 1 %, 2 %, 3 %, qui
// tourne ») : mon personnage au milieu d'un anneau qui se remplit, le nombre qui monte, et les lignes qui se cochent au
// passage. Deux fois dans l'installation de la maison : avant les questions (ce qui est déjà fait : le profil, le
// personnage, la maison), puis à la fin, de 0 à 100 %, avec ce qu'on vient de régler. Les nombres sont vrais
// (lib/installation.ts) et les 100 % attendent que la maison soit enregistrée et relue.
import { Check, Pencil } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { Member } from '../lib/types'
import { Titre } from './parcours'
import { Avatar } from './ui'

const calme = () => typeof window === 'undefined' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const R = 96
const TOUR = 2 * Math.PI * R

export type LigneReglee = { texte: string; /** déjà fait (il se coche quand le nombre y passe), ou encore à demander */ fait: boolean; /** revoir ses réponses */ modifier?: () => void }

export function Personnalisation({ moi, jusqua, duree, retenu = false, titre, sous, lignes, onFini, children }: {
  moi: Member
  /** le pourcentage où l'anneau s'arrête, et le temps qu'il met à y aller (ms) */
  jusqua: number; duree: number
  /** quelque chose se fait encore (l'enregistrement) : il patiente juste avant la fin */
  retenu?: boolean
  titre: ReactNode; sous?: ReactNode; lignes: LigneReglee[]
  onFini?: () => void; children?: ReactNode
}) {
  const [n, setN] = useState(0)
  const ici = useRef(0) // avec ses décimales : l'arc avance sans à-coups, le nombre change à l'entier
  const arc = useRef<SVGCircleElement>(null)
  const fini = useRef(onFini)
  fini.current = onFini
  const cible = retenu ? Math.min(jusqua, 96) : jusqua
  useEffect(() => {
    const poser = (v: number) => {
      ici.current = v
      arc.current?.setAttribute('stroke-dashoffset', String(TOUR * (1 - v / 100)))
      setN(Math.floor(v + 0.001))
    }
    const depart = ici.current
    if (calme() || cible <= depart) {
      poser(Math.max(cible, depart))
      if (!retenu) fini.current?.()
      return
    }
    const long = depart > 0 ? 420 : duree
    let image = 0
    let avant = 0
    let passe = 0
    const avancer = (t: number) => {
      // au plus 40 ms par image : sur un téléphone occupé il ralentit, il ne saute pas de nombres
      passe += avant ? Math.min(40, t - avant) : 0
      avant = t
      const x = Math.min(1, passe / long)
      // doucement au début (0, 1 %, 2 %, 3 %…), vite au milieu, doucement à la fin
      const y = depart > 0 ? 1 - (1 - x) ** 2 : x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2
      poser(depart + (cible - depart) * y)
      if (x < 1) image = requestAnimationFrame(avancer)
      else if (!retenu) fini.current?.()
    }
    image = requestAnimationFrame(avancer)
    return () => cancelAnimationFrame(image)
  }, [cible, duree, retenu])

  const faites = lignes.filter((l) => l.fait).length
  const arrive = !retenu && n >= jusqua
  const degrade = useId()
  return (
    <>
      <Titre key={String(arrive && jusqua === 100)} sous={sous}>{titre}</Titre>
      <div className="pc-scene">
        <div className="pc-anneau anneau" data-tourne={!arrive || undefined} role="progressbar" aria-label="Personnalisation" aria-valuemin={0} aria-valuemax={100} aria-valuenow={arrive ? jusqua : undefined}>
          <svg viewBox="0 0 220 220" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <defs>
              <linearGradient id={degrade} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFC07E" /><stop offset="0.55" stopColor="#E3C8FF" /><stop offset="1" stopColor="#FFFFFF" /></linearGradient>
            </defs>
            <circle cx="110" cy="110" r={R} fill="none" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="12" />
            <circle ref={arc} cx="110" cy="110" r={R} fill="none" stroke={`url(#${degrade})`} strokeWidth="12" strokeLinecap={n ? 'round' : 'butt'} strokeDasharray={TOUR} strokeDashoffset={TOUR * (1 - ici.current / 100)} />
          </svg>
          <span className="anneau-comete" aria-hidden="true" />
          <span className="pc-anneau-moi" aria-hidden="true"><Avatar m={moi} size={260} /></span>
        </div>
      </div>
      <p className="pc-nombre" aria-hidden="true">{n}<small>%</small></p>
      <ul className="pc-lignes">
        {lignes.map((l, i) => {
          // les lignes faites se partagent le chemin : la dernière se coche juste avant l'arrivée
          const coche = l.fait && n >= Math.round((jusqua * (i + 1)) / (faites + 0.35))
          return (
            <li key={l.texte} data-coche={coche || undefined}>
              <span aria-hidden="true">{coche && <Check className="anim-pop" />}</span>
              <span className="min-w-0 flex-1 wrap-break-word">{l.texte}{l.fait ? null : <span className="sr-only"> (à venir)</span>}</span>
              {l.modifier && <button type="button" className="pc-modifier" onClick={l.modifier}><Pencil aria-hidden="true" /> Modifier<span className="sr-only"> : {l.texte}</span></button>}
            </li>
          )
        })}
      </ul>
      {children}
    </>
  )
}
