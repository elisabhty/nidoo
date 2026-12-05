import { useEffect, useId, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { useHome } from '../lib/store'
import { joursDeSuite, prochainPalier, serieDe, type Serie } from '../lib/serie'
import { Btn, Confettis, Sheet } from './ui'

/** Revenir chaque jour (Elisa, 5 déc., inspirée de Cozy Couples) : la flamme de la série, la semaine cochée, et
 *  l'étoile du jour qui grandit avec la série. Jamais de reproche : un jour manqué, la série repart, les étoiles restent. */

/** La flamme, dessinée (pas d'emoji) ; éteinte (grise) tant qu'aujourd'hui n'a pas encore compté. */
export function Flamme({ size = 20, eteinte = false, className = '' }: { size?: number; eteinte?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 32 40" width={size * 0.8} height={size} className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`f${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={eteinte ? '#C9C3D6' : '#FFA02E'} />
          <stop offset="1" stopColor={eteinte ? '#A9A2B8' : '#FF5A1F'} />
        </linearGradient>
        <linearGradient id={`c${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={eteinte ? '#ECE9F2' : '#FFE1B0'} />
          <stop offset="1" stopColor={eteinte ? '#DAD5E3' : '#FFB27A'} />
        </linearGradient>
      </defs>
      <path
        fill={`url(#f${id})`}
        d="M16 1.5c1.3 5.4 6.6 8.8 8.7 13.7 2.6 6 .8 12.9-4.1 16.9A12.3 12.3 0 0 1 3.9 27.8c-.9-4.3.6-8.2 3.3-11.4.3 2.7 1.5 4.6 3.5 5.7-.8-7.4 2-14.6 5.3-20.6z"
      />
      <path fill={`url(#c${id})`} d="M16.9 18.4c.6 2.9 3.7 4.5 4.4 7.5.8 3.5-1.7 6.8-5.3 7.1-3.4.3-6.2-2.4-5.9-5.8.2-1.9 1.2-3.4 2.5-4.5 0 1.4.6 2.5 1.5 3.1-.3-2.8.9-5.4 2.8-7.4z" />
    </svg>
  )
}

/** La semaine, du lundi au dimanche : les jours qui ont compté sont cochés, aujourd'hui est entouré. */
export function Semaine({ serie }: { serie: Serie }) {
  return (
    <ol className="flex justify-between gap-1" aria-label="Cette semaine">
      {serie.semaine.map((j) => (
        <li key={j.cle} className="flex flex-1 flex-col items-center gap-2" aria-label={`${j.lettre}${j.ajd ? ', aujourd’hui' : ''} : ${j.fait ? 'compté' : j.avenir ? 'à venir' : 'pas compté'}`}>
          <span className={`text-mini ${j.ajd ? 'font-extrabold text-encre' : 'font-semibold text-brume'}`} aria-hidden="true">
            {j.lettre}
          </span>
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-300 ${j.fait ? 'bg-teinte text-white' : j.ajd ? 'bg-carte ring-2 ring-inset ring-teinte' : 'bg-neutre'}`}
            aria-hidden="true"
          >
            {j.fait && <Check size={17} strokeWidth={3.2} />}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Ma série, relue à chaque étoile gagnée (dans star_log : rien de nouveau à garder). */
export function useSerie(): Serie | null {
  const { state, api } = useHome()
  const fid = state?.family.id
  const mid = state?.me.id
  const etoiles = state?.family.stars
  const [serie, setSerie] = useState<Serie | null>(null)
  useEffect(() => {
    if (!fid || !mid) return
    let vivant = true
    api
      .joursEtoiles(fid, mid)
      .then((d) => vivant && setSerie(serieDe(d)))
      .catch(() => undefined)
    return () => {
      vivant = false
    }
  }, [api, fid, mid, etoiles])
  return serie
}

/** La pastille de l'accueil, à côté des étoiles. */
export function PastilleSerie({ serie, onClick }: { serie: Serie; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="presse flex min-h-11 items-center gap-1 rounded-full bg-[#FFEEE4] px-2.5 text-[17px] font-bold tabular-nums text-[#7A3413]"
      aria-label={`${joursDeSuite(serie.jours)}. Ta série`}
    >
      <Flamme size={21} eteinte={!serie.aujourdhui} />
      <span key={serie.jours} className="anim-pop inline-block">
        {serie.jours}
      </span>
    </button>
  )
}

const PALIERS = [
  { de: 1, texte: '1 ou 2 jours de suite', gain: 1 },
  { de: 3, texte: 'Dès 3 jours de suite', gain: 2 },
  { de: 7, texte: 'Dès 7 jours de suite', gain: 3 },
]

/** « Ta série » : la flamme, la semaine, et comment ça marche. */
export function SerieSheet({ serie, onClose }: { serie: Serie; onClose: () => void }) {
  const ici = serie.jours >= 7 ? 2 : serie.jours >= 3 ? 1 : 0
  return (
    <Sheet title="Ta série" onClose={onClose}>
      <div className="flex flex-col items-center text-center">
        <Flamme size={64} eteinte={!serie.aujourdhui} className="anim-flotte" />
        <p className="mt-2 font-rond text-titre1">{serie.jours ? joursDeSuite(serie.jours) : 'Ta série commence aujourd’hui'}</p>
        <p className="mt-1 max-w-[300px] text-sous text-brume">
          {serie.aujourdhui ? 'Aujourd’hui compte déjà. À demain !' : serie.jours ? 'Passe à la maison aujourd’hui pour continuer.' : 'Chaque jour où tu passes à la maison compte.'}
        </p>
      </div>
      <div className="groupe mt-5 px-3 py-4">
        <Semaine serie={serie} />
      </div>
      {serie.record > serie.jours && <p className="mt-2 px-1 text-note text-brume">Ta plus longue série : {joursDeSuite(serie.record)}.</p>}

      <p className="entete mt-5 !px-1">L’étoile du jour</p>
      <div className="groupe">
        {PALIERS.map((p, i) => (
          <div key={p.de} className={`flex min-h-[52px] items-center gap-3 px-4 ${i < PALIERS.length - 1 ? 'border-b border-trait' : ''}`}>
            <p className={`flex-1 text-corps ${i === ici ? 'font-bold' : ''}`}>{p.texte}</p>
            <span className={`flex items-center gap-1 text-appel font-semibold ${i === ici ? 'text-teinte' : 'text-brume'}`}>
              +{p.gain} <img src="./art/picto-etoile.webp" alt="" className="h-[17px] w-[17px]" />
              <span className="sr-only">par jour</span>
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 px-1 text-note leading-snug text-brume">
        Elle arrive toute seule quand tu passes à la maison, une fois par jour, pour toute la famille. Chaque étoile gagnée
        fait compter la journée. Un jour sans passer ? La série repart le lendemain, et tes étoiles restent.
      </p>
    </Sheet>
  )
}

/** Le moment du jour, en plein écran, une fois par jour : la flamme, la semaine, l'étoile gagnée. */
export function SerieDuJour({ gain, jours, serie: lue, onClose }: { gain: number; jours: number; serie: Serie | null; onClose: () => void }) {
  const titre = useId()
  const cadre = useRef<HTMLDivElement>(null)
  useEffect(() => {
    cadre.current?.focus({ preventScroll: true })
  }, [])
  // la série relue peut avoir un temps de retard sur l'étoile qu'on vient de prendre : aujourd'hui compte
  const serie = lue && { ...lue, jours, aujourdhui: true, semaine: lue.semaine.map((j) => (j.ajd ? { ...j, fait: true } : j)) }
  const suite = prochainPalier(jours)
  return (
    <div ref={cadre} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titre} className="fixed inset-0 z-[90] flex flex-col bg-fond px-6 outline-none anim-fondu" style={{ paddingTop: 'calc(var(--sat) + 24px)', paddingBottom: 'calc(var(--sab) + 20px)' }}>
      {(jours === 3 || jours === 7) && <Confettis />}
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <span className="anim-pop relative flex items-center justify-center">
          <span className="absolute h-32 w-32 rounded-full bg-[#FFB27A]/25 blur-2xl" aria-hidden="true" />
          <Flamme size={104} className="relative" />
        </span>
        <h2 id={titre} className="anim-entre mt-5 font-rond text-[32px] font-extrabold leading-tight tracking-[-0.02em]" style={{ animationDelay: '120ms' }}>
          {jours === 1 ? (lue && lue.record > 0 ? 'C’est reparti !' : 'Premier jour !') : `${joursDeSuite(jours)} !`}
        </h2>
        {serie && (
          <div className="anim-entre mt-6 w-full max-w-[360px] rounded-[22px] bg-carte px-3 py-4 shadow-carte" style={{ animationDelay: '220ms' }}>
            <Semaine serie={serie} />
          </div>
        )}
        <p className="anim-entre mt-6 flex items-center gap-1.5 text-titre3 font-bold" style={{ animationDelay: '320ms' }}>
          +{gain} <img src="./art/picto-etoile.webp" alt="" className="h-6 w-6" /> pour la maison
        </p>
        <p className="anim-entre mt-1.5 max-w-[300px] text-sous text-brume" style={{ animationDelay: '380ms' }}>
          {suite ? `Ton étoile du jour. Dès ${suite.jours} jours de suite, c’est +${suite.gain} chaque jour.` : 'Ton étoile du jour, au plus haut : +3 chaque jour.'}
        </p>
      </div>
      <Btn onClick={onClose}>Continuer</Btn>
    </div>
  )
}
