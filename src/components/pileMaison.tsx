// La pile du moment, juste sous la maison (maquette d'Elisa, 15 déc. : « édition immersive ») : l'agenda, les tâches et
// le repas dans une seule carte, un onglet chacun, dans cet ordre (Elisa, 15 déc. au soir). Elle réunit « Ton quotidien » et « Ce soir, on mange quoi ? » : on
// coche une tâche, on règle les convives ou on ouvre un rendez-vous sans quitter la Maison.
import { CalendarDays, Check, ChevronRight, CircleCheck, ListChecks, Plus, Utensils } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import type { Go } from '../App'
import { assignes, tachePourMoi } from '../lib/ajoutTache'
import { accesDe, quiVoitTache } from '../lib/accesTaches'
import { bravo, petille } from '../lib/fete'
import { choc, select, success, tap } from '../lib/haptic'
import { homeStories } from '../lib/homeStories'
import { enGlissant } from '../lib/mouvement'
import { useRetraits } from '../lib/repentirs'
import { cleEvenement } from '../lib/retirer'
import { progressionParEvenement, textePreparatifs } from '../lib/lienTaches'
import { useHome } from '../lib/store'
import type { FamEvent, ListItem, Member } from '../lib/types'
import { tachesAFaire } from '../lib/tachesRepetees'
import { nextOccurrence, timeLabel } from '../lib/util'
import { CeSoir } from './ceSoir'
import { echeanceDite, jourEcheance } from './choixEcheance'
import { SigneTache } from './choixQui'
import { BoutonAnnuler, LigneRetiree, Repli } from './gestes'
import { useChangements, type Changement } from '../lib/useDeux'
import { jourDe as isoLocal, quand as quandJour } from '../lib/garde'
import { autresDits, compteEvenement, compteTache, jourVu, joursEntre, moment, placeDe } from '../lib/compteARebours'
import { BulleTemps, useMaintenant } from './bulleTemps'
import { BoutonsEvenement, RondsEvenement, albumDe, gestesDe } from './gestesEvenement'
import { EventIcon } from './sheets'
import { Art, Avatar, Nombre } from './ui'

type Onglet = 'agenda' | 'taches' | 'menu'
// l'onglet qu'on regardait, gardé tant que l'appli reste ouverte
let dernier: Onglet = 'agenda'

