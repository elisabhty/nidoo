// « Budget » (Elisa, 26 déc. : « mettre des tickets de caisse… que ça soit intelligent ») : le total du mois, ses postes, les
// dernières dépenses. On ajoute un ticket en le photographiant (lu sur l'iPhone), ou on l'écrit. Qui voit quoi : lib/budget.ts.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Camera, Check, ChevronDown, ChevronLeft, ChevronRight, FileDown, House, Images, Lock, PenLine, Plus, Search, Undo2, X } from 'lucide-react'
import type { Acces } from '../lib/accesTaches'
import { chercher, dejaNote, duMois, ecrireMontant, estimerListe, euro, euroSigne, lireMontant, lusSurLeTicket, PART, partDe, parts, peutRetirer, posteDe, posteHabituel, POSTES, rangerArticles, surLeTicket, totalDuMois, tuiles, voitBudget, type ArticleTicket, type Depense, type Poste, type SaisieDepense } from '../lib/budget'
import { enBase64, reduire } from '../lib/documentALire'
import { animationsCalmes } from '../lib/fete'
import { listeDeNoms } from '../lib/cours'
import { choc, select, success, tap } from '../lib/haptic'
import { pont, pontSait, type TicketPhoto } from '../lib/pont'
import { finDuPli, useRetraits } from '../lib/repentirs'
import { retirerSurPlace } from '../lib/retirer'
import { useHome } from '../lib/store'
import { lireTicket, posteDit, type TicketLu } from '../lib/ticket'
import type { ListItem, Member } from '../lib/types'
import { MOIS_MAX, moisPlus } from '../lib/budgetVivant'
import { useBudget, type BudgetVivant } from '../lib/useBudget'
import { daysAgoKey, errorText, todayKey, uid } from '../lib/util'
import { ChoixDate } from './choixDate'
import { ExporterBudget } from './exporterBudget'
import { LigneRetiree, Repli } from './gestes'
import { Avatar, Btn, choisir, clavierRange, Etage, montrerDans, SearchField, Segments, Sheet, Switch, useFocusPose } from './ui'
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
  membres.filter((m) => b.etat?.voient.includes(m.id)).sort((x, y) => Number(y.id === moi) - Number(x.id === moi))
const nomDe = (id: string | null, membres: readonly Member[]) => membres.find((m) => m.id === id)?.display_name ?? 'quelqu’un'
/** Quitter sans perdre ce qu'on vient d'écrire : rester est le grand bouton (Josette, 71 ans, allait toucher « Quitter »). */
const quitterQuandMeme = async (title: string, message: string, quitter: string) =>
  (await choisir({ title, message, actions: [{ label: 'Continuer' }, { label: quitter }], confirmation: { icone: <PenLine size={24} strokeWidth={2.3} />, second: true } })) === 1
const autresComptes = (membres: readonly Member[], moi: string) => membres.filter((m) => m.user_id && m.id !== moi)
const Tetes = ({ l, taille }: { l: readonly Member[]; taille: number }) => (
  <span className="flex shrink-0 items-center">
    {l.slice(0, l.length > 4 ? 3 : 4).map((m, i) => <span key={m.id} className={`rounded-full bg-carte p-[2px] ${i ? '-ml-2.5' : ''}`}><Avatar m={m} size={taille} /></span>)}
    {l.length > 4 && <span className="-ml-2.5 grid shrink-0 place-items-center rounded-full bg-[#f3edff] text-[10.5px] font-bold text-teinte-fonce shadow-[0_0_0_2px_#fff]" style={{ width: taille, height: taille }}>+{l.length - 3}</span>}
  </span>
)

// ───── Ajouter ─────
type Depart = { n: number; /** « lit » : l'iPhone est en train de lire */ etat: 'lit' | 'lu' | 'main'; lu: TicketLu | null; vue: string | null; /** « Noter un remboursement », depuis cette dépense */ rembourse?: Depense }
const enTicket = (r: TicketPhoto): Omit<Depart, 'n'> => ({ etat: 'lu', lu: lireTicket(r.mots ?? [], todayKey()), vue: r.vue ?? null })

/** Ajouter une dépense, de la page Budget ou de la fin des courses : le scanner de l'iPhone puis le ticket lu ; sans lui, à la main. */
export function useAjoutDepense(b: BudgetVivant, onNote?: (d: SaisieDepense) => void) {
  const { state, toast } = useHome()
  const [depart, setDepart] = useState<Depart | null>(null), [qui, setQui] = useState(false)
  const n = useRef(0), occupe = useRef(false), [note, setNote] = useState<Depense | SaisieDepense | null>(null)
  const poser = (d: Omit<Depart, 'n'>) => setDepart({ ...d, n: ++n.current })
  const main = () => (tap(), poser({ etat: 'main', lu: null, vue: null }))
  const rembourser = (d: Depense) => (tap(), poser({ etat: 'main', lu: null, vue: null, rembourse: d }))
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
      onNote={(d, ouvre) => { fermer(); setNote(d); onNote?.(d); if (ouvre && autresComptes(state.members, state.me.id).length) window.setTimeout(() => setQui(true), 700) }} />}
    {qui && <QuiVoit b={b} onClose={() => setQui(false)} />}
  </>
  return { ticket: () => void ticket(), main, rembourser, scanne, note, feuille, voirQui: () => (tap(), setQui(true)) }
}

