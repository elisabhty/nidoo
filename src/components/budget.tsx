// « Budget » (Elisa, 26 déc. : « mettre des tickets de caisse… que ça soit intelligent ») : le total du mois, ses postes, les
// dernières dépenses. On ajoute un ticket en le photographiant (lu sur l'iPhone), ou on l'écrit. Qui voit quoi : lib/budget.ts.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Camera, Check, ChevronDown, ChevronLeft, ChevronRight, House, Images, Keyboard, Lock, PenLine, Plus } from 'lucide-react'
import type { Acces } from '../lib/accesTaches'
import { dejaNote, duMois, ecrireMontant, estimerListe, euro, lireMontant, peutRetirer, posteDe, posteHabituel, POSTES, surLeTicket, totalDuMois, tuiles, voitBudget, type ArticleTicket, type Depense, type Poste } from '../lib/budget'
import { enBase64, reduire } from '../lib/documentALire'
import { animationsCalmes } from '../lib/fete'
import { choc, select, success, tap } from '../lib/haptic'
import { pont, pontSait, type TicketPhoto } from '../lib/pont'
import { PLI_MS, useRetraits } from '../lib/repentirs'
import { retirerSurPlace } from '../lib/retirer'
import { useHome } from '../lib/store'
import { lireTicket, posteDit, type TicketLu } from '../lib/ticket'
import type { ListItem, Member } from '../lib/types'
import { MOIS_MAX, moisPlus } from '../lib/budgetVivant'
import { useBudget, type BudgetVivant } from '../lib/useBudget'
import { daysAgoKey, errorText, todayKey, uid } from '../lib/util'
import { ChoixDate } from './choixDate'
import { LigneRetiree, Repli } from './gestes'
import { Avatar, Btn, clavierRange, confirmer, Etage, montrerDans, Sheet } from './ui'
import './budget.css'