/** « Demain, », « Samedi 13, » */
const quandDit = (j: string) => { const q = quandJour(j, isoLocal(new Date())); return `${q[0].toUpperCase()}${q.slice(1)}, ` }
const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function PileMaison({ go, prochains, onEvenement, onChangement, onAjouter, onAgenda, onTaches }: {
  go: (t: Go) => void; /** les rendez-vous à venir, du plus proche au plus lointain */ prochains: { e: FamEvent; at: Date }[]
  onEvenement: (e: FamEvent, at: Date) => void; /** un enfant qui change de maison : sa page */ onChangement: (enfant: string) => void; /** la fiche « Nouvel événement », sans quitter la Maison */ onAjouter: () => void; onAgenda: () => void; /** l'onglet « À faire » : une tâche précise, ou le champ pour en écrire une */ onTaches: (id?: string, saisir?: boolean) => void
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
  const premiers = tous.slice(0, 3)
  const restent = premiers.flatMap((y) => (y.x ? [y.x] : [])), changements = premiers.flatMap((y) => (y.c ? [y.c] : []))
  const montres = visibles.filter((x) => sEnVa(x) || restent.includes(x))
  // ceux que la carte ne montre pas : l'onglet dit 5, on en voit 3, le bas de la carte dit « + 2 autres, dont 1 aujourd'hui »
  const quandVu = (y: (typeof tous)[number]) => (y.x ? { jour: jourVu(y.x.e, y.x.at, maintenant), passe: moment(y.x.e, y.x.at, maintenant) === 'passe' } : { jour: y.c!.at, passe: false })
  const autres = autresDits(premiers.map(quandVu), tous.slice(3).map(quandVu), maintenant)
  const vue = onglet === 'agenda' ? `agenda ${montres.length || changements.length ? [...restent.map((x) => x.e.id), ...changements.map((c) => c.cle)].join() : 'vide'}` : onglet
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
    const grandit = [...(contenu.current?.querySelectorAll<HTMLElement>('[data-grandit]') ?? [])].reduce((n, x) => n + Number(x.dataset.grandit), 0)
    // (l'espace sous une carte change quand sa voisine du même jour s'en va)
    const ecart = [...(contenu.current?.querySelectorAll<HTMLElement>('.rdv-place') ?? [])].reduce((n, x) => (x.closest('.repli-ferme, .ligne-grandit') ? n : n + (x.dataset.serre ? 5 : 13) - parseFloat(getComputedStyle(x).paddingBottom)), 0)
    const apres = h - plis + ouvre + grandit + ecart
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
    { k: 'agenda', nom: 'Agenda', icone: <CalendarDays size={15} strokeWidth={2.4} />, n: visibles.filter((x) => !retraits.has(cleEvenement(x.e.id))).length + bouge.length },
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
      <div className="pile-carte mt-2.5 rounded-[26px] p-2.5" data-plateau={(onglet === 'agenda' && montres.length + changements.length > 0) || undefined}>
        <div ref={cadre}>
          {/* (flow-root : les marges négatives de ses bords comptent dans sa hauteur, sinon la carte bougeait de 8 px) */}
          <div ref={contenu} className="flow-root">
            {/* le repas reste monté : ses menus ne se rechargent pas à chaque passage */}
            <div role="tabpanel" id="pile-vue-menu" aria-labelledby="pile-menu" hidden={onglet !== 'menu'} className={onglet === 'menu' ? 'pile-vue p-1' : undefined}><CeSoir go={go} onQuand={setQuand} /></div>
            {onglet === 'taches' && <div role="tabpanel" id="pile-vue-taches" aria-labelledby="pile-taches" className="pile-vue p-1"><VueTaches taches={taches} maintenant={maintenant} onTaches={onTaches} /></div>}
            {onglet === 'agenda' && <div role="tabpanel" id="pile-vue-agenda" aria-labelledby="pile-agenda" className="pile-vue"><VueAgenda prochains={montres} maintenant={maintenant} changements={changements} autres={autres} onChangement={onChangement} onEvenement={onEvenement} onAjouter={onAjouter} onAgenda={onAgenda} /></div>}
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
  const poids = (t: ListItem) => `${t.echeance ?? '9999'}|${tachePourMoi(t, me.id) ? 0 : 1}|${t.created_at}`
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
        <span className="coche-faite grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-vert-doux text-vert-fonce" aria-hidden="true"><CircleCheck size={24} strokeWidth={2.2} /></span>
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
          const pour = t.echeance ? echeanceDite(t.echeance) : null
          return (
            <li key={t.id} data-glisse={t.id} className={`pile-tache ${rang ? 'pile-tache-trait' : ''} ${reagit?.id === t.id && reagit.quoi === 'rate' ? 'secoue' : ''}`}>
              <div className="pile-tache-ligne">
                <button type="button" role="checkbox" aria-checked={fait} aria-label={`${t.title} : ${fait ? 'fait, toucher pour annuler' : 'cocher'}`} onClick={(e) => void cocher(t, rang, e.currentTarget)} className="presse -ml-1.5 grid h-11 w-11 shrink-0 place-items-center">
                  <span className={`grid h-[26px] w-[26px] place-items-center rounded-full transition-colors duration-200 ${fait ? 'coche-saut bg-vert text-white' : `shadow-[inset_0_0_0_2px_#CFC9DC] ${reagit?.id === t.id ? 'coche-retire' : ''}`}`}>{fait && <Check size={15} strokeWidth={3.4} />}</span>
                </button>
                <button type="button" onClick={() => (tap(), onTaches(t.id))} aria-label={`Ouvrir : ${t.title}`} className="presse flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left">
                  <span className="min-w-0 flex-1">
                    <span className={`line-clamp-2 text-sous font-bold leading-snug transition-colors duration-300 ${fait ? 'text-brume' : ''}`}><span className={`trait-barre ${fait ? 'trait-barre-mis' : ''}`}>{t.title}</span></span>
                    {pour && !fait && <span className={`mt-0.5 block text-note leading-snug ${pour.presse ? 'echeance-presse' : 'text-brume'}`} data-retard={pour.retard}>{pour.texte}</span>}
                  </span>
                  {/* le temps qui reste, dans la même bulle que les rendez-vous (Elisa, 25 déc.) */}
                  {t.echeance && !fait && <BulleTemps c={compteTache(jourEcheance(t.echeance), maintenant)} taille={44} rang={rang} />}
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

/** Le premier rendez-vous s'en va : le suivant devient le grand. Sa carte s'ouvre au rythme de celle qui part (.depart-doux),
 *  sa bulle grandit avec, son image et ses boutons arrivent à la fin. Avant, elle prenait 75 px en une image. */
function useGrandit(liste: RefObject<HTMLUListElement>) {
  const avant = useRef<{ grand: string | null; h: Map<string, number> } | null>(null)
  useLayoutEffect(() => {
    const cartes = [...(liste.current?.querySelectorAll<HTMLElement>('[data-rdv]') ?? [])].filter((x) => !x.closest('.fantome'))
    const carte = cartes.find((x) => x.classList.contains('rdv-grand'))
    const a = avant.current, id = carte?.dataset.rdv ?? null
    // (pendant qu'elle grandit, sa hauteur est celle de l'instant : on garde celle où elle va)
    if (!carte?.dataset.grandit) avant.current = { grand: id, h: new Map(cartes.map((x) => [x.dataset.rdv!, x.offsetHeight])) }
    const h0 = id ? a?.h.get(id) : undefined
    if (!carte || !a || a.grand === id || !h0 || calme() || !carte.animate) return
    const h1 = carte.offsetHeight
    if (h1 - h0 < 8) return
    carte.dataset.grandit = String(h1 - h0)
    carte.style.overflow = 'clip'
    const chemin: KeyframeAnimationOptions = { duration: 440, delay: 100, easing: 'cubic-bezier(0.45, 0, 0.1, 1)', fill: 'backwards' }
    carte.querySelector('.bulle-temps')?.animate([{ scale: 0.79, transformOrigin: '0 50%' }, { scale: 1, transformOrigin: '0 50%' }], chemin)
    // (son image et ses boutons, qu'elle n'avait pas en petit)
    const tard: KeyframeAnimationOptions = { duration: 260, delay: 300, easing: 'ease-out', fill: 'backwards' }
    carte.querySelector('.rdv-image')?.animate([{ opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1 }], tard)
    ;[...carte.children].slice(1).forEach((x) => x.animate([{ opacity: 0 }, { opacity: 1 }], tard))
    const x = carte.animate([{ height: `${h0}px` }, { height: `${h1}px` }], chemin)
    const fin = () => { delete carte.dataset.grandit; carte.style.overflow = '' }
    x.onfinish = fin
    x.oncancel = fin
  })
}

/** Les trois prochains rendez-vous (quinze jours), avec les mêmes informations que le widget « Prochaines dates » (Elisa,
 *  25 déc.) : le temps qui reste dans sa bulle, la visio, l'itinéraire et l'album d'un toucher ; la ligne ouvre la fiche. */
function VueAgenda({ prochains, maintenant, changements, autres, onChangement, onEvenement, onAjouter, onAgenda }: { prochains: { e: FamEvent; at: Date }[]; maintenant: Date; changements: Changement[]; /** ceux qui ne tiennent pas sur la carte (« + 2 autres à venir ») */ autres: string; onChangement: (enfant: string) => void; onEvenement: (e: FamEvent, at: Date) => void; onAjouter: () => void; onAgenda: () => void }) {
  const { state } = useHome()
  const prep = progressionParEvenement(state.items)
  // un rendez-vous qui vient d'arriver (ajouté ici, ou par un proche) s'illumine ; trop loin pour être sur la carte, la
  // carte dit sa date un instant : on sait qu'il est noté
  const connus = useRef(new Set(state.events.map((e) => e.id)))
  const [neufs, setNeufs] = useState<string[]>([])
  useLayoutEffect(() => {
    const n = state.events.filter((e) => !connus.current.has(e.id)).map((e) => e.id)
    connus.current = new Set(state.events.map((e) => e.id))
    // (beaucoup d'un coup : un agenda importé, une autre maison)
    if (n.length && n.length <= 3) setNeufs(n)
  }, [state.events])
  useEffect(() => {
    if (!neufs.length) return
    const t = window.setTimeout(() => setNeufs([]), 4200)
    return () => window.clearTimeout(t)
  }, [neufs])
  const loin = state.events.find((e) => neufs.includes(e.id) && e.created_by === state.me.id && !prochains.some((x) => x.e.id === e.id))
  const dateLoin = loin && nextOccurrence(loin).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
  const retraits = useRetraits()
  const hauteurs = useRef(new Map<string, number>())
  const bulles = useRef(new Map<string, number>())
  // celui qui prend la place d'un rendez-vous supprimé ouvre la sienne en même temps que l'autre se replie
  const unPart = prochains.some((x) => retraits.get(cleEvenement(x.e.id))?.phase === 'part')
  const liste = useRef<HTMLUListElement>(null)
  useGrandit(liste)
  // les cartes se posent une à une quand on ouvre l'agenda, et seulement là (celle qui en remplace une autre s'ouvre à sa
  // place : décalée de 12 px, elle faussait la hauteur calculée, et la carte sautait à la fin)
  const [pose, setPose] = useState(true)
  useEffect(() => {
    const t = window.setTimeout(() => setPose(false), 900)
    return () => window.clearTimeout(t)
  }, [])
  const dejaLa = useRef(new Set(prochains.map((x) => x.e.id)))
  useEffect(() => {
    if (!unPart) dejaLa.current = new Set(prochains.map((x) => x.e.id))
  })
  if (!prochains.length && !changements.length)
    return (
      <div className="flex items-center gap-3 px-1 py-2">
        {loin
          ? <span key="note" className="coche-saut grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-vert-doux text-vert-fonce" aria-hidden="true"><Check size={24} strokeWidth={3} /></span>
          : <span key="vide" className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-peche-doux text-peche-fonce" aria-hidden="true"><CalendarDays size={23} strokeWidth={2.2} /></span>}
        <span key={loin?.id ?? 'rien'} role="status" className="anim-fondu min-w-0 flex-1">
          <span className="line-clamp-1 text-sous font-extrabold">{loin ? loin.title : 'Rien de prévu'}</span>
          <span className="block text-note text-brume">{loin ? `Noté pour le ${dateLoin}` : 'Dans les 15 jours'}</span>
        </span>
        {/* juste le « + », sans texte (Elisa, 16 déc.) : il ouvre tout de suite « Nouvel événement » */}
        <button type="button" aria-label="Ajouter un événement" onClick={() => (tap(), onAjouter())} className="presse plus-tourne grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><Plus size={21} strokeWidth={2.6} aria-hidden="true" /></button>
      </div>
    )
  const place = (y: { e: FamEvent | null; at: Date }) => (y.e ? placeDe(y.e, y.at, maintenant) : y.at.getTime())
  const lignes = [...prochains.map((x) => ({ ...x, c: null })), ...changements.map((c) => ({ e: null, at: c.at, c }))]
    .map((y) => ({ ...y, passe: !!y.e && moment(y.e, y.at, maintenant) === 'passe' }))
    .sort((a, b) => place(a) - place(b))
  const part = (y: (typeof lignes)[number]) => !!y.e && retraits.get(cleEvenement(y.e.id))?.phase === 'part'
  // le premier rendez-vous en grand, comme le widget « Prochaines dates » (Elisa, 25 déc.) ; celui qu'on supprime lui laisse
  // la place en se repliant
  const tete = lignes.find((y) => !part(y))
  const enGrand = tete?.e && !tete.passe ? tete.e.id : null
  // deux le même jour : leurs cartes se touchent presque, comme les morceaux d'une même journée (Elisa, 25 déc. : « et si deux
  // événements le même jour ? ») ; un autre jour, un vrai espace
  const jourDeLigne = (y: (typeof lignes)[number]) => (y.e ? jourVu(y.e, y.at, maintenant) : y.at)
  const serre = (rang: number) => {
    const suivant = lignes.slice(rang + 1).find((y) => !part(y))
    return (!!suivant && joursEntre(jourDeLigne(lignes[rang]), jourDeLigne(suivant)) === 0) || undefined
  }
  const suite = (rang: number) => {
    const avant = lignes.slice(0, rang).reverse().find((y) => !part(y))
    return (!!avant && joursEntre(jourDeLigne(avant), jourDeLigne(lignes[rang])) === 0) || undefined
  }
  return (
    <>
      <ul ref={liste} data-pose={pose || undefined}>
        {lignes.map((y, rang) => {
          const { e, at, c } = y
          if (c || !e) return c && (
            <li key={c.cle}>
              <div className="rdv-place" data-serre={serre(rang)} data-suite={suite(rang)} style={{ '--i': rang } as CSSProperties}>
              <button type="button" onClick={() => (tap(), onChangement(c.enfant))} className="rdv-carte rdv-ligne presse w-full text-left">
                <BulleTemps c={compteEvenement({ all_day: false, starts_at: at.toISOString() }, at, maintenant)} rang={rang} />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sous font-extrabold leading-snug">{c.titre}</span>
                  <span className="mt-0.5 line-clamp-2 text-note leading-snug text-brume">{quandDit(c.jour)}{c.detail}</span>
                </span>
                <Art name="maison-maison" size={34} className="shrink-0" />
              </button>
              </div>
            </li>
          )
          const s = homeStories({ members: state.members, moments: [], endroits: state.endroits }, state.me.id, { e, at })[0]
          const p = prep.get(e.id)
          const retrait = retraits.get(cleEvenement(e.id))
          const grand = e.id === enGrand
          const compte = compteEvenement(e, at, maintenant)
          const jourJ = !y.passe && joursEntre(maintenant, at) <= 0
          const gestes = gestesDe(e, state.endroits), album = albumDe(e, state.folders, state.folderItems)
          const heure = e.all_day ? '' : timeLabel(at)
          // la date en clair (« Mer. 30 déc. ») dès qu'elle est à plus d'un jour ; où, ou avec qui, seulement si on le sait
          const quand = (joursEntre(maintenant, at) > 1 ? [at.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/^./, (x) => x.toUpperCase()), heure].filter(Boolean).join(' · ') : s?.label ?? '').replace(/ · /g, ' ·\u00a0')
          const plus = p ? textePreparatifs(p) : s?.precis ? s.detail : ''
          return (
            <li key={e.id} className={unPart && !dejaLa.current.has(e.id) ? 'ligne-grandit' : ''}>
              <Repli retire={cleEvenement(e.id)} ferme={retrait?.phase === 'part'}>
              <div className="rdv-place" data-serre={serre(rang)} data-suite={suite(rang)} style={{ '--i': rang } as CSSProperties}>
              {retrait ? (
                <div className="rdv-carte rdv-retire" data-grand={bulles.current.get(e.id) === 58 || undefined} style={{ minHeight: hauteurs.current.get(e.id) }}>
                  <LigneRetiree nom={e.title} retrait={retrait} icone={<span data-reste="date" className="shrink-0 opacity-60"><BulleTemps c={compte} taille={bulles.current.get(e.id) ?? 46} rang={rang} /></span>} className="w-full" />
                </div>
              ) : (
              // (retirée, elle garde sa hauteur et la taille de sa bulle : rien ne saute)
              <div ref={(el) => { if (el) hauteurs.current.set(e.id, el.offsetHeight), bulles.current.set(e.id, grand ? 58 : 46) }} data-rdv={e.id} data-kind={e.kind} className={`rdv-carte ${grand ? 'rdv-grand' : 'rdv-ligne'} ${neufs.includes(e.id) ? 'agenda-arrive' : ''}`}>
                <button type="button" onClick={() => (tap(), onEvenement(e, at))} className={`presse flex min-w-0 flex-1 items-center text-left ${grand ? 'w-full gap-2.5 p-3' : 'gap-2.5'}`}>
                  {/* le temps à gauche, ce qu'on peut faire à droite (Elisa, 25 déc. : « 1 jour » à côté de « 1 photo », « on confond ») */}
                  <span data-reste="date" className="shrink-0"><BulleTemps c={compte} taille={grand ? 58 : 46} rang={rang} /></span>
                  <span className="min-w-0 flex-1">
                    <span data-nom="" className={`line-clamp-2 font-extrabold leading-snug ${grand ? 'rdv-titre' : 'text-sous'}`}>{e.title}</span>
                    <span className={`mt-0.5 block text-note leading-snug ${grand ? 'font-semibold text-encre/70' : 'text-brume'}`}>{quand}</span>
                    {plus && (grand || p) && <span className={`block truncate text-note leading-snug ${grand ? 'text-encre/65' : 'text-brume'}`}>{plus}</span>}
                  </span>
                  {grand && <span className={`rdv-image shrink-0 ${jourJ ? 'rdv-flotte' : ''}`} aria-hidden="true"><EventIcon event={e} size={52} /></span>}
                </button>
                {grand ? <BoutonsEvenement gestes={gestes} album={album} jourJ={jourJ} presse={compte.etat === 'presse'} /> : <RondsEvenement gestes={y.passe ? [] : gestes} album={album} jourJ={jourJ} rang={rang} />}
              </div>
              )}
              </div>
              </Repli>
            </li>
          )
        })}
      </ul>
      <div className="pile-pied pile-pied-seul">
        {loin && <span role="status" className="anim-pop flex min-w-0 items-center gap-1 rounded-full bg-vert-doux px-2.5 py-1 text-mini font-bold text-vert-fonce"><Check size={13} strokeWidth={3} className="coche-saut shrink-0" aria-hidden="true" /> <span className="truncate">Noté pour le {dateLoin}</span></span>}
        {!loin && autres && <span key={autres} className="anim-fondu min-w-0 flex-1 py-1.5 pl-2.5 text-note font-semibold leading-snug text-brume">{autres}</span>}
        <button type="button" onClick={() => (tap(), onAgenda())} aria-label="Voir tout l’agenda" className="pile-lien presse ml-auto">Voir tout <ChevronRight size={14} strokeWidth={2.8} className="mt-px shrink-0" aria-hidden="true" /></button>
      </div>
    </>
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
