// Le calendrier de l'appli, à la place de celui de l'iPhone. Celui de l'iPhone est translucide (on voyait la fiche à
// travers) et restait parfois à l'écran après « valider », parce que le champ qui l'avait ouvert était redessiné
// entre-temps (Elisa, 25 novembre : « quand on appuie sur la date et qu'on fait valider, le calendrier reste en fond »).
// Ici : une carte blanche et opaque, on touche un jour, c'est choisi et la carte se ferme.
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { select, tap } from '../lib/haptic'
import { ferie, feriesDuMois } from '../lib/joursSpeciaux'
import { depuisLe, premierJour } from '../lib/semainePays'
import { decalerMois, grilleDuMois, isoDe, moisDe } from '../lib/moisGrille'
import { nomDePeriode, type Bornes } from '../lib/periode'
import { AuDessus } from './ui'

const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

export function ChoixDate({ titre, value, min, max, debut, sansAnnee = false, periode, onChoisir, onPeriode, onClose }: {
  titre: string
  /** Deux jours au lieu d'un, « du… au… » (Elisa, 26 déc.) : on touche le premier, puis le dernier, dans l'ordre qu'on veut. */
  onPeriode?: (p: Bornes) => void
  /** La période déjà choisie. */
  periode?: Bornes | null
  /** Une date de fin (« Jusqu'au ») : le début de l'événement, rappelé en haut et marqué d'un point dans la grille. */
  debut?: string
  /** La date choisie, « 2026-11-22 ». */
  value: string
  /** Pas avant cette date (une fin ne précède pas le début). */
  min?: string
  /** Pas après (une dépense ne se note pas des mois d'avance). */
  max?: string
  /** Un anniversaire : le jour et le mois seulement, on tourne dans la même année. */
  sansAnnee?: boolean
  onChoisir?: (iso: string) => void
  onClose: () => void
}) {
  // Une date sans année doit toujours permettre de choisir le 29 février.
  // L’année de référence n’est pas affichée : seul le mois/jour compte.
  const ancrer = (iso: string) => sansAnnee && iso ? `2024-${iso.slice(5)}` : iso
  const aujourdhui = ancrer(isoDe(new Date()))
  const [vue, setVue] = useState(() => moisDe(ancrer(value) || aujourdhui))
  const [choisi, setChoisi] = useState(() => (onPeriode ? '' : ancrer(value)))
  const [premier, setPremier] = useState<string | null>(null), [vus, setVus] = useState<Bornes | null>(periode ?? null), [fini, setFini] = useState(false)
  const [sens, setSens] = useState(0)
  const [debutSemaine] = useState(premierJour) // la semaine s'ouvre le lundi, ou le dimanche selon le pays
  const cases = useMemo(() => grilleDuMois(vue.a, vue.m, debutSemaine), [vue, debutSemaine])
  // les jours fériés du mois, en pêche (Elisa, 3 déc.) ; pas pour un anniversaire (sans année, Pâques bouge)
  const feries = useMemo(() => (sansAnnee ? [] : feriesDuMois(vue.a, vue.m)), [vue, sansAnnee])
  const ferieDe = (iso: string) => (sansAnnee ? null : ferie(iso))
  const carte = useRef<HTMLDivElement>(null)
  const glisse = useRef<{ x: number; y: number } | null>(null)
  const fermer = useRef(onClose)
  fermer.current = onClose

  useEffect(() => {
    const avant = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const image = requestAnimationFrame(() => (carte.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? carte.current)?.focus({ preventScroll: true }))
    const touche = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      fermer.current()
    }
    window.addEventListener('keydown', touche, true)
    return () => {
      cancelAnimationFrame(image)
      window.removeEventListener('keydown', touche, true)
      if (avant?.isConnected) avant.focus({ preventScroll: true })
    }
  }, [])

  const bouger = (d: number) => {
    tap()
    setSens(d)
    setVue((v) => decalerMois(v, d, sansAnnee))
  }
  // le jour choisi s'allume et se dit en toutes lettres ; le calendrier reste deux secondes pour qu'on le voie
  // (ou « OK » tout de suite), puis il s'efface en douceur (Elisa, 28 nov. : « ça part direct »)
  const [confirme, setConfirme] = useState(false)
  const [sortie, setSortie] = useState(false)
  const minuteur = useRef(0)
  useEffect(() => () => window.clearTimeout(minuteur.current), [])
  const partir = () => {
    window.clearTimeout(minuteur.current)
    setSortie(true)
    minuteur.current = window.setTimeout(() => fermer.current(), 220)
  }
  const choisir = (iso: string) => {
    select()
    if (onPeriode) {
      if (!premier) return void (setPremier(iso), setVus(null))
      const p = iso < premier ? { du: iso, au: premier } : { du: premier, au: iso }
      setVus(p)
      setPremier(null)
      setFini(true)
      onPeriode(p)
      // (le temps de voir la période se peindre)
      window.clearTimeout(minuteur.current)
      minuteur.current = window.setTimeout(partir, 480)
      return
    }
    setChoisi(iso)
    onChoisir?.(sansAnnee && iso.slice(5) !== '02-29' ? `${new Date().getFullYear()}-${iso.slice(5)}` : iso)
    setConfirme(true)
    window.clearTimeout(minuteur.current)
    minuteur.current = window.setTimeout(partir, 2000)
  }
  const nomDuMois = new Date(vue.a, vue.m, 1).toLocaleDateString('fr-FR', sansAnnee ? { month: 'long' } : { month: 'long', year: 'numeric' })
  const rond = 'presse flex h-10 w-10 items-center justify-center rounded-full bg-doux text-teinte-fonce'

  return (
    <AuDessus>
      <div data-sortie="carte" className="absolute inset-0 z-70 flex items-center justify-center px-5 transition-opacity duration-200" style={{ opacity: sortie ? 0 : 1 }} role="dialog" aria-modal="true" aria-label={titre}>
        <button className="anim-fondu absolute inset-0 bg-black/40" onClick={() => (confirme ? partir() : onClose())} tabIndex={-1} aria-label="Fermer le calendrier" />
        <div ref={carte} tabIndex={-1} style={{ transform: sortie ? 'scale(0.94)' : undefined, transition: 'transform 0.22s ease-in' }} className="anim-pop relative w-full max-w-[352px] rounded-[28px] bg-carte px-3.5 pb-3 pt-4 text-encre shadow-[0_24px_60px_-18px_rgba(29,26,43,0.5)] outline-hidden">
          {/* une date de fin : on voit d'où l'on part (la relecture du 6 déc.) */}
          <p className="px-2 text-note font-semibold text-brume">
            {!onPeriode ? titre : premier ? `Du ${nomDePeriode({ du: premier, au: premier }, true)} au…` : fini && vus ? nomDePeriode(vus) : 'Touche le premier jour'}
            {debut && <span className="font-normal"> · début le {new Date(`${debut}T12:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}</span>}
          </p>
          <div className="mt-0.5 flex items-center justify-between pl-2">
            <p key={`${vue.a}-${vue.m}`} className="anim-entre font-rond text-titre3 first-letter:uppercase max-[359px]:text-corps" aria-live="polite">{nomDuMois}</p>
            <div data-haptique="choix" className="flex gap-1.5">
              <button type="button" onClick={() => bouger(-1)} className={rond} aria-label="Mois précédent"><ChevronLeft size={20} strokeWidth={2.6} /></button>
              <button type="button" onClick={() => bouger(1)} className={rond} aria-label="Mois suivant"><ChevronRight size={20} strokeWidth={2.6} /></button>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-7 text-center text-[11px] font-bold uppercase tracking-wide text-brume" aria-hidden="true">
            {depuisLe(JOURS, debutSemaine).map((j) => <span key={j}>{j}</span>)}
          </div>
          <div
            key={`${vue.a}-${vue.m}`}
            className="mois-glisse mt-1 grid grid-cols-7 gap-y-0.5"
            style={{ '--sens': sens } as React.CSSProperties}
            onTouchStart={(e) => (glisse.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
            onTouchEnd={(e) => {
              const d = glisse.current
              glisse.current = null
              if (!d) return
              const dx = e.changedTouches[0].clientX - d.x
              const dy = e.changedTouches[0].clientY - d.y
              if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) bouger(dx < 0 ? 1 : -1)
            }}
          >
            {cases.map((iso, i) => {
              if (!iso) return <span key={i} className="h-11" />
              const on = onPeriode ? iso === premier || iso === vus?.du || iso === vus?.au : iso === choisi
              const dedans = !!vus && vus.du !== vus.au && iso >= vus.du && iso <= vus.au
              const jour = iso === aujourdhui
              const interdit = (!!min && iso < min) || (!!max && iso > max)
              const fe = ferieDe(iso)
              const depart = !!debut && iso === debut
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={interdit}
                  aria-pressed={on}
                  aria-label={`${new Date(`${iso}T12:00`).toLocaleDateString('fr-FR', sansAnnee ? { day: 'numeric', month: 'long' } : { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${fe ? `, férié : ${fe}` : ''}${depart ? ', début de l’événement' : ''}`}
                  onClick={() => choisir(iso)}
                  className={`group relative flex h-11 items-center justify-center disabled:opacity-30 ${on ? 'outline-none!' : ''}`}
                >
                  {dedans && <span aria-hidden="true" className={`anim-fondu absolute inset-y-0.5 bg-[#f1eafd] ${iso === vus!.du ? 'left-1/2' : i % 7 ? 'left-0' : 'left-0 rounded-l-full'} ${iso === vus!.au ? 'right-1/2' : i % 7 < 6 ? 'right-0' : 'right-0 rounded-r-full'}`} />}
                  <span key={on && confirme ? `c${choisi}` : 'j'} className={`relative flex aspect-square w-full max-w-10 items-center justify-center rounded-full text-corps tabular-nums transition-transform duration-150 group-active:scale-90 ${on ? 'bg-teinte font-bold text-white shadow-[0_4px_10px_-3px_rgba(112,80,213,0.6)]' : jour ? 'bg-teinte-doux font-bold text-teinte-fonce' : fe ? 'bg-peche-doux font-bold text-peche-fonce' : 'font-medium'} ${on && confirme ? 'jour-choisi' : ''}`}>
                    {Number(iso.slice(8))}
                    {/* le jour où l'événement commence : un point violet dessous */}
                    {depart && !on && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-teinte" aria-hidden="true" />}
                  </span>
                </button>
              )
            })}
          </div>
          {feries.length > 0 && (
            <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 px-2 text-note text-brume">
              <span className="sr-only">Jours fériés ce mois-ci :</span>
              {feries.map((f) => (
                <span key={f.iso} className="flex items-center gap-1">
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-peche-doux px-1 text-[11.5px] font-bold tabular-nums text-peche-fonce" aria-hidden="true">{Number(f.iso.slice(8))}</span>
                  <span>{f.nom}</span>
                </span>
              ))}
            </p>
          )}
          {confirme ? (
            <div key={choisi} className="anim-entre mt-2 flex items-center justify-between gap-2 pt-1">
              <p className="flex min-w-0 items-center gap-2 pl-2 text-sous font-bold text-teinte-fonce" role="status">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teinte text-white"><Check size={14} strokeWidth={3.2} /></span>
                <span className="truncate first-letter:uppercase">{new Date(`${choisi}T12:00`).toLocaleDateString('fr-FR', sansAnnee ? { day: 'numeric', month: 'long' } : { weekday: 'long', day: 'numeric', month: 'long' })}{ferieDe(choisi) ? ` · ${ferieDe(choisi)}` : ''}</span>
              </p>
              <button type="button" onClick={partir} className="presse min-h-11 shrink-0 rounded-full bg-teinte px-4 text-sous font-bold text-white">OK</button>
            </div>
          ) : (
            <div className="mt-2 flex items-center justify-between pt-1">
              {/* une fin : « Le même jour » (un événement d'une journée) ; sinon « Aujourd'hui », s'il peut être choisi
                  (plus de bouton grisé qui ne mène à rien) */}
              {onPeriode ? (premier && premier <= aujourdhui ? <button type="button" onClick={() => choisir(aujourdhui)} className="presse anim-fondu min-h-11 rounded-full px-3 text-sous font-bold text-teinte-fonce">Jusqu’à aujourd’hui</button> : <span />) : debut ? (
                <button type="button" onClick={() => choisir(debut)} className="presse min-h-11 rounded-full px-3 text-sous font-bold text-teinte-fonce">Le même jour</button>
              ) : !min || aujourdhui >= min ? (
                <button type="button" onClick={() => choisir(aujourdhui)} className="presse min-h-11 rounded-full px-3 text-sous font-bold text-teinte-fonce">Aujourd’hui</button>
              ) : <span />}
              <button type="button" onClick={onClose} className="presse min-h-11 rounded-full px-3 text-sous font-semibold text-brume">Annuler</button>
            </div>
          )}
        </div>
      </div>
    </AuDessus>
  )
}
