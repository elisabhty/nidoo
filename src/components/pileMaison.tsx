// La pile du moment, juste sous la maison (maquette d'Elisa, 15 déc. : « édition immersive ») : l'agenda, les tâches et
// le repas dans une seule carte, un onglet chacun, dans cet ordre (Elisa, 15 déc. au soir). Elle réunit « Ton quotidien » et « Ce soir, on mange quoi ? » : on
// coche une tâche, on règle les convives ou on ouvre un rendez-vous sans quitter la Maison.
import { MochiLa } from './mochiVide'
import { CalendarDays, Check, ChevronRight, ListChecks, Plus, Utensils } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Go } from '../App'
import { assignes, tachePourMoi } from '../lib/ajoutTache'
import { accesDe, quiVoitTache } from '../lib/accesTaches'
import { bravo, petille } from '../lib/fete'
import { choc, select, success, tap } from '../lib/haptic'
import { homeStories } from '../lib/homeStories'
import { fetesDuCalendrier } from '../lib/fetes'
import { nextOccurrence } from '../lib/util'
import { enGlissant } from '../lib/mouvement'
import { useRetraits } from '../lib/repentirs'
import { cleEvenement } from '../lib/retirer'
import { useHome } from '../lib/store'
import { useSynchro } from '../lib/synchro'
import type { FamEvent, ListItem, Member } from '../lib/types'
import { tachesAFaire } from '../lib/tachesRepetees'
import { CeSoir } from './ceSoir'
import { echeanceDite, heureCourte, jourEcheance } from './choixEcheance'
import { SigneTache } from './choixQui'
import { BoutonAnnuler } from './gestes'
import { useChangements } from '../lib/useDeux'
import { jourDe as isoLocal } from '../lib/garde'
import { dansJours, jourOuvert, joursEntre, moment, placeDe, rangerJours } from '../lib/joursAccueil'
import { useMaintenant } from '../lib/maintenant'
import { VueAgenda } from './agendaAccueil'
import { Nombre } from './ui'

type Onglet = 'agenda' | 'taches' | 'menu'
// l'onglet qu'on regardait, gardé tant que l'appli reste ouverte
let dernier: Onglet = 'agenda'