export const cleDepense = (id: string) => `depense:${id}`
const Image = ({ poste, taille }: { poste: Poste; taille: number }) => (
  <img src={`./art/${posteDe(poste).art}.webp`} alt="" width={taille} height={taille} draggable={false} className="shrink-0 select-none object-contain" style={{ width: taille, height: taille }} />
)
const maj = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const jourDit = (j: string) => j === todayKey() ? 'Aujourd’hui' : j === daysAgoKey(1) ? 'Hier'
  : maj(new Date(`${j}T12:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', ...(j.slice(0, 4) !== todayKey().slice(0, 4) ? { weekday: undefined, year: 'numeric' } : {}) }))
const moisDit = (m: string) => maj(new Date(`${m}-15T12:00`).toLocaleDateString('fr-FR', { month: 'long', ...(m.slice(0, 4) !== todayKey().slice(0, 4) ? { year: 'numeric' } : {}) }))

/** Le total, qui monte jusqu'à sa nouvelle valeur : c'est lui qui dit que le ticket est noté. */
function Montant({ c, className = '' }: { c: number; className?: string }) {
  const [vu, setVu] = useState(c)
  const de = useRef(c)
  useEffect(() => {
    const debut = de.current, t0 = performance.now()
    if (debut === c || animationsCalmes()) return void (de.current = c, setVu(c))
    let r = 0
    const pas = (t: number) => {
      const p = Math.min(1, (t - t0) / 700), v = debut + (c - debut) * (1 - (1 - p) ** 3)
      de.current = p === 1 ? c : v
      setVu(de.current)
      if (p < 1) r = requestAnimationFrame(pas)
    }
    r = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(r)
  }, [c])
  return <span className={className}><span aria-hidden="true">{euro(vu, true)}</span><span className="sr-only">{euro(c)}</span></span>
}

/** Ceux qui voient le budget, moi d'abord. */
const quiVoit = (b: BudgetVivant, membres: readonly Member[], moi: string) =>
  membres.filter((m) => m.user_id && voitBudget(b.etat?.budget, m.id)).sort((x, y) => Number(y.id === moi) - Number(x.id === moi))
const autresComptes = (membres: readonly Member[], moi: string) => membres.filter((m) => m.user_id && m.id !== moi)
const Tetes = ({ l, taille }: { l: readonly Member[]; taille: number }) => (
  <span className="flex shrink-0 items-center">
    {l.slice(0, l.length > 4 ? 3 : 4).map((m, i) => <span key={m.id} className={`rounded-full bg-carte p-[2px] ${i ? '-ml-2.5' : ''}`}><Avatar m={m} size={taille} /></span>)}
    {l.length > 4 && <span className="-ml-2.5 grid shrink-0 place-items-center rounded-full bg-[#f3edff] text-[11px] font-bold text-teinte-fonce shadow-[0_0_0_2px_#fff]" style={{ width: taille, height: taille }}>+{l.length - 3}</span>}
  </span>
)

// ───── Ajouter ─────
type Depart = { n: number; /** « lit » : l'iPhone est en train de lire */ etat: 'lit' | 'lu' | 'main'; lu: TicketLu | null; vue: string | null }
const enTicket = (r: TicketPhoto): Omit<Depart, 'n'> => ({ etat: 'lu', lu: lireTicket(r.mots ?? [], todayKey()), vue: r.vue ?? null })

/** Ajouter une dépense, de la page Budget ou de la fin des courses : le scanner de l'iPhone puis le ticket lu ; sans lui, à la main. */
export function useAjoutDepense(b: BudgetVivant) {
  const { state, toast } = useHome()
  const [depart, setDepart] = useState<Depart | null>(null), [qui, setQui] = useState(false)
  const n = useRef(0), occupe = useRef(false), [note, setNote] = useState<number | null>(null)
  const poser = (d: Omit<Depart, 'n'>) => setDepart({ ...d, n: ++n.current })
  const main = () => (tap(), poser({ etat: 'main', lu: null, vue: null }))
  const scanne = pontSait('ticketScanner')
  const ticket = async () => {
    if (!scanne || !pont) return main()
    if (occupe.current) return
    occupe.current = true
    tap()
    // (sans l'attendre : le scanner s'ouvre tout de suite)
    const pris = pont.addListener('ticketPris', () => poser({ etat: 'lit', lu: null, vue: null }))
    try {
      const r = await pont.ticketScanner()
      if (r.annule) return
      if (r.indisponible) return poser({ etat: 'main', lu: null, vue: null })
      poser(enTicket(r))
    } catch (e) {
      poser({ etat: 'main', lu: null, vue: null })
      toast(errorText(e), 'err')
    } finally {
      occupe.current = false
      void pris.then((p) => p.remove()).catch(() => undefined)
    }
  }
  const fichiers = async (l: File[]) => {
    if (!pont || !l.length) return
    poser({ etat: 'lit', lu: null, vue: null })
    try {
      const pdf = l.find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name))
      const donnees = pdf ? [await enBase64(pdf)] : await Promise.all(l.slice(0, 5).map(async (f) => {
        const i = await createImageBitmap(f)
        try { return reduire(i, 3000, 0.9).replace(/^data:[^,]*,/, '') } finally { i.close() }
      }))
      poser(enTicket(await pont.ticketLire({ fichiers: donnees, pdf: !!pdf })))
    } catch {
      poser({ etat: 'lu', lu: null, vue: null })
    }
  }
  const fermer = () => setDepart(null)
  const feuille = <>
    {depart && <DepenseSheet b={b} depart={depart} onClose={fermer} onReprendre={scanne ? () => void ticket() : undefined} onFichiers={(l) => void fichiers(l)}
      onNote={(total, ouvre) => { fermer(); setNote(total); if (ouvre && autresComptes(state.members, state.me.id).length) window.setTimeout(() => setQui(true), 700) }} />}
    {qui && <QuiVoit b={b} onClose={() => setQui(false)} />}
  </>
  return { ticket: () => void ticket(), main, scanne, note, feuille, voirQui: () => (tap(), setQui(true)) }
}

// ───── La page ─────
export function Budget() {
  const { state, api } = useHome()
  const moi = state.me.id
  const b = useBudget(api, state.family.id, moi), ajout = useAjoutDepense(b)
  const retraits = useRetraits()
  const [mois, setMois] = useState(() => todayKey().slice(0, 7)), [filtre, setFiltre] = useState<Poste | null>(null)
  const [tous, setTous] = useState(false), [toutes, setToutes] = useState(false), [ouverte, setOuverte] = useState<string | null>(null), [repere, setRepere] = useState(false)
  const fiche = b.etat?.depenses.find((d) => d.id === ouverte)
  const aller = (n: number) => { select(); const m = moisPlus(mois, n); setMois(m); setFiltre(null); setToutes(false); b.voirMois(m) }
  if (!b.etat) return (
    <div className="budget-carte mx-4 grid min-h-[196px] place-items-center px-6 text-center">
      {b.erreur ? <div><p className="text-corps font-semibold">Le budget ne s’affiche pas</p><p className="mt-1 text-sous text-brume">Vérifie ta connexion.</p><button type="button" onClick={() => (tap(), void b.relire())} className="presse mt-2 min-h-11 px-4 text-sous font-bold text-teinte-fonce">Réessayer</button></div>
        : <span className="budget-attente" role="status" aria-label="Le budget arrive" />}
    </div>
  )
  const { budget, depenses } = b.etat
  // ce qu'on vient de retirer ne compte déjà plus
  const comptees = depenses.filter((d) => !retraits.has(cleDepense(d.id)))
  const feuilles = <>
    {ajout.feuille}
    {fiche && <DepenseSheet b={b} depense={fiche} onClose={() => setOuverte(null)} onNote={() => setOuverte(null)} />}
    {repere && budget && <Repere b={b} mois={mois} onClose={() => setRepere(false)} />}
  </>
  const Ajouter = ajout.scanne ? <><Camera size={20} strokeWidth={2.4} aria-hidden="true" /> Ajouter un ticket</> : <><PenLine size={19} strokeWidth={2.4} aria-hidden="true" /> Noter une dépense</>
  if (!depenses.length && !(budget && (budget.repere || mois !== todayKey().slice(0, 7)))) return (
    <div className="budget-carte mx-4 flex flex-col items-center px-5 pb-4 pt-4 text-center">
      <img src="./art/mochi-photo.webp" alt="" width={168} height={168} className="flotte-doux" draggable={false} />
      <h2 className="mt-2 font-rond text-titre2">{ajout.scanne ? 'Un ticket, une photo' : 'Ce que la maison dépense'}</h2>
      <p className="mt-1.5 max-w-[30ch] text-balance text-sous text-brume">{ajout.scanne ? 'Mochi lit le magasin, la date et le total. Tu vérifies, c’est noté.' : 'Note une dépense, le total du mois se fait tout seul.'}</p>
      <Btn className="mt-5" onClick={ajout.ticket}>{Ajouter}</Btn>
      {ajout.scanne ? <button type="button" onClick={ajout.main} className="presse mt-1 min-h-11 px-4 text-sous font-semibold text-teinte-fonce">Noter sans ticket</button> : <span className="h-2" />}
      {feuilles}
    </div>
  )
  const boutons = (
    <div className="mt-3.5 flex gap-2">
      <button type="button" onClick={ajout.ticket} className="presse flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full bg-teinte-doux text-appel font-bold text-teinte-fonce">{Ajouter}</button>
      {ajout.scanne && <button type="button" aria-label="Noter sans ticket" onClick={ajout.main} className="presse grid h-[50px] w-[50px] shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><Keyboard size={21} strokeWidth={2.4} /></button>}
    </div>
  )
  const courant = todayKey().slice(0, 7), total = totalDuMois(comptees, mois), { devant, reste } = tuiles(comptees, mois)
  const montrees = tous && reste ? [...devant, ...reste.postes] : devant
  const dansReste = !!filtre && !tous && !!reste?.postes.some((p) => p.k === filtre)
  // (sans le budget, on ne voit que les siennes : pas de mois ni de total, qui feraient croire à celui de la maison)
  const vues = (budget ? duMois(depenses, mois) : depenses).filter((d) => !filtre || d.poste === filtre)
  const lignes = toutes ? vues : vues.slice(0, 12)
  const voient = quiVoit(b, state.members, moi), autres = autresComptes(state.members, moi)
  const apres = mois < courant || depenses.some((d) => d.jour.slice(0, 7) > mois)
  return (
    <div className="flex flex-col gap-3.5 px-4 pb-6">
      {budget ? (
        <section className="budget-carte px-4 pb-4 pt-2.5">
          <div className="flex min-h-11 items-center justify-between">
            <div className="-ml-2 flex items-center">
              <button type="button" aria-label="Le mois d’avant" disabled={mois <= moisPlus(courant, -MOIS_MAX)} onClick={() => aller(-1)} className="presse grid h-11 w-10 place-items-center text-brume disabled:opacity-30"><ChevronLeft size={19} strokeWidth={2.6} /></button>
              <span className="font-rond text-corps font-bold" aria-live="polite">{moisDit(mois)}</span>
              <button type="button" aria-label="Le mois d’après" disabled={!apres} onClick={() => aller(1)} className="presse grid h-11 w-10 place-items-center text-brume disabled:opacity-30"><ChevronRight size={19} strokeWidth={2.6} /></button>
            </div>
            {budget.regle && autres.length > 0 ? (
              <button type="button" aria-label={`Qui voit ce budget : ${voient.map((m) => (m.id === moi ? 'toi' : m.display_name)).join(', ')}`} onClick={ajout.voirQui} className="presse flex min-h-11 items-center">
                <Tetes l={voient} taille={30} />
                {voient.length < 2 && <span className="-ml-2 grid h-[30px] w-[30px] place-items-center rounded-full bg-[#f3edff] text-teinte-fonce shadow-[0_0_0_2px_#fff]"><Plus size={16} strokeWidth={2.8} /></span>}
              </button>
            ) : voient.length > 1 && <Tetes l={voient} taille={30} />}
          </div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5">
            <Montant key={mois} c={total} className="font-rond text-[46px] font-extrabold leading-none tracking-[-0.035em] tabular-nums" />
            {mois === courant && <button type="button" onClick={() => (tap(), setRepere(true))} aria-label={budget.repere ? `Repère du mois : ${euro(budget.repere, true)}. Le changer` : undefined} className="presse min-h-11 text-corps font-semibold text-brume underline decoration-[#c9b8f2] decoration-dotted decoration-2 underline-offset-[5px]">{budget.repere ? `sur ${euro(budget.repere, budget.repere % 100 === 0)}` : 'Se donner un repère'}</button>}
          </div>
          {mois === courant && budget.repere && <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#e7def8]" aria-hidden="true"><span className="block h-full rounded-full bg-[#a98be8] transition-[width] duration-700" style={{ width: `${Math.min(100, (total / budget.repere) * 100)}%` }} /></div>}
          {boutons}
        </section>
      ) : (
        <section className="budget-carte px-4 pb-4 pt-3.5">
          <p className="text-sous text-brume">{b.etat.ouvert ? 'Tu vois les dépenses que tu ajoutes. Elles comptent dans le budget de la maison.' : 'Tu vois les dépenses que tu ajoutes. Elles compteront dans le budget de la maison dès qu’un responsable l’ouvrira.'}</p>
          {boutons}
        </section>
      )}

      {budget && montrees.length > 1 && (
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(4, montrees.length + (reste && !tous ? 1 : 0))}, minmax(0, 1fr))` }}>
          {montrees.map((p) => <Tuile key={p.k} poste={p.k} nom={p.nom} total={p.total} on={filtre === p.k} onClick={() => (select(), setToutes(false), setFiltre(filtre === p.k ? null : p.k))} />)}
          {reste && !tous && <Tuile poste="autres" nom="Autres" total={reste.total} on={dansReste} onClick={() => (select(), setTous(true))} dit={`Voir les ${reste.postes.length} autres postes`} />}
        </div>
      )}

      {/* une seule carte, le jour sous chaque nom : un titre par jour faisait un bloc par ticket */}
      <section>
        <h3 className="mb-2 px-1 font-rond text-titre3">{filtre ? posteDe(filtre).nom : budget ? 'Les dernières dépenses' : 'Tes dépenses'}</h3>
        <div className="budget-carte overflow-hidden">
          {!vues.length && <p className="px-4 py-5 text-center text-sous text-brume">Rien de noté{mois === courant ? ' ce mois-ci' : ` en ${moisDit(mois).toLowerCase()}`}.</p>}
          {lignes.map((d) => {
            const r = retraits.get(cleDepense(d.id))
            if (r) return <Repli key={d.id} retire={r.cle} ferme={r.phase === 'part'} className="budget-ligne"><LigneRetiree nom={d.ou || posteDe(d.poste).nom} retrait={r} className="min-h-[66px] py-2 pl-4 pr-3" /></Repli>
            return (
              <button key={d.id} type="button" data-retire={cleDepense(d.id)} onClick={() => (tap(), setOuverte(d.id))} className="budget-ligne presse-ligne flex min-h-[66px] w-full items-center gap-3 px-3.5 py-2 text-left">
                <span className="relative shrink-0"><Image poste={d.poste} taille={40} />{d.prive && <span className="absolute -bottom-1 -right-1.5 grid h-[19px] w-[19px] place-items-center rounded-full bg-[#eceaf3] text-[#57506b] shadow-[0_0_0_2px_#fff]" role="img" aria-label="Moi uniquement"><Lock size={11} strokeWidth={2.8} /></span>}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-corps font-semibold">{d.ou || posteDe(d.poste).nom}</span><span className="block text-note text-brume">{jourDit(d.jour)}</span></span>
                <span className={`shrink-0 text-corps font-bold tabular-nums ${d.prive ? 'text-brume' : ''}`}>{euro(d.total)}</span>
              </button>
            )
          })}
          {vues.length > lignes.length && <button type="button" onClick={() => (tap(), setToutes(true))} className="budget-ligne presse-ligne min-h-[52px] w-full text-sous font-bold text-teinte-fonce">Tout voir · {vues.length}</button>}
        </div>
      </section>
      {feuilles}
    </div>
  )
}