// ───── La page ─────
export function Budget() {
  const { state, api } = useHome()
  const moi = state.me.id
  const b = useBudget(api, state.family.id, moi)
  // notée pour un autre mois (le loyer du 5 janvier) : la page y va, sinon elle semble perdue
  const ajout = useAjoutDepense(b, (d) => { const m = d.jour.slice(0, 7); if (budget && m !== mois) (setMois(m), b.voirMois(m)); if (filtre && !partDe(d, filtre)) setFiltre(null) })
  const retraits = useRetraits(), responsable = state.me.role === 'responsable'
  const [mois, setMois] = useState(() => todayKey().slice(0, 7)), [filtre, setFiltre] = useState<Poste | null>(null)
  const [tous, setTous] = useState(false), [toutes, setToutes] = useState(false), [ouverte, setOuverte] = useState<string | null>(null), [repere, setRepere] = useState(false)
  // chercher regarde dans tous les mois ; exporter, dans l'année
  const [cherche, setCherche] = useState<string | null>(null), [exporte, setExporte] = useState(false)
  const fiche = b.etat?.depenses.find((d) => d.id === ouverte)
  const budget = b.etat?.budget ?? null
  const aller = (n: number) => { select(); const m = moisPlus(mois, n); setMois(m); setToutes(false); b.voirMois(m) }
  if (!b.etat) return (
    <div className="budget-carte mx-4 grid min-h-[196px] place-items-center px-6 text-center">
      {b.erreur ? <div><p className="text-corps font-semibold">Le budget ne s’affiche pas</p><p className="mt-1 text-sous text-brume">Vérifie ta connexion.</p><button type="button" onClick={() => (tap(), void b.relire())} className="presse mt-2 min-h-11 px-4 text-sous font-bold text-teinte-fonce">Réessayer</button></div>
        : <span className="budget-attente" role="status" aria-label="Le budget arrive" />}
    </div>
  )
  const depenses = b.etat.depenses
  // ce qu'on vient de retirer ne compte déjà plus
  const comptees = depenses.filter((d) => !retraits.has(cleDepense(d.id)))
  const feuilles = <>
    {ajout.feuille}
    {fiche && <DepenseSheet b={b} depense={fiche} onRembourser={() => { setOuverte(null); window.setTimeout(() => ajout.rembourser(fiche), 260) }} onClose={() => setOuverte(null)} onNote={(d) => { setOuverte(null); const m = d.jour.slice(0, 7); if (budget && m !== mois) (setMois(m), b.voirMois(m)) }} />}
    {exporte && <ExporterBudget b={b} mois={budget ? mois : undefined} onClose={() => setExporte(false)} />}
    {repere && budget && <Repere b={b} mois={mois} onClose={() => setRepere(false)} />}
  </>
  const Ajouter = ajout.scanne ? <><Camera size={20} strokeWidth={2.4} aria-hidden="true" /> Ajouter un ticket</> : <><PenLine size={19} strokeWidth={2.4} aria-hidden="true" /> Noter une dépense</>
  if (!depenses.length && !(budget && (budget.repere || mois !== todayKey().slice(0, 7)))) return (
    <div className="budget-carte mx-4 flex flex-col items-center px-5 pb-4 pt-4 text-center">
      <img src="./art/mochi-photo.webp" alt="" width={168} height={168} className="flotte-doux" draggable={false} />
      <h2 className="mt-2 font-rond text-titre2">{ajout.scanne ? 'Un ticket, une photo' : 'Ce que la maison dépense'}</h2>
      <p className="mt-1.5 max-w-[30ch] text-balance text-sous text-brume">{ajout.scanne ? 'Mochi lit le magasin, la date et le total. Tu vérifies, c’est noté.' : responsable || budget ? 'Note une dépense, le total du mois se fait tout seul.' : 'Note une dépense, elle ira dans le budget de la maison.'}</p>
      <Btn className="mt-5" onClick={ajout.ticket}>{Ajouter}</Btn>
      {ajout.scanne ? <button type="button" onClick={ajout.main} className="presse mt-1 min-h-11 px-4 text-sous font-semibold text-teinte-fonce">Noter sans ticket</button> : <span className="h-2" />}
      {feuilles}
    </div>
  )
  const boutons = (
    <div className="mt-3.5 flex gap-2">
      <button type="button" onClick={ajout.ticket} className="presse flex min-h-[50px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-teinte-doux px-2 text-appel font-bold text-teinte-fonce">{ajout.scanne ? <><Camera size={20} strokeWidth={2.4} aria-hidden="true" /> <span className="max-[389px]:hidden">Ajouter un ticket</span><span className="hidden max-[389px]:inline">Un ticket</span></> : Ajouter}</button>
      {ajout.scanne && <button type="button" onClick={ajout.main} className="presse flex min-h-[50px] shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-teinte-doux px-4 text-appel font-bold text-teinte-fonce max-[350px]:px-3">Sans ticket</button>}
    </div>
  )
  const courant = todayKey().slice(0, 7), total = totalDuMois(comptees, mois), { devant, reste } = tuiles(comptees, mois)
  const montrees = tous && reste ? [...devant, ...reste.postes] : devant
  const dansReste = !!filtre && !tous && !!reste?.postes.some((p) => p.k === filtre)
  // (sans le budget, on ne voit que les siennes : pas de mois ni de total, qui feraient croire à celui de la maison)
  const vues = (budget ? duMois(depenses, mois) : depenses).filter((d) => !filtre || partDe(d, filtre) !== 0)
  // déjà comptées, mais pas encore passées (le loyer du 26, remis dès le 1er) : à part, sous les autres
  const prevues = mois === courant ? vues.filter((d) => d.jour > todayKey()).reverse() : [], passees = vues.filter((d) => !prevues.includes(d))
  const lignes = toutes ? passees : passees.slice(0, 12)
  const duPoste = filtre ? duMois(comptees, moisPlus(mois, -1)).reduce((s, d) => s + (d.prive ? 0 : partDe(d, filtre)), 0) : 0, lesMiennes = duMois(comptees, courant).reduce((s, d) => s + d.total, 0)
  /** `article` : c'est lui qui a répondu à la recherche ; on lit son prix, pas celui du ticket */
  const ligne = (d: Depense, article?: ArticleTicket) => {
    const montre = article ? article.p : filtre && cherche === null ? partDe(d, filtre) : d.total
    const r = retraits.get(cleDepense(d.id))
    if (r) return <Repli key={d.id} retire={r.cle} ferme={r.phase === 'part'} className="budget-ligne"><LigneRetiree nom={d.ou || posteDe(d.poste).nom} retrait={r} className="min-h-[66px] py-2 pl-4 pr-3" /></Repli>
    return (
      <button key={d.id} type="button" data-retire={cleDepense(d.id)} onClick={() => (tap(), setOuverte(d.id))} className="budget-ligne presse-ligne flex min-h-[66px] w-full items-center gap-3 px-3.5 py-2 text-left">
        <span className="relative shrink-0"><Image poste={d.poste} taille={40} />{d.prive && <span className="absolute -bottom-1 -right-1.5 grid h-[19px] w-[19px] place-items-center rounded-full bg-[#eceaf3] text-[#57506b] shadow-[0_0_0_2px_#fff]" role="img" aria-label="Moi uniquement"><Lock size={11} strokeWidth={2.8} /></span>}{auteurDe(d) && <span className="absolute -bottom-1 -right-1.5 rounded-full shadow-[0_0_0_2px_#fff]" role="img" aria-label={`Ajouté par ${auteurDe(d)!.display_name}`}><Avatar m={auteurDe(d)!} size={19} /></span>}</span>
        <span className="min-w-0 flex-1"><span className="block truncate text-corps font-semibold">{d.ou || posteDe(d.poste).nom}</span><span className="block truncate text-note text-brume">{jourDit(d.jour)}{article ? ` · ${nomArticle(article.n)}` : d.total < 0 ? ' · remboursé' : d.mensuel ? ' · chaque mois' : repartie(d) ? ` · ${repartie(d)}` : ''}</span></span>
        <span className={`shrink-0 text-right text-corps font-bold tabular-nums ${d.prive ? 'text-brume' : d.total < 0 ? 'text-vert-fonce' : ''}`}>{euroSigne(montre)}{montre !== d.total && <span className="block text-note font-normal text-brume">sur {euro(d.total)}</span>}</span>
      </button>
    )
  }
  const voient = quiVoit(b, state.members, moi), autres = autresComptes(state.members, moi)
  const auteurDe = (d: Depense) => (d.par && d.par !== moi ? state.members.find((m) => m.id === d.par) : undefined)
  const apres = mois < courant || depenses.some((d) => d.jour.slice(0, 7) > mois)
  if (cherche !== null) return (
    <>
      <Recherche q={cherche} setQ={setCherche} depenses={comptees} membres={state.members} ligne={ligne} onFermer={() => setCherche(null)} />
      {feuilles}
    </>
  )
  return (
    <div className="flex flex-col gap-3.5 px-4 pb-6">
      {budget ? (
        <section className="budget-carte px-4 pb-4 pt-2.5">
          <div className="flex min-h-11 items-center justify-between">
            <div className="-ml-2 flex items-center">
              <button type="button" aria-label="Le mois d’avant" disabled={mois <= moisPlus(courant, -MOIS_MAX)} onClick={() => aller(-1)} className="presse grid h-11 w-11 place-items-center text-brume disabled:opacity-30"><ChevronLeft size={19} strokeWidth={2.6} /></button>
              <span className="font-rond text-corps font-bold" aria-live="polite">{moisDit(mois)}</span>
              <button type="button" aria-label="Le mois d’après" disabled={!apres} onClick={() => aller(1)} className="presse grid h-11 w-11 place-items-center text-brume disabled:opacity-30"><ChevronRight size={19} strokeWidth={2.6} /></button>
            </div>
            {autres.length > 0 && (budget.regle || voient.length > 1) && (
              <button type="button" aria-label={`Qui voit ce budget : ${voient.map((m) => (m.id === moi ? 'toi' : m.display_name)).join(', ')}`} onClick={ajout.voirQui} className="presse flex min-h-11 items-center">
                <Tetes l={voient} taille={30} />
                {budget.regle && voient.length < 2 && <span className="-ml-2 grid h-[30px] w-[30px] place-items-center rounded-full bg-[#f3edff] text-teinte-fonce shadow-[0_0_0_2px_#fff]"><Plus size={16} strokeWidth={2.8} /></span>}
              </button>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5">
            <Montant key={mois} c={total} className="font-rond text-[46px] font-extrabold leading-none tracking-[-0.035em] tabular-nums" />
            {mois === courant && <button type="button" onClick={() => (tap(), setRepere(true))} aria-label={budget.repere ? `Budget du mois : ${euro(budget.repere, true)}. Le changer` : undefined} className="presse min-h-11 text-corps font-semibold text-brume underline decoration-[#c9b8f2] decoration-dotted decoration-2 underline-offset-[5px]">{budget.repere ? `sur ${euro(budget.repere, budget.repere % 100 === 0)}` : 'Fixer un budget'}</button>}
          </div>
          {mois === courant && budget.repere && <>
            <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-[#e7def8]" aria-hidden="true">
              <span className="block h-full rounded-full bg-[#a07fe4] transition-[width] duration-700" style={{ width: `${total > budget.repere ? (budget.repere / total) * 100 : Math.max(0, (total / budget.repere) * 100)}%` }} />
              {total > budget.repere && <span className="ml-[3px] h-full flex-1 rounded-full bg-[#eeb48f]" />}
            </div>
            {/* (dit tel quel, sans rouge ni alerte : au magasin, on ne fait pas la soustraction) */}
            <p className="mt-2 text-sous text-brume">{total > budget.repere ? <><b className="font-bold text-encre">{euro(total - budget.repere, true)}</b> de plus que prévu</> : <>Il reste <b className="font-bold text-encre">{euro(budget.repere - total, true)}</b></>}{prevues.length > 0 && ', dépenses à venir comprises'}</p>
          </>}
          {mois > courant && <p className="mt-1 text-sous text-brume">Tes dépenses « chaque mois » s’ajouteront au début du mois.</p>}
          {boutons}
        </section>
      ) : (
        <section className="budget-carte px-4 pb-4 pt-3.5">
          <p className="text-sous text-brume">{b.etat.ouvert ? `Tu vois ici ce que tu ajoutes. ${voient.length ? `Le budget de la maison est suivi par ${listeDeNoms(voient.map((m) => m.display_name))}.` : ''}` : responsable ? 'Rien que pour toi. Le budget de la maison s’ouvre avec ta première dépense commune.' : 'Tu vois ici ce que tu ajoutes. Le budget de la maison n’est pas encore ouvert.'}</p>
          {boutons}
        </section>
      )}

      {budget && montrees.length > 1 && (
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(4, montrees.length + (reste && !tous ? 1 : 0))}, minmax(0, 1fr))` }}>
          {montrees.map((p) => <Tuile key={p.k} poste={p.k} nom={p.nom} total={p.total} on={filtre === p.k} onClick={() => (select(), setToutes(false), setFiltre(filtre === p.k ? null : p.k))} />)}
          {reste && !tous && <Tuile poste={reste.postes[0].k} avec={reste.postes[1].k} nom="Le reste" total={reste.total} on={dansReste} onClick={() => (select(), setTous(true))} dit={`Le reste, ${euro(reste.total, true)} : ${listeDeNoms(reste.postes.map((p) => p.nom))}. Les voir`} />}
        </div>
      )}

      {/* une seule carte, le jour sous chaque nom : un titre par jour faisait un bloc par ticket */}
      <section>
        <div className="mb-2 flex min-h-8 items-center justify-between gap-3 px-1">
          <h3 className="min-w-0 font-rond text-titre3">{filtre ? posteDe(filtre).nom : budget ? 'Les dernières dépenses' : 'Tes dépenses'}</h3>
          {/* un poste choisi : le mois d'avant à côté, sans avoir à le retenir ; sans le total de la maison : le sien */}
          {filtre && budget && duPoste ? <p className="shrink-0 text-sous text-brume">{euro(duPoste, true)} en {moisDit(moisPlus(mois, -1)).toLowerCase()}</p>
            : !budget && lesMiennes > 0 ? <p className="shrink-0 text-sous text-brume"><b className="font-bold text-encre">{euro(lesMiennes)}</b> ce mois-ci</p>
            : depenses.length > 4 && <button type="button" aria-label="Chercher une dépense" onClick={() => { tap(); setCherche(''); b.voirMois(moisPlus(courant, -MOIS_MAX)) }} className="presse -my-2 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/80 text-teinte-fonce shadow-[0_0_0_1px_rgba(150,122,235,0.16)]"><Search size={19} strokeWidth={2.5} aria-hidden="true" /></button>}
        </div>
        <div className="budget-carte overflow-hidden">
          {!passees.length && <p className="px-4 py-5 text-center text-sous text-brume">Rien de noté{mois === courant ? ' ce mois-ci' : ` en ${moisDit(mois).toLowerCase()}`}.</p>}
          {lignes.map((d) => ligne(d))}
          {passees.length > lignes.length && <button type="button" onClick={() => (tap(), setToutes(true))} className="budget-ligne presse-ligne min-h-[52px] w-full text-sous font-bold text-teinte-fonce">Tout voir · {passees.length}</button>}
        </div>
      </section>
      {prevues.length > 0 && (
        <section>
          <h3 className="mb-2 px-1 font-rond text-titre3">À venir ce mois-ci</h3>
          <div className="budget-carte overflow-hidden">{prevues.map((d) => ligne(d))}</div>
        </section>
      )}
      {comptees.length > 0 && <button type="button" onClick={() => (tap(), setExporte(true))} className="presse mx-auto flex min-h-11 items-center gap-2 px-4 text-sous font-semibold text-teinte-fonce"><FileDown size={18} strokeWidth={2.3} aria-hidden="true" /> Exporter</button>}
      <p role="status" className="sr-only">{ajout.note ? `${euro(ajout.note.total)} noté.${budget ? ` Total de ${moisDit(mois).toLowerCase()} : ${euro(total, true)}.${mois === courant && budget.repere ? (total > budget.repere ? ` ${euro(total - budget.repere, true)} de plus que prévu.` : ` Il reste ${euro(budget.repere - total, true)}.`) : ''}` : ''}` : ''}</p>
      {feuilles}
    </div>
  )
}

/** « Courses, Enfants » : un ticket réparti. */
const repartie = (d: Pick<SaisieDepense, 'total' | 'poste' | 'articles'>) => { const p = parts(d); return p.length > 2 ? `${p.length} catégories` : p.length > 1 ? p.map((x) => posteDe(x.k).nom).join(', ') : '' }

/** Dans tous les mois : un magasin, un article (« quand ai-je acheté des couches, et à combien ? »), un montant, un prénom. */
function Recherche({ q, setQ, depenses, membres, ligne, onFermer }: { q: string; setQ: (q: string) => void; depenses: readonly Depense[]; membres: readonly Member[]; ligne: (d: Depense, article?: ArticleTicket) => ReactNode; onFermer: () => void }) {
  const l = useMemo(() => chercher(q, depenses, (id) => membres.find((m) => m.id === id)?.display_name), [q, depenses, membres])
  const mois = [...new Set(l.map((x) => x.d.jour.slice(0, 7)))], somme = l.reduce((s, x) => s + (x.article?.p ?? x.d.total), 0)
  // les endroits où l'on va le plus : un toucher au lieu de les écrire
  const souvent = useMemo(() => {
    const n = new Map<string, number>()
    for (const d of depenses) if (d.ou) n.set(d.ou, (n.get(d.ou) ?? 0) + 1)
    return [...n].filter(([, x]) => x > 1).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([ou]) => ou)
  }, [depenses])
  return (
    <div className="anim-fondu pb-6">
      <SearchField autoFocus value={q} onChange={setQ} placeholder="Magasin, article, montant…" label="Chercher une dépense" onAnnuler={onFermer} />
      {!q.trim() ? souvent.length > 0 && (
        <div className="flex flex-wrap gap-2 px-4">
          {souvent.map((ou) => <button key={ou} type="button" onClick={() => (select(), setQ(ou))} className="presse budget-choix min-h-11 rounded-full px-4 text-sous font-semibold">{ou}</button>)}
        </div>
      ) : !l.length ? <p className="px-8 py-8 text-center text-sous text-brume" role="status">Rien trouvé pour « {q.trim()} ».</p> : (
        <div className="flex flex-col gap-3.5 px-4">
          <p className="px-1 text-sous text-brume" role="status"><b className="font-bold text-encre">{euroSigne(somme)}</b> en {l.length} fois</p>
          {mois.map((m) => (
            <section key={m}>
              <h3 className="mb-2 px-1 font-rond text-titre3">{moisDit(m)}</h3>
              <div className="budget-carte overflow-hidden">{l.filter((x) => x.d.jour.startsWith(m)).map(({ d, article }) => ligne(d, article))}</div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

const Tuile = ({ poste, avec, nom, total, on, onClick, dit }: { poste: Poste; /** (« Le reste » : deux postes ensemble) */ avec?: Poste; nom: string; total: number; on: boolean; onClick: () => void; dit?: string }) => (
  <button type="button" aria-pressed={dit ? undefined : on} aria-label={dit} onClick={onClick} className={`presse budget-poste flex min-w-0 flex-col items-center rounded-[20px] px-0.5 pb-2.5 pt-2 ${on ? 'budget-poste-on' : ''}`}>
    {avec ? <span className="flex h-11 items-center"><Image poste={poste} taille={31} /><span className="-ml-2.5 mt-3"><Image poste={avec} taille={27} /></span></span> : <Image poste={poste} taille={44} />}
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
      {ajout.note ? <p role="status" className="anim-fondu flex min-h-[52px] items-center justify-center gap-2 text-corps font-bold"><span className="grid h-6 w-6 place-items-center rounded-full bg-vert text-white"><Check size={14} strokeWidth={3.4} aria-hidden="true" /></span> {euro(ajout.note.total)} dans le budget</p>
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
function DepenseSheet({ b, depense, depart, onClose, onNote, onReprendre, onFichiers, onRembourser }: {
  b: BudgetVivant; depense?: Depense; depart?: Depart; onClose: () => void; /** `ouvre` : elle vient d'ouvrir le budget */ onNote: (d: SaisieDepense, ouvre: boolean) => void; onReprendre?: () => void; onFichiers?: (l: File[]) => void; onRembourser?: () => void
}) {
  const { state, run, toast } = useHome()
  const moi = state.me.id, depenses = b.etat?.depenses ?? [], budget = b.etat?.budget ?? null, responsable = state.me.role === 'responsable'
  const lu = depart?.lu, lit = depart?.etat === 'lit', photo = !!depart && depart.etat !== 'main'
  const de = depart?.rembourse
  const posteDuDepart = (): Poste => depense?.poste ?? (lu ? posteHabituel(lu.ou, depenses) ?? lu.poste : de?.poste ?? 'autres')
  const partir = () => ({
    /** « Un remboursement » : il se retire du total */ rembourse: depense ? depense.total < 0 : !!de,
    ou: depense?.ou ?? lu?.ou ?? de?.ou ?? '', jour: depense?.jour ?? lu?.jour ?? todayKey(), texte: depense ? ecrireMontant(Math.abs(depense.total)) : lu?.total ? ecrireMontant(lu.total) : de ? ecrireMontant(de.total) : '',
    poste: posteDuDepart(), articles: (depense?.articles ?? (lu ? rangerArticles(lu.articles, posteDuDepart(), depenses) : [])) as ArticleTicket[], prive: depense?.prive ?? de?.prive ?? false, mensuel: depense?.mensuel ?? false,
  })
  const [f, setF] = useState(partir)
  const [id] = useState(() => depense?.id ?? uid())
  const [volet, setVolet] = useState<'poste' | null>(null), [date, setDate] = useState(false), [grand, setGrand] = useState(false), [repartir, setRepartir] = useState(false)
  const [cocher, setCocher] = useState(true), [doublon, setDoublon] = useState<Depense | null>(null), [occupe, setOccupe] = useState(false)
  /** le poste choisi à la main n'est plus deviné ; le total retouché n'est plus à vérifier */
  const touche = useRef({ poste: !!depense || !!de, autre: false }), [corrige, setCorrige] = useState(false)
  // écrite à la main : le clavier des chiffres est là dès l'ouverture
  const champ = useFocusPose<HTMLInputElement>(depart?.etat === 'main'), postes = useRef<HTMLDivElement>(null)
  const montantLu = lireMontant(f.texte), total = montantLu && (f.rembourse ? -montantLu : montantLu)
  // rangé en « Santé » : ce qu'on y a pris ne se garde pas (comme pour une pharmacie reconnue)
  const articles = f.rembourse ? [] : (f.poste === 'sante' ? f.articles.filter((a) => a.n === PART) : f.articles).map((a) => (a.k === 'sante' && a.n !== PART ? { ...a, n: 'Santé' } : a))
  const lus = lusSurLeTicket(articles), morceaux = parts({ total: total ?? 0, poste: f.poste, articles })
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
  const surListe: ListItem[] = lus.length && !depense && !f.prive ? state.items.filter((i) => i.kind === 'course' && !i.done && !i.id.startsWith('attente-') && surLeTicket(i.title, lus) >= 0) : []
  const illisible = depart?.etat === 'lu' && !total && !corrige, doute = depart?.etat === 'lu' && !!lu?.total && !lu.sur && !corrige
  const change = !!depense && !!total && (depense.ou !== f.ou.trim() || depense.total !== total || depense.jour !== f.jour || depense.poste !== f.poste || depense.prive !== f.prive || depense.mensuel !== f.mensuel || JSON.stringify(depense.articles) !== JSON.stringify(articles))
  // (ce qui revient chaque mois va dans une seule catégorie : une répartition ne se remettrait pas)
  const mensualiser = (mensuel: boolean) => (select(), changer({ mensuel, ...(mensuel ? { articles: f.articles.filter((a) => a.n !== PART) } : {}) }))
  const auteur = !depense || depense.par === moi
  const voient = quiVoit(b, state.members, moi)
  // le choix n'apparaît que s'il veut dire quelque chose : seule à voir son budget, tout y est déjà « moi uniquement »
  // (un cadeau, si : il serait vu le jour où elle partage son budget ; et la toute première dépense, qu'on partage juste après)
  const choixVisible = auteur && (f.prive || (autresComptes(state.members, moi).length > 0 && (!budget || voient.length > 1 || f.poste === 'cadeaux')))
  const noter = async () => {
    if (!total || occupe) return
    const d = { id, ou: f.ou.trim(), total, jour: f.jour, poste: f.poste, articles, prive: f.prive, mensuel: f.mensuel }
    const deja = depense || touche.current.autre ? null : dejaNote(d, depenses)
    if (deja) return void (await clavierRange(), setDoublon(deja))
    setOccupe(true)
    // (la feuille ne se ferme qu'une fois la dépense enregistrée : dans un magasin sans réseau, le ticket lu n'est pas perdu)
    const ouvre = !b.etat?.ouvert && !d.prive && responsable
    if (!(await b.noter(d))) return void (setOccupe(false), toast('Pas enregistré. Vérifie ta connexion et réessaie.', 'err'))
    success()
    if (cocher && surListe.length) {
      const ids = new Set(surListe.map((i) => i.id))
      void run(async (a) => { for (const i of surListe) await a.toggleItem(i, moi) }, undefined, (s) => ({ ...s, items: s.items.map((x) => (ids.has(x.id) ? { ...x, done: true, done_by: moi } : x)) }))
    }
    onNote(d, ouvre)
  }
  const retirer = async () => {
    if (!depense) return
    let suite = false
    if (depense.mensuel) {
      const q = await choisir({ title: 'Elle revient chaque mois', actions: [{ label: `Retirer celle de ${moisDit(depense.jour.slice(0, 7)).toLowerCase()}` }, { label: 'Retirer, et ne plus la remettre' }] })
      if (q < 0) return
      suite = q === 1
    }
    choc()
    onClose()
    void retirerSurPlace({
      cle: cleDepense(depense.id), nom: depense.ou || posteDe(depense.poste).nom, feuille: true,
      faire: async () => {
        await finDuPli()
        if (!(await b.retirer(depense.id, suite))) toast('Pas retiré. Vérifie ta connexion et réessaie.', 'err')
      },
    })
  }
  const quiter = async () => {
    // un ticket lu ou un montant écrit ne se perd pas d'un glissement
    if (depense ? !change : !total || lit) return onClose()
    if (await (depense ? quitterQuandMeme('Tu n’as pas enregistré', 'Tes changements ne seront pas gardés.', 'Quitter sans enregistrer') : quitterQuandMeme('Ce n’est pas encore noté', `${euro(Math.abs(total!))} ne ${f.rembourse ? 'se retirera pas du' : 'sera pas dans le'} budget.`, 'Quitter sans noter'))) onClose()
  }
  const titre = photo ? 'Ton ticket' : f.rembourse ? 'Un remboursement' : 'Une dépense'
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
  const aVerifier = illisible ? 'Mochi n’arrive pas à lire le total' : doute ? 'Difficile à lire, vérifie le total' : 'Total'
  const montant = (
    <label className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap font-rond text-[38px] font-extrabold leading-tight tracking-[-0.03em] tabular-nums max-[350px]:text-[30px] ${illisible || doute ? 'budget-doute mt-1.5 rounded-[18px] px-3' : ''}`}>
      <span className="budget-montant" data-v={f.texte || '0,00'}><input ref={champ} value={f.texte} onChange={(e) => (setCorrige(true), changer({ texte: e.target.value.replace(/[^\d.,]/g, '').slice(0, 9) }))} onFocus={(e) => e.target.select()} onBlur={() => montantLu && changer({ texte: ecrireMontant(montantLu) })}
        inputMode="decimal" enterKeyHint="done" placeholder="0,00" aria-label="Montant en euros" aria-describedby={photo ? 'budget-total-dit' : undefined} /></span>
      <span aria-hidden="true">€</span>{!!f.texte && <PenLine size={17} strokeWidth={2.4} className="ml-1 shrink-0 text-teinte-fonce" aria-hidden="true" />}
    </label>
  )
  return (
    <Sheet title={titre} onClose={() => void quiter()} tall cacherBasAuClavier footer={
      depense ? <>
        {change && <Btn onClick={() => void noter()} disabled={occupe}>Enregistrer</Btn>}
        {peutRetirer(depense, !!budget?.regle, moi) && <button type="button" onClick={() => void retirer()} className="presse min-h-12 w-full text-corps font-semibold text-rouge">Retirer</button>}
        {!peutRetirer(depense, !!budget?.regle, moi) && !change && <p className="py-3 text-center text-note text-brume">C’est {nomDe(depense.par, state.members)} qui peut la retirer.</p>}
      </> : <Btn onClick={() => void noter()} disabled={occupe} manque={total ? null : 'le total'} onManque={() => champ.current?.focus()}>{total ? `Noter ${euro(Math.abs(total))}` : 'Noter'}{doute && <span className="sr-only">, total à vérifier</span>}</Btn>
    }>
      {photo ? (
        <div className="flex items-center gap-4">
          <button type="button" aria-label="Voir le ticket en grand" disabled={!depart?.vue} onClick={() => (tap(), setGrand(true))} className="presse shrink-0"><Papier vue={depart?.vue ?? null} /></button>
          <div className="min-w-0 flex-1">
            <p id="budget-total-dit" className={`text-balance text-note font-semibold leading-snug ${illisible || doute ? 'text-peche-fonce' : 'text-brume'}`}>{aVerifier}</p>
            <p role="alert" className="sr-only">{lu?.total ? `Ticket lu : ${euro(lu.total)}. ${doute ? aVerifier : ''}` : aVerifier}</p>
            {montant}
            {onReprendre && <button type="button" onClick={onReprendre} className="presse mt-1 flex min-h-11 items-center gap-1.5 text-note font-semibold text-teinte-fonce"><Camera size={15} strokeWidth={2.4} aria-hidden="true" /> Reprendre</button>}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center pt-1">
          {!depense && <div className="mb-3 w-full"><Segments value={f.rembourse ? 'plus' : 'moins'} onChange={(v) => (select(), changer({ rembourse: v === 'plus', ...(v === 'plus' ? { mensuel: false } : {}) }))} options={[{ key: 'moins', label: 'Dépense' }, { key: 'plus', label: 'Remboursement' }]} /></div>}
          {montant}
          {depense && (depense.par !== moi || depense.modif) && <p className="mt-1 text-note text-brume">{[depense.par !== moi && `Ajouté par ${depense.par ? nomDe(depense.par, state.members) : 'quelqu’un qui a quitté la maison'}`, depense.modif && `${depense.par !== moi ? 'corrigé' : 'Corrigé'} par ${depense.modif === moi ? 'toi' : nomDe(depense.modif, state.members)}`].filter(Boolean).join(', ')}</p>}
          {onFichiers && !depense && !f.rembourse && pontSait('ticketLire') && (
            <label className="presse mt-1 flex min-h-11 cursor-pointer items-center gap-1.5 px-3 text-sous font-semibold text-teinte-fonce">
              <Images size={17} strokeWidth={2.3} aria-hidden="true" /> Lire une photo ou un PDF
              <input type="file" accept="image/*,application/pdf" multiple className="sr-only" onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; onFichiers(l) }} />
            </label>
          )}
        </div>
      )}
      <div className="budget-carte mt-4 overflow-hidden">
        <label className="budget-ligne flex min-h-[54px] w-full items-center gap-3 px-4">
          <span className="text-corps text-brume">{photo || lus.length ? 'Où' : 'Quoi'}</span>
          <input value={f.ou} maxLength={60} placeholder={photo ? 'Le magasin' : f.rembourse ? 'Ex. : mutuelle, retour' : 'Ex. : cantine, essence'} enterKeyHint="done" autoCapitalize="sentences" onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            onChange={(e) => { const ou = e.target.value; changer({ ou, ...(touche.current.poste ? {} : { poste: posteHabituel(ou, depenses) ?? posteDit(ou) ?? (photo ? f.poste : 'autres') }) }) }}
            className="min-w-0 flex-1 bg-transparent text-right text-corps font-semibold outline-none placeholder:font-normal placeholder:text-pale" />
        </label>
        <Champ nom="Quand" onClick={async () => { tap(); await clavierRange(); setDate(true) }}>{jourDit(f.jour)}</Champ>
        <Champ nom="Pour" ouvert={volet === 'poste'} onClick={() => { select(); setVolet(volet === 'poste' ? null : 'poste'); if (volet !== 'poste') window.setTimeout(() => montrerDans(postes.current), 360) }}>{morceaux.length > 1 ? <><span className="flex shrink-0">{morceaux.slice(0, 3).map((p, i) => <span key={p.k} className={i ? '-ml-1.5' : ''}><Image poste={p.k} taille={26} /></span>)}</span><span className="truncate">{repartie({ total: total ?? 0, poste: f.poste, articles })}</span></> : <><Image poste={morceaux[0]?.k ?? f.poste} taille={26} /> {posteDe(morceaux[0]?.k ?? f.poste).nom}</>}</Champ>
        <Etage ouvert={volet === 'poste'}>
          <div ref={postes} className="grid grid-cols-4 gap-1.5 px-3 pb-3 pt-1" role="radiogroup" aria-label="Pour quoi">
            {POSTES.map((p) => (
              <button key={p.k} type="button" role="radio" aria-checked={f.poste === p.k} onClick={() => { select(); touche.current.poste = true; changer({ poste: p.k }); window.setTimeout(() => setVolet(null), 160) }} className={`presse flex min-w-0 flex-col items-center rounded-[16px] px-0.5 pb-2 pt-1.5 ${f.poste === p.k ? 'budget-choix-on' : ''}`}>
                <Image poste={p.k} taille={38} /><span className="mt-0.5 max-w-full truncate text-[12px] font-semibold text-brume">{p.nom}</span>
              </button>
            ))}
            {!f.rembourse && !f.mensuel && !!total && !lus.length && <button type="button" onClick={async () => { tap(); await clavierRange(); setVolet(null); setRepartir(true) }} className="presse col-span-4 min-h-11 text-sous font-semibold text-teinte-fonce">Répartir entre plusieurs</button>}
          </div>
        </Etage>
        {/* les articles, et où va chacun : les couches comptent dans « Enfants », pas dans « Courses » */}
        {lus.length > 0 && (
          <button type="button" onClick={async () => { tap(); await clavierRange(); setRepartir(true) }} className="budget-ligne presse-ligne flex min-h-[54px] w-full items-center gap-3 px-4 text-left">
            <span className="flex-1 text-corps text-brume">{lus.length} article{lus.length > 1 ? 's' : ''}</span><span className="text-corps font-semibold text-teinte-fonce">Répartir</span><ChevronRight size={16} className="shrink-0 text-brume" aria-hidden="true" />
          </button>
        )}
        {/* loyer, cantine, électricité : les ressaisir chaque mois, c'est ce qui fait abandonner un budget */}
        {!photo && !lus.length && !f.rembourse && (
          <div className="budget-ligne">
            <div className="flex min-h-[54px] items-center justify-between gap-3 px-4"><button type="button" tabIndex={-1} aria-hidden="true" onClick={() => mensualiser(!f.mensuel)} className="min-h-[54px] flex-1 text-left text-corps text-brume">Chaque mois</button><Switch on={f.mensuel} onChange={mensualiser} label="Chaque mois" /></div>
            <Etage ouvert={f.mensuel}><p className="px-4 pb-3 text-note text-brume">Elle se remet toute seule et compte dès le début du mois. Le montant se corrige quand tu veux.</p></Etage>
          </div>
        )}
      </div>
      {choixVisible && (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2 max-[350px]:grid-cols-[1fr_1.2fr]" role="radiogroup" aria-label="Qui voit cette dépense">
            {([false, true] as const).map((v) => (
              <button key={String(v)} type="button" role="radio" aria-checked={f.prive === v} onClick={() => (select(), changer({ prive: v }))} className={`presse flex min-h-[54px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 text-sous font-bold max-[350px]:gap-1.5 max-[350px]:text-note ${f.prive === v ? 'budget-choix-on text-teinte-fonce' : 'budget-choix text-brume'}`}>
                {v ? <><Lock size={17} strokeWidth={2.4} className="shrink-0" aria-hidden="true" /> Moi uniquement</> : <>{voient.length > 0 && <Tetes l={voient.length > 3 ? voient : voient.slice(0, 3)} taille={22} />} Commun</>}
              </button>
            ))}
          </div>
          <Etage ouvert={f.prive}><p className="px-2 pt-2 text-note text-brume">{f.rembourse ? 'Personne d’autre ne le voit, et il ne compte pas dans le total.' : 'Personne d’autre ne la voit, et elle ne compte pas dans le total.'}</p></Etage>
          <Etage ouvert={!f.prive && !budget && !(responsable && f.poste === 'cadeaux')}><p className="px-2 pt-2 text-note text-brume">{voient.length ? `${listeDeNoms(voient.map((m) => m.display_name))} ${voient.length > 1 ? 'la verront' : 'la verra'}.` : responsable ? 'Tu choisis juste après qui la voit avec toi.' : 'Ceux qui suivront le budget de la maison la verront.'}</p></Etage>
          <Etage ouvert={!f.prive && (!!budget || responsable) && f.poste === 'cadeaux'}><p className="px-2 pt-2 text-note text-brume">Une surprise ? « Moi uniquement » la cache à tout le monde.</p></Etage>
        </>
      )}
      {/* (privé : cocher la liste commune trahirait l'achat, donc le cadeau) */}
      <Etage ouvert={surListe.length > 0} deborde={14}>
        <button type="button" role="checkbox" aria-checked={cocher} onClick={() => (select(), setCocher(!cocher))} className="presse budget-carte mt-3 flex w-full items-center gap-3 px-3.5 py-3 text-left">
          <Image poste="courses" taille={40} />
          <span className="min-w-0 flex-1"><span className="block text-corps font-bold">{surListe.length > 1 ? `Cocher ${surListe.length} articles de ta liste` : 'Cocher 1 article de ta liste'}</span><span className="block text-note text-brume">{surListe.slice(0, surListe.length > 5 ? 4 : 5).map((i) => i.title).join(', ')}{surListe.length > 5 && ` et ${surListe.length - 4} autres`}</span></span>
          <Rond on={cocher} />
        </button>
      </Etage>
      {depense && depense.total > 0 && !change && onRembourser && <button type="button" onClick={onRembourser} className="presse mx-auto mt-3 flex min-h-11 items-center gap-2 px-4 text-sous font-semibold text-teinte-fonce"><Undo2 size={17} strokeWidth={2.4} aria-hidden="true" /> On m’a remboursé</button>}
      {repartir && !!total && <Repartir total={total} poste={f.poste} articles={articles} onGarder={(l, poste) => { if (poste !== f.poste) touche.current.poste = true; changer({ articles: l, poste }); setRepartir(false) }} onClose={() => setRepartir(false)} />}
      {date && <ChoixDate titre="Quand" value={f.jour} min={`${moisPlus(todayKey().slice(0, 7), -MOIS_MAX)}-01`} max={daysAgoKey(-31)} onChoisir={(jour) => changer({ jour })} onClose={() => setDate(false)} />}
      {grand && depart?.vue && <Sheet title="Ton ticket" onClose={() => setGrand(false)} tall><img src={depart.vue} alt="Ton ticket" className="mx-auto w-full max-w-[460px] rounded-[14px]" /><p className="pt-3 text-center text-note text-brume">Nidoo ne garde pas cette photo. Pour un échange ou une garantie, garde ton ticket.</p></Sheet>}
    </Sheet>
  )
}
const Rond = ({ on }: { on: boolean }) => <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${on ? 'bg-vert text-white' : 'budget-rond text-transparent'}`}><Check size={16} strokeWidth={3.2} aria-hidden="true" /></span>

/** Répartir un ticket : on touche les articles, puis la catégorie. Sans article lu, on donne un montant à chaque catégorie. Ce qui
 *  reste va dans la catégorie du ticket : la somme fait toujours le total. */
function Repartir({ total, poste, articles, onGarder, onClose }: { total: number; poste: Poste; articles: ArticleTicket[]; onGarder: (l: ArticleTicket[], poste: Poste) => void; onClose: () => void }) {
  const lus = lusSurLeTicket(articles).length > 0
  const [l, setL] = useState(articles), [pris, setPris] = useState<number[]>([])
  const [textes, setTextes] = useState<Partial<Record<Poste, string>>>(() => (lus ? {} : Object.fromEntries(articles.map((a) => [a.k, ecrireMontant(a.p)]))))
  const nouveau = useRef<Poste | null>(null)
  const donnes = lus ? l : (Object.entries(textes) as [Poste, string][]).flatMap(([k, t]) => { const p = lireMontant(t); return p ? [{ n: PART, p, k }] : [] })
  const trop = !lus && donnes.reduce((s, a) => s + a.p, 0) > total
  const p = parts({ total, poste, articles: donnes })
  const mettre = (k: Poste) => {
    success()
    setL((v) => v.map((a, i) => (pris.includes(i) ? { n: a.n, p: a.p, ...(k === poste ? {} : { k }) } : a)))
    setPris([])
  }
  const change = JSON.stringify(donnes) !== JSON.stringify(articles)
  const fermer = async () => { if (!change || (await quitterQuandMeme('Ta répartition n’est pas gardée', 'Touche « C’est bon » pour la garder.', 'Quitter sans garder'))) onClose() }
  const Postes = ({ sauf, onChoisir, petit }: { sauf?: Poste[]; onChoisir: (k: Poste) => void; petit?: boolean }) => (
    <div className="grid grid-cols-4 gap-1.5">
      {POSTES.filter((x) => !sauf?.includes(x.k)).map((x) => (
        <button key={x.k} type="button" onClick={() => onChoisir(x.k)} className="presse budget-poste flex min-w-0 flex-col items-center rounded-[16px] px-0.5 pb-1.5 pt-1.5"><Image poste={x.k} taille={petit ? 30 : 36} /><span className="mt-0.5 max-w-full truncate text-[12px] font-semibold text-brume">{x.nom}</span></button>
      ))}
    </div>
  )
  return (
    <Sheet title={lus ? 'Répartir le ticket' : 'Répartir la dépense'} onClose={() => void fermer()} tall footer={pris.length ? (
      <div className="anim-fondu"><p className="mb-2 text-center text-sous font-semibold" role="status">Mettre {pris.length > 1 ? `ces ${pris.length} articles` : 'cet article'} dans</p><Postes petit onChoisir={mettre} /></div>
    ) : <Btn disabled={trop} onClick={() => { tap(); if (p.length === 1 && p[0].k !== poste) onGarder(donnes.map(({ n, p: prix }) => ({ n, p: prix })), p[0].k); else onGarder(donnes, poste) }}>C’est bon</Btn>}>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(4, Math.max(2, p.length))}, minmax(0, 1fr))` }} aria-live="polite">
        {p.map((x) => <div key={x.k} className="budget-poste flex min-w-0 flex-col items-center rounded-[20px] px-1 pb-2.5 pt-2"><Image poste={x.k} taille={40} /><span className="mt-1 max-w-full truncate text-note font-semibold text-brume">{posteDe(x.k).nom}</span><span className="font-rond text-corps font-bold tabular-nums">{euro(x.total)}</span></div>)}
        {p.length === 1 && <div className="grid min-w-0 place-items-center rounded-[20px] px-3 text-center text-note text-brume shadow-[inset_0_0_0_1.5px_#e3d9f8]">{lus ? 'Touche les articles à mettre ailleurs' : 'Choisis une catégorie, puis son montant'}</div>}
      </div>
      {lus ? (
        <div className="budget-carte mt-4 overflow-hidden">
          {l.map((a, i) => {
            const on = pris.includes(i)
            return a.p > 0 && a.n !== PART && (
              <button key={i} type="button" role="checkbox" aria-checked={on} onClick={() => (select(), setPris(on ? pris.filter((x) => x !== i) : [...pris, i]))} className={`budget-ligne presse-ligne flex min-h-[52px] w-full items-center gap-3 px-3.5 text-left transition-colors ${on ? 'bg-[#f3edff]' : ''}`}>
                <Rond on={on} /><span className="min-w-0 flex-1 truncate text-corps">{nomArticle(a.n)}</span><span className="shrink-0 text-sous tabular-nums text-brume">{euro(a.p)}</span><Image poste={a.k ?? poste} taille={26} /><span className="sr-only">, {posteDe(a.k ?? poste).nom}</span>
              </button>
            )
          })}
        </div>
      ) : (
        <>
          {Object.keys(textes).length > 0 && (
            <div className="budget-carte mt-4 overflow-hidden">
              {(Object.entries(textes) as [Poste, string][]).map(([k, t]) => (
                <div key={k} className="budget-ligne flex min-h-[58px] items-center gap-3 pl-3.5 pr-1.5">
                  <Image poste={k} taille={34} /><span className="min-w-0 flex-1 truncate text-corps font-semibold">{posteDe(k).nom}</span>
                  <label className="flex items-center gap-1 text-corps font-bold tabular-nums"><span className="budget-montant" data-v={t || '0,00'}><input value={t} ref={(e) => { if (e && nouveau.current === k) (nouveau.current = null, e.focus({ preventScroll: true })) }} onChange={(e) => setTextes({ ...textes, [k]: e.target.value.replace(/[^\d.,]/g, '').slice(0, 9) })} inputMode="decimal" enterKeyHint="done" placeholder="0,00" aria-label={`Montant pour ${posteDe(k).nom}, en euros`} /></span> €</label>
                  <button type="button" aria-label={`Retirer ${posteDe(k).nom}`} onClick={() => { tap(); const { [k]: _, ...x } = textes; setTextes(x) }} className="presse grid h-11 w-11 place-items-center text-brume"><X size={17} strokeWidth={2.5} aria-hidden="true" /></button>
                </div>
              ))}
            </div>
          )}
          {trop && <p role="alert" className="mt-2 px-1 text-note font-semibold text-peche-fonce">C’est plus que les {euro(total)} dépensés.</p>}
          <p className="mb-2 mt-4 px-1 text-sous text-brume">Mettre une partie dans</p>
          <Postes sauf={[poste, ...(Object.keys(textes) as Poste[])]} onChoisir={(k) => { select(); nouveau.current = k; setTextes({ ...textes, [k]: '' }) }} />
        </>
      )}
    </Sheet>
  )
}