const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function PileMaison({ go, prochains, onEvenement, onPreparatifs, onChangement, onAjouter, onAgenda, onTaches }: {
  go: (t: Go) => void; /** les rendez-vous à venir, du plus proche au plus lointain */ prochains: { e: FamEvent; at: Date }[]
  onEvenement: (e: FamEvent, at: Date) => void; /** ce qu'il reste à préparer, à cocher sans ouvrir la fiche */ onPreparatifs: (e: FamEvent, at: Date) => void; /** un enfant qui change de maison : sa page */ onChangement: (enfant: string) => void; /** la fiche « Nouvel événement », sans quitter la Maison */ onAjouter: () => void; onAgenda: () => void; /** l'onglet « À faire » : une tâche précise, ou le champ pour en écrire une */ onTaches: (id?: string, saisir?: boolean) => void
}) {
  const { state } = useHome()
  const { me } = state
  const [onglet, setOnglet] = useState<Onglet>(dernier)
  const [quand, setQuand] = useState('ce soir')
  const taches = tachesAFaire(state.items)
  const visibles = prochains.filter((x) => homeStories({ members: state.members, moments: [], endroits: state.endroits }, me.id, x)[0]?.kind === 'evenement')
  const barre = useRef<HTMLDivElement>(null)

  // la hauteur suit l'onglet en douceur : ce qui est dessous glisse au lieu de sauter
  const cadre = useRef<HTMLDivElement>(null)
  const contenu = useRef<HTMLDivElement>(null)
  const avant = useRef<{ vue: string; h: number } | null>(null)
  // (dans l'agenda, un rendez-vous de plus ou de moins aussi)
  // (supprimé : il se barre ici même, puis se replie pendant que le suivant arrive)
  const retraits = useRetraits()
  const sEnVa = (x: { e: FamEvent }) => retraits.get(cleEvenement(x.e.id))?.phase === 'part'
  // les arrivées et les départs d'un enfant entre ses deux maisons, à leur date parmi les rendez-vous
  const auj = isoLocal(new Date()), bouge = useChangements(auj, isoLocal(new Date(Date.now() + 14 * 864e5))).filter((c) => c.at.getTime() > Date.now())
  const maintenant = useMaintenant()
  const tous = [...visibles.filter((x) => !sEnVa(x)).map((x) => ({ at: placeDe(x.e, x.at, maintenant), x, c: null })), ...bouge.map((c) => ({ at: c.at.getTime(), x: null, c }))].sort((a, b) => a.at - b.at)
  // par journée ; ceux qui s'en vont restent à leur place le temps de se replier
  const jours = rangerJours([...visibles.map((x) => ({ e: x.e, at: x.at, c: null, part: sEnVa(x) })), ...bouge.map((c) => ({ e: null, at: c.at, c, part: false }))], maintenant)
  // les fêtes des quinze jours (Saint-Sylvestre, Épiphanie…), en petit sous les rendez-vous
  const seules = fetesDuCalendrier(state)
  const fetes = state.events.filter((e) => seules.has(e.id) && !retraits.has(cleEvenement(e.id))).map((e) => ({ e, at: nextOccurrence(e) })).filter((x) => { const n = joursEntre(maintenant, x.at); return n >= 0 && n <= 14 }).sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 3)
  const rien = !jours.length
  // rien à montrer, mais on ne le sait que par la copie gardée sur le téléphone : on attend la vraie réponse
  const synchro = useSynchro()
  const attend = rien && !synchro.fraiche ? (synchro.echec ? 'rate' : 'lit') : null
  // la journée ouverte : celle qu'on a touchée, sinon la première
  const [choisi, setChoisi] = useState<string | null>(null)
  const ouvert = jourOuvert(jours, choisi)
  const vue = onglet === 'agenda' ? `agenda ${attend ?? `${ouvert?.cle ?? 'vide'} ${tous.map((y) => y.x?.e.id ?? y.c?.cle).join()} ${fetes.map((x) => x.e.id).join()}`}` : onglet
  // (la hauteur d'avant est celle qu'on voyait : une ligne a pu se replier depuis)
  useEffect(() => {
    if (!contenu.current || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([x]) => { if (avant.current) avant.current.h = x.target.getBoundingClientRect().height })
    ro.observe(contenu.current)
    return () => ro.disconnect()
  }, [])
  useLayoutEffect(() => {
    const c = cadre.current, h = contenu.current?.getBoundingClientRect().height ?? 0
    const a = avant.current
    avant.current = { vue, h }
    // (un rendez-vous qui se replie, un autre qui s'ouvre à sa suite : on va vers la hauteur qu'il y aura après, pas vers
    // celle de cet instant ; sinon la carte grandissait, puis sautait de 77 px)
    const plis = [...(contenu.current?.querySelectorAll<HTMLElement>('.repli-ferme') ?? [])].reduce((n, x) => n + x.offsetHeight, 0)
    const ouvre = [...(contenu.current?.querySelectorAll<HTMLElement>('.ligne-grandit') ?? [])].reduce((n, x) => n + (x.firstElementChild?.scrollHeight ?? 0) - x.offsetHeight, 0)
    const apres = h - plis + ouvre
    if (!c || !a || a.vue === vue || !a.h || !h || Math.abs(a.h - apres) < 1 || calme() || !c.animate) return
    // (la coupe se pose et s'enlève à la main : dans l'animation, l'iPhone la gardait parfois après, et le bord des
    // contenus était coupé)
    c.style.overflow = 'clip'
    // (au même rythme que la ligne qui part et que celle qui la remplace : .depart-doux, .ligne-grandit)
    const an = c.animate([{ height: `${a.h}px` }, { height: `${apres}px` }], plis || ouvre ? { duration: 440, delay: 100, easing: 'cubic-bezier(0.45, 0, 0.1, 1)', fill: 'backwards' } : { duration: 320, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'backwards' })
    const fin = () => { c.style.overflow = '' }
    an.onfinish = fin
    an.oncancel = fin
  })

  const onglets: { k: Onglet; nom: string; icone: ReactNode; n?: number }[] = [
    { k: 'agenda', nom: 'Agenda', icone: <CalendarDays size={15} strokeWidth={2.4} />, n: visibles.filter((x) => !retraits.has(cleEvenement(x.e.id)) && moment(x.e, x.at, maintenant) !== 'passe').length + bouge.length },
    { k: 'taches', nom: 'Tâches', icone: <ListChecks size={16} strokeWidth={2.4} />, n: taches.length },
    { k: 'menu', nom: quand.startsWith('demain') ? 'Menu demain' : `Menu du ${quand.endsWith('midi') ? 'midi' : 'soir'}`, icone: <Utensils size={15} strokeWidth={2.4} /> },
  ]
  const i = onglets.findIndex((o) => o.k === onglet)
  const choisir = (k: Onglet) => {
    if (k === onglet) return
    select()
    dernier = k
    // (la carte du repas a pu changer de hauteur depuis : on part de celle d'aujourd'hui)
    avant.current = { vue, h: contenu.current?.getBoundingClientRect().height ?? 0 }
    setOnglet(k)
  }
  return (
    <section aria-label="En ce moment" className="pile-du-moment">
      <div ref={barre} role="tablist" aria-label="En ce moment" className="pile-onglets relative isolate grid grid-cols-3 rounded-full p-1">
        <span aria-hidden="true" className="absolute bottom-1 left-1 top-1 pile-curseur -z-10 rounded-full transition-transform duration-300 motion-reduce:transition-none" style={{ width: 'calc((100% - 8px) / 3)', transform: `translateX(${i * 100}%)`, transitionTimingFunction: 'var(--ressort)' }} />
        {onglets.map((o, j) => (
          <button key={o.k} type="button" role="tab" id={`pile-${o.k}`} aria-selected={o.k === onglet} aria-controls={`pile-vue-${o.k}`} tabIndex={o.k === onglet ? 0 : -1} onClick={() => choisir(o.k)}
            onKeyDown={(e) => {
              const pas = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
              if (!pas) return
              e.preventDefault()
              const s = onglets[(j + pas + 3) % 3]
              choisir(s.k)
              barre.current?.querySelector<HTMLElement>(`#pile-${s.k}`)?.focus()
            }}
            aria-label={o.n ? `${o.nom}, ${o.n}` : o.nom}
            className={`pile-onglet flex min-h-10 min-w-0 items-center justify-center gap-1.5 rounded-full px-1 font-bold transition-colors duration-200 ${o.k === onglet ? 'text-[#5a35bd]' : 'text-brume'}`}>
            <span key={o.k === onglet ? 'on' : 'off'} aria-hidden="true" className={`pile-icone shrink-0 ${o.k === onglet ? 'icone-saute' : ''}`}>{o.icone}</span>
            <span className="truncate">{o.nom}</span>
            {!!o.n && <span aria-hidden="true" className={`grid h-[19px] min-w-[19px] shrink-0 place-items-center rounded-full px-1 text-[11.5px] font-extrabold tabular-nums ${o.k === onglet ? 'bg-white' : 'bg-[#f1eef9]'}`}><Nombre n={o.n} /></span>}
          </button>
        ))}
      </div>
      <div className="pile-carte mt-2.5 rounded-[26px] p-2.5" data-agenda={onglet === 'agenda' || undefined}>
        <div ref={cadre}>
          {/* (flow-root : les marges négatives de ses bords comptent dans sa hauteur, sinon la carte bougeait de 8 px) */}
          <div ref={contenu} className="flow-root">
            {/* le repas reste monté : ses menus ne se rechargent pas à chaque passage */}
            <div role="tabpanel" id="pile-vue-menu" aria-labelledby="pile-menu" hidden={onglet !== 'menu'} className={onglet === 'menu' ? 'pile-vue p-1' : undefined}><CeSoir go={go} onQuand={setQuand} /></div>
            {onglet === 'taches' && <div role="tabpanel" id="pile-vue-taches" aria-labelledby="pile-taches" className="pile-vue p-1"><VueTaches taches={taches} maintenant={maintenant} onTaches={onTaches} /></div>}
            {onglet === 'agenda' && <div role="tabpanel" id="pile-vue-agenda" aria-labelledby="pile-agenda" className="pile-vue"><VueAgenda jours={jours} fetes={fetes} ouvert={ouvert} attend={attend} maintenant={maintenant} onJour={setChoisi} onChangement={onChangement} onEvenement={onEvenement} onPreparatifs={onPreparatifs} onAjouter={onAjouter} onAgenda={onAgenda} /></div>}
          </div>
        </div>
      </div>
    </section>
  )
}