const Tuile = ({ poste, nom, total, on, onClick, dit }: { poste: Poste; nom: string; total: number; on: boolean; onClick: () => void; dit?: string }) => (
  <button type="button" aria-pressed={dit ? undefined : on} aria-label={dit} onClick={onClick} className={`presse budget-poste flex min-w-0 flex-col items-center rounded-[20px] px-0.5 pb-2.5 pt-2 ${on ? 'budget-poste-on' : ''}`}>
    <Image poste={poste} taille={44} />
    <span className="mt-1 max-w-full truncate text-note font-semibold text-brume max-[350px]:text-[11.5px]">{nom}</span>
    <span className="font-rond text-corps font-bold tabular-nums">{euro(total, true)}</span>
  </button>
)

// ───── Dans les Courses ─────
/** « Environ 48 € », sous « Liste de courses » : d'après les prix des derniers tickets. */
export function EstimeListe({ titres }: { titres: readonly string[] }) {
  const { state, api } = useHome()
  const { etat } = useBudget(api, state.family.id, state.me.id), cle = titres.join('|')
  const c = useMemo(() => (etat ? estimerListe(titres, etat.depenses) : null), [cle, etat]) // eslint-disable-line react-hooks/exhaustive-deps
  return c ? <p className="anim-fondu text-note text-brume">Environ <b className="font-bold text-encre">{euro(c, true)}</b></p> : null
}
/** Tout est dans le panier : le ticket, avant de ranger la liste. */
export function TicketDesCourses() {
  const { state, api } = useHome()
  const ajout = useAjoutDepense(useBudget(api, state.family.id, state.me.id))
  return (
    <div className="pb-2">
      {ajout.note ? <p role="status" className="anim-fondu flex min-h-[52px] items-center justify-center gap-2 text-corps font-bold"><span className="grid h-6 w-6 place-items-center rounded-full bg-vert text-white"><Check size={14} strokeWidth={3.4} aria-hidden="true" /></span> {euro(ajout.note)} dans le budget</p>
        : <Btn kind="teinte" onClick={ajout.ticket}>{ajout.scanne ? <><Camera size={19} strokeWidth={2.4} aria-hidden="true" /> Ajouter le ticket</> : <><PenLine size={18} strokeWidth={2.4} aria-hidden="true" /> Noter le total</>}</Btn>}
      {ajout.feuille}
    </div>
  )
}

