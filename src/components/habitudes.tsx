// « Ses petites habitudes » (Elisa, 25 déc.) : le coucher, le doudou, ce qui l'apaise… Sur le profil, juste sous l'humeur du
// jour. Privées au départ : on choisit ensuite une personne, plusieurs, ou toute la maison. Rien d'obligatoire : on touche un sujet, il s'ouvre, on écrit une ligne.
import { Check, ChevronRight, Eye, EyeOff, House, Lock, Plus, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Acces } from '../lib/accesTaches'
import { peutGererAllergies, peutReglerAllergies } from '../lib/allergies'
import { listeDeNoms } from '../lib/cours'
import { elideDe } from '../lib/elision'
import { animationsCalmes } from '../lib/fete'
import { ACCES_HABITUDES, direHabitude, HABITUDES, MAX_HABITUDE, propreAcces, propreHabitudes, proposees, resumeHabitudes, useHabitudes, type FicheHabitudes, type GenreHabitude, type Habitude } from '../lib/habitudes'
import { select, success, tap, warn } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { errorText } from '../lib/util'
import { ActionModifier } from './ActionModifier'
import { CarteSuggestion, Pastille, Titre, type Suggestion } from './allergies'
import { ChoixAcces } from './choixAcces'
import { Repli } from './gestes'
import { ICONES_HABITUDES, Nounours } from './habitudesIcones'
import { Btn, Etage, Sheet } from './ui'

/** Qui les voit : le cadenas quand c'est moi seulement, la maison quand c'est tout le monde, sinon les prénoms. */
function QuiVoit({ f }: { f: FicheHabitudes }) {
  const { state } = useHome()
  if (!peutReglerAllergies(f, state.me.id)) return <span className="text-legende text-brume">Notées par {state.members.find((m) => m.id === f.par)?.display_name ?? 'un proche'}</span>
  const a = propreAcces(f.acces), noms = a.visible_par.flatMap((id) => { const m = state.members.find((x) => x.id === id); return m ? [m.display_name] : [] })
  return <span className="flex min-w-0 items-center gap-1.5 text-legende text-brume">{a.visibilite === 'famille' ? <><House size={13} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />Toute la maison les voit</> : noms.length ? `Partagées avec ${noms.length <= 3 ? listeDeNoms(noms) : `${noms.length} personnes`}` : <><Lock size={13} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />Toi uniquement</>}</span>
}