/** Combien de temps une tâche cochée reste là, barrée, avec « Annuler » au bout de sa ligne. */
const REPENTIR = 3600
/** Trois tâches au plus : celles qui pressent d'abord, puis les miennes. On coche d'un toucher ; la ligne se barre et
 *  propose « Annuler » sur place (plus de notification : Elisa, 16 déc.), puis elle s'efface et la suivante prend sa place,
 *  en glissant (Elisa, 25 déc. : « quand elle part, la tâche, c'est pas fluide » : la ligne était écrasée, et la carte
 *  grandissait d'un coup quand une quatrième tâche attendait). */
function VueTaches({ taches, maintenant, onTaches }: { taches: ListItem[]; maintenant: Date; onTaches: (id?: string, saisir?: boolean) => void }) {
  const { state, run } = useHome()
  const { me, members } = state
  const racine = useRef<HTMLDivElement>(null)
  /** celles qu'on vient de cocher : encore là, barrées, puis elles s'en vont */
  const [faites, setFaites] = useState<{ t: ListItem; rang: number; n: number; ecrit: Promise<boolean> }[]>([])
  /** celle qu'on vient de décocher, ou qui n'a pas pu s'enregistrer : elle réagit un instant */
  const [reagit, setReagit] = useState<{ id: string; quoi: 'revient' | 'rate' } | null>(null)
  const courantes = useRef(faites)
  courantes.current = faites
  const vivant = useRef(true)
  const minuteurs = useRef<number[]>([])
  useEffect(() => {
    vivant.current = true
    return () => {
      vivant.current = false
      minuteurs.current.forEach((t) => window.clearTimeout(t))
    }
  }, [])
  const plusTard = (f: () => void, ms: number) => void minuteurs.current.push(window.setTimeout(f, ms))
  const poids = (t: ListItem) => `${t.echeance ?? '9999'}|${t.heure ?? '99'}|${tachePourMoi(t, me.id) ? 0 : 1}|${t.created_at}`
  const rangees = [...taches].filter((t) => !faites.some((f) => f.t.id === t.id)).sort((a, b) => poids(a).localeCompare(poids(b)))
  const lignes: { t: ListItem; fait: boolean }[] = rangees.slice(0, Math.max(0, 3 - faites.length)).map((t) => ({ t, fait: false }))
  for (const f of [...faites].sort((a, b) => a.rang - b.rang)) lignes.splice(Math.min(f.rang, lignes.length), 0, { t: f.t, fait: true })
  const reste = taches.length - lignes.filter((l) => !l.fait).length

  /** `apres` : l'écriture d'avant, sur la même tâche (cochée puis annulée aussitôt : elles partent dans l'ordre). */
  const poser = (t: ListItem, done: boolean, apres?: Promise<boolean>) =>
    run(async (a) => (await apres, a.toggleItem(t, me.id)), undefined, (st) => ({ ...st, items: st.items.map((x) => (x.id === t.id ? { ...x, done, done_by: done ? st.me.id : null } : x)) }))
  const oublier = (id: string, quoi?: 'revient' | 'rate') => {
    if (!vivant.current) return
    setFaites((l) => l.filter((f) => f.t.id !== id))
    if (!quoi) return
    setReagit({ id, quoi })
    plusTard(() => vivant.current && setReagit((x) => (x?.id === id ? null : x)), 600)
  }
  const annuler = (t: ListItem) => {
    const f = faites.find((x) => x.t.id === t.id)
    if (!f) return
    choc()
    oublier(t.id, 'revient')
    void poser({ ...t, done: true }, false, f.ecrit)
  }
  const cocher = async (t: ListItem, rang: number, rond: Element) => {
    if (faites.some((f) => f.t.id === t.id)) return annuler(t)
    tap()
    if (taches.length === 1) bravo(rond)
    else petille(rond)
    const n = Date.now()
    const ecrit = poser(t, true)
    setFaites((l) => [...l, { t, rang, n, ecrit }])
    if (!(await ecrit)) return oublier(t.id, 'rate')
    success()
    // (cochée, annulée, recochée : seul le dernier geste la fait partir)
    plusTard(() => {
      const elle = courantes.current.find((f) => f.n === n)
      if (!vivant.current || !elle) return
      // (une autre, cochée plus bas, remonte d'un rang : elle reste devant celles qui la suivaient)
      enGlissant(racine.current, () => setFaites((l) => l.filter((f) => f.n !== n).map((f) => (f.rang > elle.rang ? { ...f, rang: f.rang - 1 } : f))), { depart: true })
    }, REPENTIR)
  }

  if (!lignes.length)
    return (
      <div ref={racine} className="flow-root"><div data-glisse="rien" className="flex items-center gap-3 py-1">
        <MochiLa pose="fait" taille={62} />
        <span className="min-w-0 flex-1">
          <span className="block text-sous font-extrabold">Tout est fait</span>
          <span className="block text-note text-brume">Rien à faire pour l’instant</span>
        </span>
        <button type="button" aria-label="Ajouter une tâche" onClick={() => (tap(), onTaches(undefined, true))} className="presse plus-tourne grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><Plus size={21} strokeWidth={2.6} aria-hidden="true" /></button>
      </div></div>
    )
  return (
    <div ref={racine} className="flow-root">
      <ul className="-mt-[5px]">
        {lignes.map(({ t, fait }, rang) => {
          const gens = assignes(t).map((id) => members.find((m) => m.id === id)).filter((m): m is Member => !!m)
          // (« Dans 3 jours », comme l'agenda ; au-delà de deux semaines, juste la date)
          const pour = t.echeance ? echeanceDite(t.echeance, maintenant) : null, jour = t.echeance ? jourEcheance(t.echeance) : null
          const avant = jour ? joursEntre(maintenant, jour) : 0, quand = jour && avant > 1 && avant < 15 ? `${dansJours(jour, maintenant)} · ${jour.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })}` : pour?.texte
          return (
            <li key={t.id} data-glisse={t.id} className={`pile-tache ${rang ? 'pile-tache-trait' : ''} ${reagit?.id === t.id && reagit.quoi === 'rate' ? 'secoue' : ''}`}>
              <div className="pile-tache-ligne">
                <button type="button" role="checkbox" aria-checked={fait} aria-label={`${t.title} : ${fait ? 'fait, toucher pour annuler' : 'cocher'}`} onClick={(e) => void cocher(t, rang, e.currentTarget)} className="presse -ml-1.5 grid h-11 w-11 shrink-0 place-items-center">
                  <span className={`grid h-[26px] w-[26px] place-items-center rounded-full transition-colors duration-200 ${fait ? 'coche-saut bg-vert text-white' : `shadow-[inset_0_0_0_2px_#CFC9DC] ${reagit?.id === t.id ? 'coche-retire' : ''}`}`}>{fait && <Check size={15} strokeWidth={3.4} />}</span>
                </button>
                <button type="button" onClick={() => (tap(), onTaches(t.id))} aria-label={`Ouvrir : ${t.title}`} className="presse flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left">
                  <span className="min-w-0 flex-1">
                    <span className={`line-clamp-2 text-sous font-bold leading-snug transition-colors duration-300 ${fait ? 'text-brume' : ''}`}><span className={`trait-barre ${fait ? 'trait-barre-mis' : ''}`}>{t.title}</span></span>
                    {pour && !fait && <span className={`mt-0.5 block text-note leading-snug ${pour.presse ? 'echeance-presse' : 'text-brume'}`} data-retard={pour.retard}>{quand}{t.heure && ` · ${heureCourte(t.heure)}`}</span>}
                  </span>
                  {/* la maison (toute la maison), les têtes, le cadenas d'une tâche privée : comme dans Organiser (Elisa, 20 déc.) */}
                  {!fait && <SigneTache pour={gens} voient={quiVoitTache(t, members)} acces={accesDe(t)} taille={26} />}
                </button>
                {fait && <BoutonAnnuler dit={`${t.title} : fait`} duree={REPENTIR} onClick={() => annuler(t)} />}
              </div>
            </li>
          )
        })}
      </ul>
      <div data-glisse="pied" className="pile-pied pile-pied-taches">
        <button type="button" onClick={() => (tap(), onTaches(undefined, true))} className="presse flex min-h-11 items-center gap-1 rounded-full bg-teinte-doux px-3.5 text-note font-bold text-teinte-fonce"><Plus size={16} strokeWidth={2.7} aria-hidden="true" /> Ajouter</button>
        <button type="button" onClick={() => (tap(), onTaches())} aria-label={`Voir les ${taches.length} tâches`} className="pile-lien presse ml-auto">Voir tout <ChevronRight size={14} strokeWidth={2.8} className="mt-px shrink-0" aria-hidden="true" /></button>
      </div>
    </div>
  )
}

/** La date d'un rendez-vous, comme une petite feuille de calendrier : le jour de la semaine, et la date en grand. */
export function FeuilleDate({ d }: { d: Date }) {
  return (
    <span className="flex h-full w-full flex-col items-center justify-center leading-none">
      <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">{d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</span>
      <span className="mt-[1.5px] text-[17px] font-extrabold tabular-nums">{d.getDate()}</span>
    </span>
  )
}