// ───── Une dépense : le ticket lu, écrite à la main, ou rouverte ─────
const Champ = ({ nom, ouvert, children, onClick }: { nom: string; ouvert?: boolean; children: ReactNode; onClick: () => void }) => (
  <button type="button" aria-expanded={ouvert} onClick={onClick} className="budget-ligne presse-ligne flex min-h-[54px] w-full items-center gap-3 px-4 text-left">
    <span className="flex-1 text-corps text-brume">{nom}</span><span className="flex min-w-0 items-center gap-2 text-corps font-semibold">{children}</span><ChevronDown size={16} className={`shrink-0 text-brume transition-transform duration-300 ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
  </button>
)
const nomArticle = (n: string) => (n === n.toUpperCase() ? maj(n.toLowerCase()) : n)

/** Le total en grand, tout se corrige en touchant ; « Noter 84,20 € » fait relire le montant. */
function DepenseSheet({ b, depense, depart, onClose, onNote, onReprendre, onFichiers }: {
  b: BudgetVivant; depense?: Depense; depart?: Depart; onClose: () => void; /** `ouvre` : elle vient d'ouvrir le budget */ onNote: (total: number, ouvre: boolean) => void; onReprendre?: () => void; onFichiers?: (l: File[]) => void
}) {
  const { state, run, toast } = useHome()
  const moi = state.me.id, depenses = b.etat?.depenses ?? [], budget = b.etat?.budget ?? null
  const lu = depart?.lu, lit = depart?.etat === 'lit', photo = !!depart && depart.etat !== 'main'
  const partir = () => ({
    ou: depense?.ou ?? lu?.ou ?? '', jour: depense?.jour ?? lu?.jour ?? todayKey(), texte: depense ? ecrireMontant(depense.total) : lu?.total ? ecrireMontant(lu.total) : '',
    poste: (depense?.poste ?? (lu ? posteHabituel(lu.ou, depenses) ?? lu.poste : 'courses')) as Poste, articles: (depense?.articles ?? lu?.articles ?? []) as ArticleTicket[], prive: depense?.prive ?? false,
  })
  const [f, setF] = useState(partir)
  const [id] = useState(() => depense?.id ?? uid())
  const [volet, setVolet] = useState<'poste' | 'articles' | null>(null), [date, setDate] = useState(false), [grand, setGrand] = useState(false)
  const [cocher, setCocher] = useState(true), [doublon, setDoublon] = useState<Depense | null>(null), [occupe, setOccupe] = useState(false)
  /** le poste choisi à la main n'est plus deviné ; le total retouché n'est plus à vérifier */
  const touche = useRef({ poste: !!depense, autre: false }), [corrige, setCorrige] = useState(false)
  const champ = useRef<HTMLInputElement>(null), postes = useRef<HTMLDivElement>(null)
  const total = lireMontant(f.texte)
  // rangé en « Santé » : ce qu'on y a pris ne se garde pas (comme pour une pharmacie reconnue)
  const articles = f.poste === 'sante' ? [] : f.articles
  const changer = (x: Partial<typeof f>) => setF((v) => ({ ...v, ...x }))
  // l'iPhone a fini de lire, ou on a repris la photo
  const vu = useRef(depart?.n)
  useEffect(() => {
    if (!depart || depart.n === vu.current) return
    vu.current = depart.n
    const neuf = partir()
    setF((v) => ({ ...neuf, prive: v.prive }))
    setCorrige(false)
    setVolet(null)
    touche.current = { poste: false, autre: false }
    setDoublon(lu?.total ? dejaNote({ id, total: lu.total, jour: neuf.jour }, depenses) ?? null : null)
    if (depart.etat === 'lu') (lu?.total ? success : choc)()
  }, [depart]) // eslint-disable-line react-hooks/exhaustive-deps
  const surListe: ListItem[] = articles.length && !depense && !f.prive ? state.items.filter((i) => i.kind === 'course' && !i.done && !i.id.startsWith('attente-') && surLeTicket(i.title, articles) >= 0) : []
  const illisible = depart?.etat === 'lu' && !total && !corrige, doute = depart?.etat === 'lu' && !!lu?.total && !lu.sur && !corrige
  const change = !!depense && !!total && (depense.ou !== f.ou.trim() || depense.total !== total || depense.jour !== f.jour || depense.poste !== f.poste || depense.prive !== f.prive)
  const auteur = !depense || depense.par === moi
  const voient = quiVoit(b, state.members, moi)
  const noter = async () => {
    if (!total || occupe) return
    const d = { id, ou: f.ou.trim(), total, jour: f.jour, poste: f.poste, articles, prive: f.prive }
    const deja = depense || touche.current.autre ? null : dejaNote(d, depenses)
    if (deja) return void (await clavierRange(), setDoublon(deja))
    setOccupe(true)
    // (la feuille ne se ferme qu'une fois la dépense enregistrée : dans un magasin sans réseau, le ticket lu n'est pas perdu)
    const ouvre = !b.etat?.ouvert && !d.prive && state.me.role === 'responsable'
    if (!(await b.noter(d))) return void (setOccupe(false), toast('Pas enregistré. Vérifie ta connexion et réessaie.', 'err'))
    success()
    if (cocher && surListe.length) {
      const ids = new Set(surListe.map((i) => i.id))
      void run(async (a) => { for (const i of surListe) await a.toggleItem(i, moi) }, undefined, (s) => ({ ...s, items: s.items.map((x) => (ids.has(x.id) ? { ...x, done: true, done_by: moi } : x)) }))
    }
    onNote(total, ouvre)
  }
  const retirer = () => {
    if (!depense) return
    choc()
    onClose()
    void retirerSurPlace({
      cle: cleDepense(depense.id), nom: depense.ou || posteDe(depense.poste).nom, feuille: true,
      faire: async () => {
        await new Promise((ok) => window.setTimeout(ok, PLI_MS))
        if (!(await b.retirer(depense.id))) toast('Pas retiré. Vérifie ta connexion et réessaie.', 'err')
      },
    })
  }
  const quiter = async () => {
    // un ticket lu ou un montant écrit ne se perd pas d'un glissement
    if (depense ? !change : !total || lit) return onClose()
    if (await confirmer({ title: depense ? 'Quitter sans enregistrer ?' : 'Quitter sans noter ?', message: depense ? 'Tes changements ne seront pas gardés.' : `${euro(total!)} ne sera pas dans le budget.`, confirm: 'Quitter', icone: <PenLine size={24} strokeWidth={2.3} /> })) onClose()
  }
  const titre = photo ? 'Ton ticket' : 'Une dépense'
  if (doublon) return (
    <Sheet title={titre} onClose={onClose} footer={<><Btn onClick={() => (tap(), onClose())}>Ne pas le remettre</Btn><Btn kind="teinte" className="mt-2" onClick={() => (tap(), (touche.current.autre = true), setDoublon(null))}>{photo ? 'C’est un autre ticket' : 'C’est une autre dépense'}</Btn></>}>
      <div className="flex flex-col items-center pb-2 pt-1 text-center">
        {depart?.vue ? <Papier vue={depart.vue} /> : <Image poste={doublon.poste} taille={84} />}
        <h2 className="mt-5 font-rond text-titre2">{doublon.par === moi ? 'Tu l’as déjà noté' : `Déjà noté par ${state.members.find((m) => m.id === doublon.par)?.display_name ?? 'quelqu’un'}`}</h2>
        <p className="mt-1.5 text-sous text-brume">{[doublon.ou, jourDit(doublon.jour).toLowerCase(), euro(doublon.total)].filter(Boolean).join(', ')}</p>
      </div>
    </Sheet>
  )
  if (lit) return (
    <Sheet title={titre} onClose={onClose} tall footer={<Btn disabled neutreDesactive>Noter</Btn>}>
      <div className="flex flex-col items-center pb-6 pt-8 text-center" role="status">
        <div className="budget-lecture" aria-hidden="true"><i /><i /><i /><i /><i /><b /></div>
        <h2 className="mt-6 font-rond text-titre2">Mochi lit ton ticket</h2>
        <p className="mt-1.5 text-sous text-brume">Il reste sur ton iPhone.</p>
      </div>
    </Sheet>
  )
  const montant = (
    <label className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap font-rond text-[38px] font-extrabold leading-tight tracking-[-0.03em] tabular-nums max-[350px]:text-[30px] ${illisible || doute ? 'budget-doute mt-1.5 rounded-[18px] px-3' : ''}`}>
      <span className="budget-montant" data-v={f.texte || '0,00'}><input ref={champ} value={f.texte} onChange={(e) => (setCorrige(true), changer({ texte: e.target.value.replace(/[^\d.,]/g, '').slice(0, 9) }))} onFocus={(e) => e.target.select()} onBlur={() => total && changer({ texte: ecrireMontant(total) })}
        inputMode="decimal" enterKeyHint="done" placeholder="0,00" aria-label="Montant en euros" /></span>
      <span aria-hidden="true">€</span>{!!f.texte && <PenLine size={17} strokeWidth={2.4} className="ml-1 shrink-0 text-teinte-fonce" aria-hidden="true" />}
    </label>
  )
  return (
    <Sheet title={titre} onClose={() => void quiter()} tall cacherBasAuClavier footer={
      depense ? <>
        {change && <Btn onClick={() => void noter()} disabled={occupe}>Enregistrer</Btn>}
        {peutRetirer(depense, !!budget?.regle, moi) && <button type="button" onClick={retirer} className="presse min-h-12 w-full text-corps font-semibold text-rouge">Retirer</button>}
      </> : <Btn onClick={() => void noter()} disabled={occupe} manque={total ? null : 'le total'} onManque={() => champ.current?.focus()}>{total ? `Noter ${euro(total)}` : 'Noter'}</Btn>
    }>
      {photo ? (
        <div className="flex items-center gap-4">
          <button type="button" aria-label="Voir le ticket en grand" disabled={!depart?.vue} onClick={() => (tap(), setGrand(true))} className="presse shrink-0"><Papier vue={depart?.vue ?? null} /></button>
          <div className="min-w-0 flex-1">
            <p className={`text-note font-semibold ${illisible || doute ? 'text-peche-fonce' : 'text-brume'}`}>{illisible ? 'Mochi n’arrive pas à lire le total' : doute ? 'Vérifie le total' : 'Total'}</p>
            {montant}
            {onReprendre && <button type="button" onClick={onReprendre} className="presse mt-1 flex min-h-11 items-center gap-1.5 text-note font-semibold text-teinte-fonce"><Camera size={15} strokeWidth={2.4} aria-hidden="true" /> Reprendre</button>}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center pt-1">
          {montant}
          {depense && depense.par !== moi && <p className="mt-1 text-note text-brume">Ajouté{depense.par ? ` par ${state.members.find((m) => m.id === depense.par)?.display_name ?? 'quelqu’un'}` : ' par quelqu’un qui a quitté la maison'}</p>}
          {onFichiers && !depense && pontSait('ticketLire') && (
            <label className="presse mt-1 flex min-h-11 cursor-pointer items-center gap-1.5 px-3 text-sous font-semibold text-teinte-fonce">
              <Images size={17} strokeWidth={2.3} aria-hidden="true" /> Lire une photo ou un PDF
              <input type="file" accept="image/*,application/pdf" multiple className="sr-only" onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; onFichiers(l) }} />
            </label>
          )}
        </div>
      )}
      <div className="budget-carte mt-4 overflow-hidden">
        <label className="budget-ligne flex min-h-[54px] w-full items-center gap-3 px-4">
          <span className="text-corps text-brume">Où</span>
          <input value={f.ou} maxLength={60} placeholder={photo ? 'Le magasin' : 'Ex. : cantine'} enterKeyHint="done" autoCapitalize="sentences" onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            onChange={(e) => { const ou = e.target.value; changer({ ou, ...(touche.current.poste ? {} : { poste: posteHabituel(ou, depenses) ?? posteDit(ou) ?? f.poste }) }) }}
            className="min-w-0 flex-1 bg-transparent text-right text-corps font-semibold outline-none placeholder:font-normal placeholder:text-pale" />
        </label>
        <Champ nom="Quand" onClick={async () => { tap(); await clavierRange(); setDate(true) }}>{jourDit(f.jour)}</Champ>
        <Champ nom="Pour" ouvert={volet === 'poste'} onClick={() => { select(); setVolet(volet === 'poste' ? null : 'poste'); if (volet !== 'poste') window.setTimeout(() => montrerDans(postes.current), 360) }}><Image poste={f.poste} taille={26} /> {posteDe(f.poste).nom}</Champ>
        <Etage ouvert={volet === 'poste'}>
          <div ref={postes} className="grid grid-cols-4 gap-1.5 px-3 pb-3 pt-1" role="radiogroup" aria-label="Pour quoi">
            {POSTES.map((p) => (
              <button key={p.k} type="button" role="radio" aria-checked={f.poste === p.k} onClick={() => { select(); touche.current.poste = true; changer({ poste: p.k }); window.setTimeout(() => setVolet(null), 160) }} className={`presse flex min-w-0 flex-col items-center rounded-[16px] px-0.5 pb-2 pt-1.5 ${f.poste === p.k ? 'budget-choix-on' : ''}`}>
                <Image poste={p.k} taille={38} /><span className="mt-0.5 max-w-full truncate text-[12px] font-semibold text-brume">{p.nom}</span>
              </button>
            ))}
          </div>
        </Etage>
        {articles.length > 0 && <Champ nom="Articles" ouvert={volet === 'articles'} onClick={() => (select(), setVolet(volet === 'articles' ? null : 'articles'))}>{articles.length}</Champ>}
        <Etage ouvert={volet === 'articles' && articles.length > 0}>
          <ul className="px-4 pb-3">
            {articles.map((a, i) => <li key={i} className="flex justify-between gap-3 py-1 text-sous"><span className="min-w-0 truncate text-brume">{nomArticle(a.n)}</span><span className="shrink-0 tabular-nums">{euro(a.p)}</span></li>)}
          </ul>
        </Etage>
      </div>
      {auteur && (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2 max-[350px]:grid-cols-[1fr_1.2fr]" role="radiogroup" aria-label="Qui voit cette dépense">
            {([false, true] as const).map((v) => (
              <button key={String(v)} type="button" role="radio" aria-checked={f.prive === v} onClick={() => (select(), changer({ prive: v }))} className={`presse flex min-h-[54px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 text-sous font-bold max-[350px]:gap-1.5 max-[350px]:text-note ${f.prive === v ? 'budget-choix-on text-teinte-fonce' : 'budget-choix text-brume'}`}>
                {v ? <><Lock size={17} strokeWidth={2.4} className="shrink-0" aria-hidden="true" /> Moi uniquement</> : <>{voient.length > 1 && <span className="flex shrink-0">{voient.slice(0, 3).map((m, i) => <span key={m.id} className={i ? '-ml-2' : ''}><Avatar m={m} size={24} /></span>)}</span>} Commun</>}
              </button>
            ))}
          </div>
          <Etage ouvert={f.prive}><p className="px-2 pt-2 text-note text-brume">Personne d’autre ne le voit, et il ne compte pas dans le total.</p></Etage>
          <Etage ouvert={!f.prive && !budget && state.me.role !== 'responsable'}><p className="px-2 pt-2 text-note text-brume">Ceux qui suivent le budget de la maison le verront.</p></Etage>
        </>
      )}
      {/* (privé : cocher la liste commune trahirait l'achat, donc le cadeau) */}
      <Etage ouvert={surListe.length > 0} deborde={14}>
        <button type="button" role="checkbox" aria-checked={cocher} onClick={() => (select(), setCocher(!cocher))} className="presse budget-carte mt-3 flex w-full items-center gap-3 px-3.5 py-3 text-left">
          <Image poste="courses" taille={40} />
          <span className="min-w-0 flex-1"><span className="block text-corps font-bold">{surListe.length > 1 ? `${surListe.length} articles étaient sur ta liste` : `« ${surListe[0]?.title} » était sur ta liste`}</span><span className="block text-note text-brume">{surListe.length > 1 ? 'Les cocher en même temps' : 'Le cocher en même temps'}</span></span>
          <Rond on={cocher} />
        </button>
      </Etage>
      {date && <ChoixDate titre="Quand" value={f.jour} min={`${moisPlus(todayKey().slice(0, 7), -MOIS_MAX)}-01`} max={daysAgoKey(-31)} onChoisir={(jour) => changer({ jour })} onClose={() => setDate(false)} />}
      {grand && depart?.vue && <Sheet title="Ton ticket" onClose={() => setGrand(false)} tall><img src={depart.vue} alt="Ton ticket" className="mx-auto w-full max-w-[460px] rounded-[14px]" /></Sheet>}
    </Sheet>
  )
}
const Rond = ({ on }: { on: boolean }) => <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${on ? 'bg-vert text-white' : 'verre-gris text-transparent'}`}><Check size={16} strokeWidth={3.2} aria-hidden="true" /></span>

/** Le ticket photographié, en petit. */
const Papier = ({ vue }: { vue: string | null }) => (vue ? <span className="budget-papier"><img src={vue} alt="" draggable={false} /></span> : <span className="budget-lecture budget-lecture-fin" aria-hidden="true"><i /><i /><i /><i /><i /></span>)

// ───── Le repère ─────
function Repere({ b, mois, onClose }: { b: BudgetVivant; mois: string; onClose: () => void }) {
  const { toast } = useHome()
  const deja = b.etat?.budget?.repere ?? null, [texte, setTexte] = useState(deja ? ecrireMontant(deja) : ''), c = lireMontant(texte)
  const avant = moisPlus(mois, -1), depense = totalDuMois(b.etat?.depenses ?? [], avant)
  const regler = async (x: number | null) => {
    success()
    onClose()
    if (!(await b.reglerRepere(x))) toast('Pas enregistré. Vérifie ta connexion et réessaie.', 'err')
  }
  return (
    <Sheet title="Ton repère du mois" onClose={onClose} footer={<>
      <Btn onClick={() => c && void regler(c)} manque={c ? null : 'le montant'}>Enregistrer</Btn>
      {deja && <button type="button" onClick={() => void regler(null)} className="presse mt-1 min-h-11 w-full text-sous font-semibold text-brume">Ne plus en avoir</button>}
    </>}>
      <div className="flex flex-col items-center pb-2 pt-1 text-center">
        <label className="inline-flex items-center gap-1.5 font-rond text-[42px] font-extrabold tracking-[-0.03em] tabular-nums">
          <span className="budget-montant" data-v={texte || '600'}><input value={texte} onChange={(e) => setTexte(e.target.value.replace(/[^\d.,]/g, '').slice(0, 8))} onFocus={(e) => e.target.select()} inputMode="decimal" enterKeyHint="done" placeholder="600" aria-label="Repère du mois en euros" /></span><span aria-hidden="true">€</span>
        </label>
        <p className="mt-1.5 text-sous text-brume">{depense ? `En ${moisDit(avant).toLowerCase()}, la maison a dépensé ${euro(depense, true)}.` : 'Ce que la maison pense dépenser dans le mois.'}</p>
      </div>
    </Sheet>
  )
}

// ───── Qui le voit ─────
function QuiVoit({ b, onClose }: { b: BudgetVivant; onClose: () => void }) {
  const { state, toast } = useHome()
  const autres = autresComptes(state.members, state.me.id), budget = b.etat?.budget
  const [avec, setAvec] = useState<string[]>(() => autres.filter((m) => voitBudget(budget, m.id)).map((m) => m.id))
  const tous = avec.length === autres.length
  const valider = async () => {
    // (« toute la maison » : ceux d'aujourd'hui ; quelqu'un qui arrive plus tard ne le voit pas d'office)
    const a: Acces = avec.length ? { visibilite: 'selection', visible_par: avec } : { visibilite: 'prive', visible_par: [] }
    success()
    onClose()
    if (!(await b.reglerAcces(a))) toast('Pas enregistré. Vérifie ta connexion et réessaie.', 'err')
  }
  return (
    <Sheet title="Qui voit ce budget ?" onClose={onClose} footer={<Btn onClick={() => void valider()}>{avec.length ? 'C’est bon' : 'Moi uniquement'}</Btn>}>
      <div className="budget-carte overflow-hidden">
        {autres.length > 1 && (
          <button type="button" role="checkbox" aria-checked={tous} onClick={() => (select(), setAvec(tous ? [] : autres.map((m) => m.id)))} className="budget-ligne presse-ligne flex min-h-[62px] w-full items-center gap-3 px-3.5 text-left">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f6f2ff] text-teinte-fonce"><House size={19} strokeWidth={2.3} aria-hidden="true" /></span><span className="flex-1 text-corps font-semibold">Toute la maison</span><Rond on={tous} />
          </button>
        )}
        {autres.map((m) => {
          const on = avec.includes(m.id)
          return (
            <button key={m.id} type="button" role="checkbox" aria-checked={on} onClick={() => (select(), setAvec(on ? avec.filter((x) => x !== m.id) : [...avec, m.id]))} className="budget-ligne presse-ligne flex min-h-[62px] w-full items-center gap-3 px-3.5 text-left">
              <Avatar m={m} size={40} /><span className="min-w-0 flex-1 truncate text-corps font-semibold">{m.display_name}</span><Rond on={on} />
            </button>
          )
        })}
      </div>
      <p className="mt-3 px-1 text-note text-brume">Les autres peuvent ajouter un ticket, sans voir le total.</p>
    </Sheet>
  )
}
