// « On personnalise ton expérience » (Elisa, 17 déc. : « une page avant, avec un truc qui fait 0, 1 %, 2 %, 3 %, qui
// tourne ») : mon personnage au milieu d'un anneau qui se remplit, le nombre qui monte, et les lignes qui se cochent au
// passage. Deux fois dans l'installation de la maison : avant les questions (ce qui est déjà fait : le profil, le
// personnage, la maison), puis à la fin, de 0 à 100 %, avec ce qu'on vient de régler. Les nombres sont vrais
// (lib/installation.ts) et les 100 % attendent que la maison soit enregistrée et relue.
import { Check } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { Member } from '../lib/types'
import { Avatar } from './ui'

const calme = () => typeof window === 'undefined' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const R = 96
const TOUR = 2 * Math.PI * R

export type LigneReglee = { texte: string; /** déjà fait (il se coche quand le nombre y passe), ou encore à demander */ fait: boolean }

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

  const h = typeof window === 'undefined' ? 800 : window.innerHeight
  // toute la liste doit tenir sans défiler : l'anneau prend la place qui reste (une fois comptés l'encoche, le bouton, le
  // nombre, le titre et les lignes) ; trop peu de place, et le nombre se met à côté de lui
  const reste = h - 197 - 196 - lignes.length * 38
  const petit = reste < 136
  const taille = petit ? 116 : Math.min(204, reste)
  const faites = lignes.filter((l) => l.fait).length
  const arrive = !retenu && n >= jusqua
  const degrade = useId()
  return (
    <div className="flex min-h-full flex-col items-center pt-2 text-center">
      <div className={petit ? 'flex items-center gap-5 pt-1' : 'contents'}>
      <div className="anneau" data-tourne={!arrive || undefined} style={{ width: taille, height: taille }}
        role="progressbar" aria-label="Personnalisation" aria-valuemin={0} aria-valuemax={100} aria-valuenow={arrive ? jusqua : undefined}>
        <svg viewBox="0 0 220 220" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
          <defs>
            <linearGradient id={degrade} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F58B5C" /><stop offset="0.55" stopColor="#8E5AD8" /><stop offset="1" stopColor="#6840CC" /></linearGradient>
          </defs>
          <circle cx="110" cy="110" r={R} fill="none" stroke="#E6DFF5" strokeWidth="13" />
          <circle ref={arc} cx="110" cy="110" r={R} fill="none" stroke={`url(#${degrade})`} strokeWidth="13" strokeLinecap={n ? 'round' : 'butt'} strokeDasharray={TOUR} strokeDashoffset={TOUR * (1 - ici.current / 100)} />
        </svg>
        <span className="anneau-comete" aria-hidden="true" />
        <span className="absolute inset-0 grid place-items-center" aria-hidden="true"><Avatar m={moi} size={Math.round(taille * 0.72)} /></span>
      </div>
      <p className={`${petit ? 'min-w-[112px] text-left' : 'mt-3'} font-rond text-[50px] font-bold leading-none tabular-nums tracking-[-0.02em] text-teinte-fonce`} aria-hidden="true">{n}<span className="ml-1 text-[26px]">%</span></p>
      </div>
      {/* la même place pour « On personnalise… » et « C'est prêt » : la liste ne bouge pas quand le titre change */}
      <div className="mt-3 min-h-[102px]">{titre}{sous && <p className="mx-auto mt-2 max-w-[300px] text-sous leading-snug text-brume text-pretty">{sous}</p>}</div>
      <ul className={`mt-3 w-full max-w-[330px] text-left ${petit ? 'space-y-1' : 'space-y-2'}`}>
        {lignes.map((l, i) => {
          // les lignes faites se partagent le chemin : la dernière se coche juste avant l'arrivée
          const coche = l.fait && n >= Math.round((jusqua * (i + 1)) / (faites + 0.35))
          return (
            <li key={l.texte} data-coche={coche || undefined} className="personnalisation-ligne flex min-h-[30px] items-center gap-3">
              <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors duration-300 ${coche ? 'bg-teinte text-white shadow-[inset_0_0_0_1.5px_var(--color-teinte)]' : 'shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.22)]'}`}>
                {coche && <Check size={14} strokeWidth={3.2} className="anim-pop" />}
              </span>
              <span className={`min-w-0 flex-1 wrap-break-word text-corps font-semibold transition-colors duration-300 ${coche ? 'text-encre' : 'text-brume'}`}>{l.texte}{l.fait ? null : <span className="sr-only"> (à venir)</span>}</span>
            </li>
          )
        })}
      </ul>
      {children}
    </div>
  )
}