/** Le ticket photographié, en petit. */
const Papier = ({ vue }: { vue: string | null }) => (vue ? <span className="budget-papier"><img src={vue} alt="" draggable={false} /></span> : <span className="budget-lecture budget-lecture-fin" aria-hidden="true"><i /><i /><i /><i /><i /></span>)

// ───── Le repère ─────
function Repere({ b, mois, onClose }: { b: BudgetVivant; mois: string; onClose: () => void }) {
  const { toast } = useHome()
  const champ = useFocusPose<HTMLInputElement>()
  const deja = b.etat?.budget?.repere ?? null, [texte, setTexte] = useState(deja ? ecrireMontant(deja) : ''), c = lireMontant(texte)
  const avant = moisPlus(mois, -1), depense = totalDuMois(b.etat?.depenses ?? [], avant)
  const regler = async (x: number | null) => {
    success()
    onClose()
    if (!(await b.reglerRepere(x))) toast('Pas enregistré. Vérifie ta connexion et réessaie.', 'err')
  }
  return (
    <Sheet title="Le budget du mois" onClose={onClose} footer={<>
      <Btn onClick={() => c && void regler(c)} manque={c ? null : 'le montant'}>Enregistrer</Btn>
      {deja && <button type="button" onClick={() => void regler(null)} className="presse mt-1 min-h-11 w-full text-sous font-semibold text-brume">Ne plus en fixer</button>}
    </>}>
      <div className="flex flex-col items-center pb-2 pt-1 text-center">
        <label className="inline-flex items-center gap-1.5 font-rond text-[42px] font-extrabold leading-tight tracking-[-0.03em] tabular-nums">
          <span className="budget-montant" data-v={texte || '600'}><input ref={champ} value={texte} onChange={(e) => setTexte(e.target.value.replace(/[^\d.,]/g, '').slice(0, 8))} onFocus={(e) => e.target.select()} inputMode="decimal" enterKeyHint="done" placeholder="600" aria-label="Budget du mois en euros" /></span><span aria-hidden="true">€</span>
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
  const depart = autres.filter((m) => voitBudget(budget, m.id)).map((m) => m.id), change = avec.length !== depart.length || avec.some((x) => !depart.includes(x))
  const fermer = async () => {
    if (!change || (await quitterQuandMeme('Ton choix n’est pas gardé', 'Touche « C’est bon » pour le garder.', 'Quitter sans garder'))) onClose()
  }
  // ce n'est pas à moi de choisir : je vois au moins qui le voit
  if (budget && !budget.regle) return (
    <Sheet title="Qui voit ce budget ?" onClose={onClose}>
      <div className="budget-carte overflow-hidden">
        {quiVoit(b, state.members, state.me.id).map((m) => <div key={m.id} className="budget-ligne flex min-h-[62px] items-center gap-3 px-3.5"><Avatar m={m} size={40} /><span className="min-w-0 flex-1 truncate text-corps font-semibold">{m.id === state.me.id ? 'Toi' : m.display_name}</span></div>)}
      </div>
      <p className="mt-3 px-1 pb-2 text-note text-brume">C’est {nomDe(budget.par, state.members)} qui choisit.</p>
    </Sheet>
  )
  return (
    <Sheet title="Qui voit ce budget ?" onClose={() => void fermer()} footer={<Btn onClick={() => void valider()}>{avec.length ? 'C’est bon' : 'Garder pour moi'}</Btn>}>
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
      <p className="mt-3 px-1 text-note text-brume">{avec.some((x) => !depart.includes(x)) && !!b.etat?.depenses.length ? 'Ceux que tu ajoutes voient aussi les dépenses déjà notées, sauf celles pour toi uniquement.' : 'Les autres peuvent ajouter un ticket, sans voir le total.'}</p>
    </Sheet>
  )
}