/** Sur la fiche d'une personne : une ligne ou deux de ce qu'on a noté, le reste se déplie. */
export function CarteHabitudes({ membre, onModifier, compact = false }: { membre: Member; onModifier: () => void; compact?: boolean }) {
  const { state, api } = useHome()
  const { charge, de, gardee } = useHabitudes(api, state.family.id)
  const [ouvert, setOuvert] = useState(false)
  const carte = useRef<HTMLElement>(null)
  const f = de(membre.id), l = f?.liste ?? [], cachees = gardee(membre.id)
  const gere = peutGererAllergies(membre, state.me)
  if (!charge) return null
  const icone = <span className="vignette grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-[#FBEADB] text-[#A4602A]" aria-hidden="true"><Nounours size={19} strokeWidth={2} /></span>
  // une personne qui a son téléphone les note elle-même et choisit qui les voit. Rien de noté, ou gardé pour elle : la même phrase,
  // on ne dit jamais qu'il y en a (Elisa, 27 déc. : « pourquoi on voit pas les habitudes » ; la carte manquait, sans rien dire)
  if (!l.length && !gere) return (
    <section className={`groupe ${compact ? 'mt-2' : 'mt-3'} shadow-carte`}>
      <div className={`flex ${compact ? 'min-h-[54px] py-2' : 'min-h-[62px] py-2.5'} w-full items-center gap-3 pl-4 pr-3.5`}>
        {icone}
        <span className="min-w-0 flex-1"><span className="block text-corps font-semibold">Ses petites habitudes</span><span className="block text-note leading-snug text-brume">{membre.user_id ? `${membre.display_name} n’a rien partagé pour l’instant.` : 'Rien de partagé avec toi pour l’instant.'}</span></span>
      </div>
    </section>
  )
  // un autre parent les garde pour lui : on le dit, pour ne pas écrire par-dessus
  if (cachees) return (
    <section className={`groupe ${compact ? 'mt-2' : 'mt-3'} shadow-carte`}>
      <div className={`flex ${compact ? 'min-h-[54px] py-2' : 'min-h-[62px] py-2.5'} w-full items-center gap-3 pl-4 pr-3.5`}>
        {icone}
        <span className="min-w-0 flex-1"><span className="block text-corps font-semibold">Ses petites habitudes</span><span className="block text-note leading-snug text-brume">{state.members.find((m) => m.id === cachees.par)?.display_name ?? 'Un proche'} les a notées, sans les partager avec toi</span></span>
        <EyeOff size={17} strokeWidth={2.3} className="shrink-0 text-brume" aria-hidden="true" />
      </div>
    </section>
  )
  if (!f || !l.length) return (
    <section className={`groupe ${compact ? 'mt-2' : 'mt-3'} shadow-carte`}>
      <button type="button" onClick={() => (select(), onModifier())} className={`presse-ligne ligne-glisse flex ${compact ? 'min-h-[54px] py-2' : 'min-h-[62px] py-2.5'} w-full items-center gap-3 pl-4 pr-3.5 text-left`}>
        {icone}
        <span className="min-w-0 flex-1"><span className="block text-corps font-semibold">Ses petites habitudes</span><span className="block text-note leading-snug text-brume">{membre.user_id ? 'Le matin, ses petits bonheurs…' : 'Le coucher, son doudou…'}</span></span>
        <span className="flex shrink-0 items-center gap-1 text-note font-semibold text-teinte-fonce" aria-hidden="true"><Plus size={15} strokeWidth={2.8} />Ajouter</span>
      </button>
    </section>
  )
  const seule = peutReglerAllergies(f, state.me.id) && propreAcces(f.acces).visibilite === 'prive'
  return (
    <section ref={carte} className={`groupe ${compact ? 'mt-2' : 'mt-3'} scroll-mb-6 shadow-carte`}>
      <button type="button" aria-expanded={ouvert} onClick={() => { select(); setOuvert((v) => !v); if (!ouvert) window.setTimeout(() => carte.current?.scrollIntoView({ behavior: animationsCalmes() ? 'auto' : 'smooth', block: 'nearest' }), 380) }} className={`presse-ligne flex w-full items-start gap-3 ${compact ? 'py-2' : 'py-3'} pl-4 pr-3.5 text-left`}>
        {icone}
        <span className="min-w-0 flex-1">
          <span className="flex min-h-8 items-center gap-1.5 text-corps font-semibold">Ses petites habitudes{seule && <Lock size={14} strokeWidth={2.5} className="text-brume" role="img" aria-label="Privées" />}</span>
          {!ouvert && <span className="line-clamp-2 text-sous leading-snug text-brume wrap-anywhere">{resumeHabitudes(l)}</span>}
        </span>
        <ChevronRight size={18} strokeWidth={2.5} className={`mt-[7px] shrink-0 text-brume transition-transform duration-300 ${ouvert ? 'rotate-90' : ''}`} aria-hidden="true" />
      </button>
      <Repli ferme={!ouvert}>
        <div className="pb-3 pl-4 pr-4">
          <ListeHabitudes l={l} />
          <div className="mt-1.5 flex min-h-11 items-center justify-between gap-2 pl-11">
            <QuiVoit f={f} />
            {gere && <ActionModifier nom={`les petites habitudes ${elideDe(membre.display_name)}`} onClick={onModifier} />}
          </div>
        </div>
      </Repli>
    </section>
  )
}
function ListeHabitudes({ l }: { l: Habitude[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {propreHabitudes(l).map(({ k, t }) => {
        const I = ICONES_HABITUDES[k]
        return <li key={k} className="flex items-start gap-3"><span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center text-teinte-fonce" aria-hidden="true"><I size={18} strokeWidth={2.2} /></span><span className="min-w-0 flex-1"><span className="block text-note font-semibold text-brume">{direHabitude(k)}</span><span className="block text-corps leading-snug wrap-anywhere">{t}</span></span></li>
      })}
    </ul>
  )
}

/** Un champ qui grandit avec ce qu'on écrit. */
function Ligne({ valeur, onChange, exemple, dit, foyer }: { valeur: string; onChange: (t: string) => void; exemple: string; dit: string; foyer: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => { const e = ref.current; if (e) (e.style.height = 'auto', e.style.height = `${e.scrollHeight}px`) }, [valeur])
  useEffect(() => { if (foyer) ref.current?.focus({ preventScroll: true }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <textarea ref={ref} rows={1} value={valeur} onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))} maxLength={MAX_HABITUDE} aria-label={dit} placeholder={exemple} enterKeyHint="done" onKeyDown={(e) => { if (e.key === 'Enter') (e.preventDefault(), e.currentTarget.blur()) }} className="block w-full resize-none overflow-hidden bg-transparent text-[16px] leading-snug outline-hidden placeholder:text-pale" />
}

export function HabitudesSheet({ membre, suggestion, onFait, onClose }: { membre: Member; suggestion?: Suggestion; /** enregistrées (le partage les coche tout de suite) */ onFait?: (l: Habitude[]) => void; onClose: () => void }) {
  const { state, api } = useHome()
  const { de, garder } = useHabitudes(api, state.family.id)
  const [fiche] = useState(() => de(membre.id) ?? null)
  const avant = fiche?.liste ?? []
  const regle = peutReglerAllergies(fiche, state.me.id)
  const [acces, setAcces] = useState<Acces>(fiche?.acces ?? ACCES_HABITUDES)
  const [liste, setListe] = useState<Habitude[]>(avant)
  const [neuve, setNeuve] = useState<GenreHabitude | null>(null)
  const [etape, setEtape] = useState<'non' | 'envoi' | 'fait' | 'ferme'>('non')
  const [souci, setSouci] = useState<string | null>(null)
  const soi = membre.id === state.me.id
  const reste = proposees(!membre.user_id, avant).filter((k) => !liste.some((h) => h.k === k))
  const propre = propreHabitudes(liste)
  const enregistrer = async () => {
    if (etape !== 'non') return
    setSouci(null)
    setEtape('envoi')
    try {
      await garder(membre.id, propre, acces)
      if (suggestion) await api.partagesVus(membre.id, suggestion.id).catch(() => undefined)
      success()
      onFait?.(propre)
      setEtape('fait')
      window.setTimeout(() => setEtape('ferme'), 700)
      window.setTimeout(onClose, 1050)
    } catch (e) {
      warn()
      setEtape('non')
      setSouci(errorText(e))
    }
  }
  return (
    <Sheet title={soi ? 'Mes petites habitudes' : 'Ses petites habitudes'} onClose={onClose} ferme={etape === 'ferme'} tall footer={
      <>
        {souci && <p role="alert" className="mb-2 px-1 text-center text-note font-semibold text-peche-fonce">{souci}</p>}
        <Btn disabled={etape === 'envoi'} manque={etape === 'non' && !propre.length && !avant.length ? 'une petite habitude' : null} onClick={() => void enregistrer()}>{etape === 'fait' || etape === 'ferme' ? <><Check size={20} strokeWidth={3} className="anim-pop" aria-hidden="true" /> Enregistré</> : 'Enregistrer'}</Btn>
      </>
    }>
      {suggestion && <CarteSuggestion membre={membre.id} s={suggestion} onRien={onClose} onSouci={setSouci} />}
      <p className="mb-5 px-1 text-center text-sous leading-snug text-brume" style={{ textWrap: 'balance' }}>{soi ? 'Les petits riens qui font ton quotidien.' : `Les petits riens qui font le quotidien ${elideDe(membre.display_name)}.`}</p>
      {liste.length > 0 && (
        <div className="groupe mb-6 shadow-carte">
          {liste.map(({ k, t }, i) => {
            const I = ICONES_HABITUDES[k]
            return (
              <div key={k} className="anim-entre flex items-start gap-3 pl-4">
                <span className="mt-3 grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-teinte-doux text-teinte-fonce" aria-hidden="true"><I size={17} strokeWidth={2.3} /></span>
                <div className={`flex min-w-0 flex-1 items-start py-3 ${i < liste.length - 1 ? 'border-b border-trait' : ''}`}>
                  <div className="min-w-0 flex-1"><p className="mb-0.5 text-note font-semibold text-brume" aria-hidden="true">{direHabitude(k, soi)}</p><Ligne valeur={t} foyer={neuve === k} exemple={HABITUDES[k].exemple} dit={direHabitude(k, soi)} onChange={(v) => setListe((x) => x.map((h) => (h.k === k ? { k, t: v } : h)))} /></div>
                  <button type="button" onClick={() => (tap(), setListe((x) => x.filter((h) => h.k !== k)))} aria-label={`Enlever : ${direHabitude(k, soi)}`} className="presse -my-1 grid h-11 w-11 shrink-0 place-items-center text-pale"><X size={16} strokeWidth={2.6} aria-hidden="true" /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      {reste.length > 0 && (
        <>
          <h3 className="mb-2.5 px-1 font-rond text-titre3">{liste.length ? 'Ajouter' : 'Par quoi commencer ?'}</h3>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Sujets">
            {reste.map((k) => { const I = ICONES_HABITUDES[k]; return <Pastille key={k} on={false} role="bouton" onClick={() => (setNeuve(k), setListe((x) => [...x, { k, t: '' }]))}><I size={17} strokeWidth={2.2} className="-ml-1 text-teinte-fonce" aria-hidden="true" />{direHabitude(k, soi)}</Pastille> })}
          </div>
        </>
      )}
      {/* privées tant qu'on n'a rien choisi d'autre (Elisa, 25 déc. au soir) */}
      <Etage ouvert={liste.length > 0}>
        <section className="mt-6">
          <Titre icone={<Eye strokeWidth={2.4} />}>Qui peut les voir ?</Titre>
          {regle
            ? <ChoixAcces allergies grand surFond acces={acces} onChange={setAcces} members={state.members.filter((m) => m.id !== membre.id)} moi={state.me.id} pour={null} />
            : <p className="px-1 text-sous text-brume">{state.members.find((m) => m.id === fiche?.par)?.display_name ?? 'Un proche'} les a notées et choisit qui les voit.</p>}
        </section>
      </Etage>
    </Sheet>
  )
}
