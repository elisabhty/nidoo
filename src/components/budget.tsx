// « Budget » (Elisa, 26 déc. : « mettre des tickets de caisse… que ça soit intelligent ») : le total du mois, ses postes, les
// dernières dépenses. On ajoute un ticket en le photographiant (lu sur l'iPhone), ou on l'écrit. Qui voit quoi : lib/budget.ts.
import { cibleBudgetWidget } from '../lib/suiviWidgets'
import { MochiVide } from './mochiVide'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArchiveRestore, Camera, Check, ChevronDown, ChevronRight, FileDown, FileText, House, Lock, Minus, MoreHorizontal, PenLine, Plus, Search, Trash2, Undo2, X } from 'lucide-react'
import { combien, dejaNote, duMois, ecrireMontant, estimerListe, euro, euroSigne, lireMontant, lusSurLeTicket, nomArticle, PART, parPoste, partDe, parts, peutRetirer, posteDe, posteHabituel, POSTES, rangerArticles, rythme, surLeTicket, totalDuMois, voitBudget, type ArticleTicket, type Depense, type Poste, type SaisieDepense } from '../lib/budget'
import { enBase64, reduire, SOUCIS_DOCUMENT } from '../lib/documentALire'
import { animationsCalmes } from '../lib/fete'
import { useLecteurPret } from '../lib/lecture/preparer'
import { duMoisAuMois, finDuMois, type Bornes } from '../lib/periode'
import { listeDeNoms } from '../lib/cours'
import { choc, select, success, tap } from '../lib/haptic'
import { ouvrirImage } from '../lib/ouvrirImage'
import { ouvrirChoixPhoto } from '../lib/phototheque'
import { prendrePhoto } from './appareil'
import { redessiner } from '../lib/redessiner'
import { pont, pontSait, type TicketPhoto } from '../lib/pont'
import { finDuPli, useRetraits } from '../lib/repentirs'
import { retirerSurPlace } from '../lib/retirer'
import { useHome } from '../lib/store'
import { lireTicket, posteDit, type TicketLu } from '../lib/ticket'
import { convertir, sansCentimes } from '../lib/change'
import { chiffres, devise, ecrireChamp, lirePrix, nomDevise, pasDuMois, prix, prixBarre, prixCourt, signe, signeDevant, taper } from '../lib/devise'
import { MonnaieTicketSheet } from './monnaie'
import { langue } from '../langues/parole'
import type { Enveloppe } from '../lib/enveloppes'
import type { DemandeOrganiser } from '../lib/demandes'
import type { ListItem, Member } from '../lib/types'
import { MOIS_MAX, moisPlus, moisSuivis } from '../lib/budgetVivant'
import { dansBudget, useBudget, type BudgetVivant } from '../lib/useBudget'
import { daysAgoKey, errorText, todayKey, uid } from '../lib/util'
import { autresComptes, Champ, ChoixPersonnes, ImageBudget, ImagePoste, Montant, quitterQuandMeme, Rond } from './budgetPieces'
import { BudgetSheet, BudgetsRanges, RangeeBudgets } from './budgets'
import { ChoixDate } from './choixDate'
import { ExporterBudget } from './exporterBudget'
import { LigneRetiree, Repli } from './gestes'
import { ToutesDepenses } from './toutesDepenses'
import { Avatar, Btn, choisir, clavierRange, Etage, montrerDans, Segments, Sheet, Switch, useFocusPose } from './ui'
import { Ronds } from './ronds'
import './budget.css'

export const cleDepense = (id: string) => `depense:${id}`
const maj = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const jourDit = (j: string) => j === todayKey() ? 'Aujourd’hui' : j === daysAgoKey(1) ? 'Hier'
  : maj(new Date(`${j}T12:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', ...(j.slice(0, 4) !== todayKey().slice(0, 4) ? { weekday: undefined, year: 'numeric' } : {}) }))
const moisDit = (m: string) => maj(new Date(`${m}-15T12:00`).toLocaleDateString('fr-FR', { month: 'long', ...(m.slice(0, 4) !== todayKey().slice(0, 4) ? { year: 'numeric' } : {}) }))

/** Ceux qui voient le budget, moi d'abord. */
const quiVoit = (b: BudgetVivant, membres: readonly Member[], moi: string) =>
  membres.filter((m) => b.etat?.voient.includes(m.id)).sort((x, y) => Number(y.id === moi) - Number(x.id === moi))
const nomDe = (id: string | null, membres: readonly Member[]) => membres.find((m) => m.id === id)?.display_name ?? 'quelqu’un'

// ───── Ajouter ─────
type Depart = { n: number; /** « lit » : l'iPhone est en train de lire */ etat: 'lit' | 'lu' | 'main'; /** choisie dans les fichiers */ facture?: boolean; /** pourquoi rien n'a été lu */ souci?: string; lu: TicketLu | null; vue: string | null; /** ce que l'iPhone a lu : relu si on dit la monnaie */ mots?: TicketPhoto['mots']; /** « Noter un remboursement », depuis cette dépense */ rembourse?: Depense }
const enTicket = (r: TicketPhoto): Omit<Depart, 'n'> => {
  const mots = r.mots ?? [], lu = lireTicket(mots, todayKey(), langue(), devise())
  // (« TOTAL 12 500 », sans virgule, dans un budget en euros : ce n'est pas un ticket mal lu, c'est une autre monnaie)
  const ailleurs = !lu.total && !sansCentimes(devise()) && lireTicket(mots, todayKey(), langue(), devise(), 'XOF').sur
  return { etat: 'lu', lu, vue: r.vue ?? null, mots, ...(ailleurs ? { souci: `Une autre monnaie ? Touche ${signe()}` } : {}) }
}

/** Ses articles, dans la monnaie de la maison. */
const chezNous = (lu: TicketLu): ArticleTicket[] => lu.articles.map((a) => ({ ...a, p: convertir(a.p, lu.devise || devise()) }))

/** Une photo déjà là ou un ticket reçu en PDF : on les choisit, Mochi les lit. */
const Fichiers = ({ onFichiers, nom, className = '', children }: { onFichiers: (l: File[], photo: boolean) => void; nom?: string; className?: string; children: ReactNode }) => {
  useLecteurPret('mots')
  return (
    <label className={`presse flex cursor-pointer items-center justify-center gap-2 ${className}`}>
      {children}
      <input type="file" aria-label={nom} accept="image/*,application/pdf" multiple className="sr-only" onClick={() => tap()} onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; onFichiers(l, false) }} />
    </label>
  )
}

/** Deux gestes seulement (Elisa, 28 déc. : « trop de feuilles, trop d'actions ») : la photo, que Mochi lit ; et tout le reste dans une seule
 *  feuille, où l'on écrit le montant ou choisit une photo, un PDF. Côte à côte dans la carte : les dépenses se voient juste dessous. */
function Ajouter({ ajout, explique }: { ajout: ReturnType<typeof useAjoutDepense>; explique: boolean }) {
  const forme = explique ? 'min-h-[52px] w-full rounded-full px-3 text-appel' : 'min-h-[68px] w-full flex-col gap-1! rounded-[22px] px-2 py-2 text-sous leading-tight'
  const plein = `ios-primary font-bold text-white ${forme}`
  const photo = <><Camera size={20} strokeWidth={2.4} className="shrink-0" aria-hidden="true" /> <span className="text-balance text-center">Prendre une photo</span></>
  return (
    <div className={explique ? 'grid gap-1' : 'mt-3 grid grid-cols-2 gap-2'}>
      <button type="button" onClick={ajout.ticket} className={`presse flex items-center justify-center gap-2 ${plein}`}>{photo}</button>
      <button type="button" onClick={ajout.main} className={`presse flex items-center justify-center gap-2 font-bold text-teinte-fonce ${explique ? 'min-h-[48px] w-full rounded-full px-3 text-corps' : `bg-teinte-doux ${forme}`}`}><PenLine size={explique ? 18 : 20} strokeWidth={2.4} className="shrink-0" aria-hidden="true" /> <span className="text-balance text-center">Écrire ou importer</span></button>
    </div>
  )
}
const Accueil = () => <>
  <h2 className="font-rond text-titre2 text-balance">Une dépense à ajouter ?</h2>
  <p className="budget-dit mx-auto mb-4 mt-1.5 max-w-[34ch]"><span className="block text-balance">Ticket, facture, reçu… Mochi repère les informations importantes pour toi.</span> <span className="mt-0.5 block text-balance">Il ne te reste plus qu’à vérifier et valider !</span></p>
</>

/** Ajouter une dépense depuis Budget ou Courses : appareil Nidoo, puis lecture du ticket ; le scanner système reste un secours. */
export function useAjoutDepense(b: BudgetVivant, onNote?: (d: SaisieDepense) => void, /** le budget qu'on regarde (null : la maison) */ dans: string | null = null) {
  const { toast } = useHome()
  useLecteurPret('mots')
  const [depart, setDepart] = useState<Depart | null>(null)
  const n = useRef(0), occupe = useRef(false), [note, setNote] = useState<Depense | SaisieDepense | null>(null)
  const poser = (d: Omit<Depart, 'n'>) => setDepart({ ...d, n: ++n.current })
  const main = () => (tap(), poser({ etat: 'main', lu: null, vue: null }))
  const rembourser = (d: Depense) => (tap(), poser({ etat: 'main', lu: null, vue: null, rembourse: d }))
  const scanne = pontSait('ticketScanner')
  const camera = useRef<HTMLInputElement>(null), galerie = useRef<HTMLInputElement>(null)
  const scannerNatif = async () => {
    if (!scanne || !pont) { camera.current?.click(); return }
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
      redessiner()
      void pris.then((p) => p.remove()).catch(() => undefined)
    }
  }
  // (une facture reçue par e-mail, une photo déjà prise : le lecteur d'Apple pour une image s'il est là, celui de l'appli sinon ; un PDF
  // a déjà son vrai texte, on ne le devine pas sur une image)
  const fichiers = async (l: File[], photo = false) => {
    if (!l.length) return
    poser({ etat: 'lit', facture: !photo, lu: null, vue: null })
    try {
      const pdf = l.find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name))
      if (pdf && pdf.size > 7_000_000) throw new Error('gros')
      const donnees = pdf ? [await enBase64(pdf)] : await Promise.all(l.slice(0, 5).map(async (f) => {
        const i = await ouvrirImage(f)
        try { return reduire(i, 3000, 0.9).replace(/^data:[^,]*,/, '') } finally { i.close() }
      }))
      const apple = pont && pontSait('ticketLire') ? pont : null, { lireDepenseIci } = await import('../lib/lecture/lecteur')
      const ici = pdf || !apple ? await lireDepenseIci(donnees.map((d) => ({ type: pdf ? 'application/pdf' : 'image/jpeg', donnees: d })), !!apple) : null
      let resultat = ici ?? (await apple!.ticketLire({ fichiers: donnees, pdf: !!pdf }))
      if (pdf && !ici && lireTicket(resultat.mots ?? [], todayKey(), langue(), devise()).total === null) {
        const relu = await lireDepenseIci(donnees.map((d) => ({ type: 'application/pdf', donnees: d })), false).catch(() => null)
        if (relu && lireTicket(relu.mots, todayKey(), langue(), devise()).total !== null) resultat = relu
      }
      poser(enTicket(resultat))
    } catch (e) {
      poser({ etat: 'lu', facture: !photo, lu: null, vue: null, souci: SOUCIS_DOCUMENT[e instanceof Error ? e.message : ''] })
    }
  }
  const ticket = async () => {
    if (occupe.current) return
    occupe.current = true
    tap()
    try {
      const r = await prendrePhoto({ titre: 'Une dépense à ajouter ?', consigne: 'Pose la feuille bien à plat et prends le document en entier.', galerie: true, document: true })
      if (r instanceof File) await fichiers([r], true)
      else if (r === 'galerie') ouvrirChoixPhoto(galerie.current)
      else if (r === 'natif') await scannerNatif()
    } finally { occupe.current = false }
  }
  const fermer = () => setDepart(null)
  const feuille = <>
    <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; void fichiers(l, true) }} />
    <input ref={galerie} type="file" accept="image/*" hidden onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; void fichiers(l, true) }} />
    {depart && <DepenseSheet b={b} dans={dans} depart={depart} onClose={fermer} onReprendre={() => void ticket()} onFichiers={(l) => void fichiers(l)}
      onNote={(d) => { fermer(); setNote(d); onNote?.(d) }} />}
  </>
  return { ticket: () => void ticket(), main, fichiers: (l: File[], photo?: boolean) => void fichiers(l, photo), rembourser, note, feuille }
}

// ───── La page ─────
type Vue = 'depenses' | 'postes' | 'mois'
/** Le budget regardé la dernière fois, par maison. */
const dernierVu = new Map<string, string | null>()
export function Budget({ demande, onPris, actif = true }: { actif?: boolean; /** le widget « Budget » : le budget à ouvrir, une dépense à noter */ demande?: DemandeOrganiser; onPris?: () => void } = {}) {
  const { state, api, toast } = useHome()
  const moi = state.me.id
  const tous = useBudget(api, state.family.id, moi)
  // un seul budget à la fois : la maison, ou un autre ; le même la prochaine fois, tant que l'appli reste ouverte
  const cleVue = `${state.family.id}|${moi}`
  const [vu, setVu] = useState<string | null>(() => dernierVu.get(cleVue) ?? null)
  const env = tous.etat?.autres?.find((x) => x.id === vu) ?? null, dans = env?.id ?? null, b = dansBudget(tous, dans)
  /** « En tout » : pas de mois, tout ce qu'il a coûté */
  const tout = !!env && !env.mensuel
  const voir = (id: string | null) => { dernierVu.set(cleVue, id); setVu(id); if (id !== dans) (setFiltre(null), setMois(todayKey().slice(0, 7)), setBande(false), setVolet(null), setVue('depenses')) }
  // notée pour un autre mois (le loyer du 5 janvier), ou dans un autre budget : la page y va, sinon elle semble perdue
  const suivre = (d: SaisieDepense) => { setVue('depenses'); const m = d.jour.slice(0, 7), e = d.enveloppe ?? null; if (e !== dans) voir(e); if ((e || tous.etat?.budget) && (m !== mois || e !== dans)) (setMois(m), tous.voirMois(m)); setFiltre(null) }
  const ajout = useAjoutDepense(tous, suivre, env?.range ? null : dans)
  /** la feuille d'un budget : un nouveau, ou celui-là ; ceux qui sont rangés */
  const [sheet, setSheet] = useState<{ id: string | null } | 'ranges' | null>(null)
  // Le budget mémorisé peut être plus ancien que celui du widget. Vérifier
  // une fois un budget absent, puis ouvrir la saisie seulement sur la bonne page.
  const [verifie, setVerifie] = useState<DemandeOrganiser>()
  const cible = demande && cibleBudgetWidget(demande, tous.etat, vu, verifie === demande)
  const saisie = useRef(ajout)
  saisie.current = ajout
  useLayoutEffect(() => {
    if (!demande) return
    if (!actif) { onPris?.(); return }
    if (cible === 'attente') return
    if (cible === 'relire') {
      let ici = true
      void tous.relire().then(() => { if (ici) setVerifie(demande) })
      return () => { ici = false }
    }
    if (cible === 'indisponible') {
      onPris?.()
      toast('Ce budget n’est pas disponible pour le moment.', 'err')
      return
    }
    if (cible === 'changer') { voir(demande.budget ?? null); return }
    if (!demande.noter) { onPris?.(); return }
    const t = window.setTimeout(() => {
      onPris?.()
      if (document.hidden) return
      if (demande.noter === 'photo') saisie.current.ticket()
      else saisie.current.main()
    }, 380)
    return () => window.clearTimeout(t)
  }, [demande, actif, cible, cleVue]) // eslint-disable-line react-hooks/exhaustive-deps
  const retraits = useRetraits(), responsable = state.me.role === 'responsable'
  const [mois, setMois] = useState(() => todayKey().slice(0, 7)), [filtre, setFiltre] = useState<Poste | null>(null)
  const [ouverte, setOuverte] = useState<string | null>(null), /** ce qui est déplié dans la carte : le montant, ou qui le voit */ [volet, setVolet] = useState<'montant' | 'qui' | null>(null), [exporte, setExporte] = useState(false), [bande, setBande] = useState(false)
  /** ce que montre la carte, sous le total : les dépenses, où va l'argent, ou les mois d'un budget « en tout » */
  const [vue, setVue] = useState<Vue>('depenses')
  // les bâtons s'ouvrent en entier, et les dépenses d'une catégorie se voient dessous : la page monte jusqu'aux onglets
  const debutSuite = useRef<HTMLSpanElement>(null), monter = () => window.setTimeout(() => montrerDans(debutSuite.current, 'start'), 60)
  /** « Toutes les dépenses » : tout, ou ce mois-ci et cette catégorie */
  const [toutes, setToutes] = useState<{ p: Bornes | null; poste?: Poste | null; mois?: string; ecrire?: boolean } | null>(null)
  // celle qu'on vient de noter s'éclaire dans la liste
  const [neuve, setNeuve] = useState<string | null>(null), noteId = ajout.note?.id
  useEffect(() => { if (!noteId) return; setNeuve(noteId); const t = window.setTimeout(() => setNeuve(null), 2200); return () => window.clearTimeout(t) }, [ajout.note, noteId])
  const fiche = b.etat?.depenses.find((d) => d.id === ouverte)
  const budget = b.etat?.budget ?? null
  const courant = todayKey().slice(0, 7), loin = moisPlus(courant, -MOIS_MAX)
  // rien de récent : on regarde plus loin (sinon, revenue après trois mois, elle verrait une page vide)
  const recent = !b.etat || (!env?.range && b.etat.depenses.some((d) => d.jour < `${courant}-01`))
  useEffect(() => { if (!recent) tous.voirMois(loin) }, [recent, dans]) // eslint-disable-line react-hooks/exhaustive-deps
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
    {fiche && <DepenseSheet b={tous} dans={dans} depense={fiche} onRembourser={() => { setOuverte(null); window.setTimeout(() => ajout.rembourser(fiche), 260) }} onClose={() => setOuverte(null)} onNote={(d) => { setOuverte(null); suivre(d) }} />}
    {exporte && <ExporterBudget b={tous} dans={dans} mois={budget && !tout ? mois : undefined} p={tout ? null : undefined} onClose={() => setExporte(false)} />}
    {sheet === 'ranges' ? <BudgetsRanges b={tous} onVoir={voir} onClose={() => setSheet(null)} /> : sheet && <BudgetSheet b={tous} id={sheet.id} onGarde={voir} onClose={() => setSheet(null)} />}
  </>
  const rangee = <RangeeBudgets b={tous} vu={dans} onVoir={voir} onNouveau={() => setSheet({ id: null })} onRanges={() => setSheet('ranges')} />
  if (!env && !depenses.length && !(budget && (budget.repere || mois !== todayKey().slice(0, 7)))) return (
    <div className="flex flex-col gap-4 px-4 pb-6">
      {rangee}
      <div className="budget-carte flex flex-col items-stretch px-5 pb-5 pt-4 text-center">
        <img src="./art/mochi-photo.webp" alt="" width={112} height={112} className="budget-mochi flotte-doux mx-auto mb-2" draggable={false} />
        <Accueil />
        {!tous.etat?.ouvert && responsable && autresComptes(state.members, moi).length > 0 && <p className="budget-dit -mt-1.5 mb-4 text-balance"><Lock size={14} strokeWidth={2.6} className="-mt-0.5 mr-1.5 inline" aria-hidden="true" /><span>Personne d’autre ne le voit, tant que tu ne le partages pas.</span></p>}
        <Ajouter ajout={ajout} explique />
      </div>
      {feuilles}
    </div>
  )
  // (« en tout » : le mois vide les prend tous)
  const periode = tout ? '' : mois, total = totalDuMois(comptees, periode), postes = budget ? parPoste(comptees, periode) : []
  // ce qu'on s'est donné : le mois en cours seulement
  const actuel = tout || mois === courant, donne = actuel && !env?.range ? budget?.repere ?? null : null, reste = donne ? donne - total : 0, allure = donne && !tout && reste > 0 ? rythme(reste, todayKey()) : null
  // (sans le budget, on ne voit que les siennes : pas de mois ni de total, qui feraient croire à celui de la maison)
  const vues = (budget ? duMois(depenses, periode) : depenses).filter((d) => !filtre || partDe(d, filtre) !== 0)
  // déjà comptées, mais pas encore passées (le loyer du 26, remis dès le 1er) : à part, sous les autres
  const prevues = actuel ? vues.filter((d) => d.jour > todayKey()).reverse() : [], passees = vues.filter((d) => !prevues.includes(d))
  const lignes = passees.length > 7 ? passees.slice(0, 6) : passees
  const duPoste = filtre && !tout ? duMois(comptees, moisPlus(mois, -1)).reduce((s, d) => s + (d.prive ? 0 : partDe(d, filtre)), 0) : 0, lesMiennes = duMois(comptees, courant).reduce((s, d) => s + d.total, 0)
  /** `article` : c'est lui qui a répondu à la recherche ; on lit son prix, pas celui du ticket. `dehors` : dans « Toutes les dépenses » */
  const ligne = (d: Depense, { article, poste = filtre, dehors = false }: { article?: ArticleTicket; poste?: Poste | null; dehors?: boolean } = {}) => {
    const montre = article ? article.p : poste ? partDe(d, poste) : d.total
    const r = retraits.get(cleDepense(d.id))
    if (r) return <Repli key={d.id} retire={r.cle} ferme={r.phase === 'part'} className="budget-ligne"><LigneRetiree nom={d.ou || posteDe(d.poste).nom} retrait={r} className="min-h-[68px] py-2 pl-4 pr-3" /></Repli>
    return (
      <button key={d.id} type="button" data-retire={!!toutes === dehors ? cleDepense(d.id) : undefined} onClick={() => (tap(), setOuverte(d.id))} className={`budget-ligne presse-ligne flex min-h-[68px] w-full items-center gap-3 px-3.5 py-2 text-left ${neuve === d.id ? 'ligne-arrive' : ''}`}>
        <span className="relative shrink-0"><ImagePoste poste={d.poste} taille={40} />{d.prive && <span className="absolute -bottom-1 -right-1.5 grid h-[19px] w-[19px] place-items-center rounded-full bg-[#eceaf3] text-[#57506b] shadow-[0_0_0_2px_#fff]" role="img" aria-label="Moi uniquement"><Lock size={11} strokeWidth={2.8} /></span>}{auteurDe(d) && <span className="absolute -bottom-1 -right-1.5 rounded-full shadow-[0_0_0_2px_#fff]" role="img" aria-label={`Ajouté par ${auteurDe(d)!.display_name}`}><Avatar m={auteurDe(d)!} size={19} /></span>}</span>
        <span className="min-w-0 flex-1"><span className="block wrap-break-word text-corps font-semibold leading-snug">{d.ou || posteDe(d.poste).nom}</span><span className="budget-dit block truncate">{jourDit(d.jour)}{article ? ` · ${article.q ? `${article.q} × ` : ''}${nomArticle(article.n)}` : d.total < 0 ? ' · remboursé' : d.mensuel ? ' · chaque mois' : repartie(d) ? ` · ${repartie(d)}` : ''}</span></span>
        <span className={`shrink-0 text-right text-corps font-bold tabular-nums ${d.prive ? 'text-brume' : d.total < 0 ? 'text-vert-fonce' : ''}`}>{euroSigne(montre)}{montre !== d.total && <span className="budget-dit block">sur {euro(d.total)}</span>}</span>
      </button>
    )
  }
  const voient = quiVoit(b, state.members, moi), autres = autresComptes(state.members, moi)
  const auteurDe = (d: Depense) => (d.par && d.par !== moi ? state.members.find((m) => m.id === d.par) : undefined)
  const moisNotes = new Set(comptees.filter((d) => !d.prive).map((d) => d.jour.slice(0, 7))).size
  const moisVus = depenses.map((d) => d.jour.slice(0, 7)), plusieursMois = moisVus.some((m) => m !== courant) || mois !== courant
  // Une seule carte (Elisa, 28 déc. : « on a les dépenses en bas, on peut fusionner avec le haut ? ») : le total, ajouter, puis les dépenses
  // juste dessous ; « Catégories » les remplace sur place. Une catégorie touchée déplie ses dépenses sous les bâtons.
  const lesVues: { key: Vue; label: string }[] = budget ? [{ key: 'depenses', label: 'Dépenses' }, ...(postes.length ? [{ key: 'postes' as const, label: 'Catégories' }] : []), ...(tout && moisNotes > 1 ? [{ key: 'mois' as const, label: 'Mois' }] : [])] : []
  const montree = lesVues.some((v) => v.key === vue) ? vue : 'depenses'
  const liste = montree === 'depenses' || (montree === 'postes' && !!filtre)
  const chercher = depenses.length > 4 && <button type="button" aria-label="Chercher une dépense" onClick={() => { tap(); setToutes({ p: null, mois: budget && !tout ? mois : undefined, ecrire: true }) }} className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#f5f0ff] text-teinte-fonce"><Search size={19} strokeWidth={2.5} aria-hidden="true" /></button>
  const pied = 'budget-ligne presse-ligne flex min-h-[52px] min-w-0 flex-1 items-center justify-center gap-1.5 px-2 text-sous font-bold text-teinte-fonce'
  const suite = (!env || depenses.length > 0) && <>
    <span ref={debutSuite} className="relative -top-13 block h-0" aria-hidden="true" />
    <div className="mt-4 flex min-h-11 items-center gap-2">
      {lesVues.length > 1 ? <div className="min-w-0 flex-1"><Segments value={montree} onChange={(v) => { setVue(v); setFiltre(null); if (v !== 'depenses') monter() }} options={lesVues} /></div>
        : <h3 className="min-w-0 flex-1 font-rond text-corps font-bold">{budget ? 'Dépenses' : 'Tes dépenses'}</h3>}
      {chercher}
    </div>
    {montree !== 'depenses' && <div key={montree} className="anim-fondu mt-3">
      {montree === 'postes' ? <Batons nom="Les catégories" on={filtre} onChoisir={(k) => (select(), setFiltre(filtre === k ? null : (k as Poste)), monter())} l={postes.map((p) => ({ cle: p.k, nom: p.nom, v: p.total, dit: p.total < 0 ? euroSigne(p.total, true) : prixBarre(p.total), image: <ImagePoste poste={p.k} taille={38} className="mt-2" /> }))} />
        : <BatonsMois depenses={comptees} onMois={(m) => (tap(), setToutes({ p: duMoisAuMois(m) }))} />}
    </div>}
    {/* une catégorie choisie : le mois d'avant à côté, sans avoir à le retenir */}
    {montree === 'postes' && filtre && <div className="anim-fondu mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-3">
      <h3><button type="button" onClick={() => (select(), setFiltre(null))} aria-label={`${posteDe(filtre).nom}. Tout reprendre`} className="presse budget-choix-on flex min-h-11 items-center gap-2 rounded-full pl-4 pr-3 text-corps font-bold text-teinte-fonce">{posteDe(filtre).nom} <X size={16} strokeWidth={2.8} aria-hidden="true" /></button></h3>
      {duPoste ? <p className="budget-dit">{euro(duPoste, true)} en {moisDit(moisPlus(mois, -1)).toLowerCase()}</p> : null}
    </div>}
    {liste && <div key={filtre ?? 'tout'} className="budget-liste anim-fondu -mx-4 mt-2">
      {!passees.length && <MochiVide petit pose="note" texte={<>Rien de noté{tout ? ' pour l’instant' : mois === courant ? ' ce mois-ci' : ` en ${moisDit(mois).toLowerCase()}`}.</>} />}
      {lignes.map((d) => ligne(d))}
      {prevues.length > 0 && <><h3 className="budget-ligne px-4 pb-1 pt-4 font-rond text-corps font-bold">{tout ? 'À venir' : 'À venir ce mois-ci'}</h3>{prevues.map((d) => ligne(d))}</>}
    </div>}
    {(liste ? passees.length > lignes.length || comptees.length > 0 : false) && <div className="-mx-4 flex">
      {passees.length > lignes.length && <button type="button" onClick={() => (tap(), setToutes({ p: budget && !tout ? duMoisAuMois(mois) : null, poste: filtre, mois: budget && !tout ? mois : undefined }))} className={pied}>Tout voir · {passees.length} <ChevronRight size={16} strokeWidth={2.6} aria-hidden="true" /></button>}
      {comptees.length > 0 && !filtre && <button type="button" onClick={() => (tap(), setExporte(true))} className={pied}><FileDown size={17} strokeWidth={2.4} aria-hidden="true" /> <span>Exporter</span></button>}
    </div>}
  </>
  const partage = budget && autres.length > 0
  return (
    <div className="flex flex-col gap-4 px-4 pb-6">
      {rangee}
      {budget ? (
        <section className={`budget-carte overflow-hidden px-4 pt-2 ${suite && liste ? '' : 'pb-4'}`}>
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
            {tout ? <h2 className="min-w-0 wrap-break-word font-rond text-corps font-bold">{env!.nom}</h2> : plusieursMois ? <button type="button" aria-expanded={bande} aria-label={`${moisDit(mois)}. Voir les autres mois`} onClick={() => { select(); setBande(!bande); b.voirMois(loin) }} className="presse flex min-h-11 items-center gap-1.5 pr-1 font-rond text-corps font-bold">{moisDit(mois)} <ChevronDown size={18} strokeWidth={2.6} className={`text-teinte-fonce transition-transform duration-300 ${bande ? 'rotate-180' : ''}`} aria-hidden="true" /></button>
              : <h2 className="font-rond text-corps font-bold">{moisDit(mois)}</h2>}
            <span className="ml-auto flex min-w-0 items-center gap-0.5">
              {partage && <QuiLeVoit key={`qui${dans}`} b={b} ouvert={volet === 'qui'} onOuvrir={() => (select(), setVolet(volet === 'qui' ? null : 'qui'))} />}
              {env && <button type="button" aria-label={`Changer « ${env.nom} »`} onClick={() => (tap(), setSheet({ id: env.id }))} className="presse -mr-1.5 grid h-11 w-10 shrink-0 place-items-center text-teinte-fonce"><MoreHorizontal size={22} strokeWidth={2.4} aria-hidden="true" /></button>}
            </span>
          </div>
          {partage && <Etage ouvert={volet === 'qui'}><ChoisirQui key={`choix${dans}`} b={b} /></Etage>}
          <Etage ouvert={bande} deborde={16}><BandeMois depenses={comptees} mois={mois} onChoisir={(m) => { select(); setMois(m); setFiltre(null); window.setTimeout(() => setBande(false), 220) }} /></Etage>
          <p className="budget-dit mt-1">{donne ? (reste < 0 ? 'De plus que prévu' : 'Il reste') : !tout && mois > courant ? 'Déjà noté' : 'Dépensé'}</p>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <Montant key={`${dans}${periode}${donne ? Math.sign(reste) : ''}`} c={donne ? Math.abs(reste) : total} className="font-rond text-[46px] font-extrabold leading-[1.08] tracking-[-0.035em] tabular-nums" />
            {allure && <span className="budget-dit">soit {euro(allure.c, true)} par {allure.par}</span>}
          </div>
          {donne && (
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#e7def8]" aria-hidden="true">
              <span className="block h-full rounded-full bg-[#a07fe4] transition-[width] duration-700" style={{ width: `${Math.min(100, Math.max(0, (total / donne) * 100))}%` }} />
            </div>
          )}
          {/* (dit tel quel, sans rouge ni alerte : au magasin, on ne fait pas la soustraction) */}
          {env?.range && <p className="budget-dit mt-1">{budget.repere && !env.mensuel ? `Sur les ${euro(budget.repere, true)} prévus. ` : ''}Rangé le {new Date(env.range).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.</p>}
          {actuel && !env?.range && (
            <>
              <button type="button" aria-expanded={volet === 'montant'} onClick={() => (select(), setVolet(volet === 'montant' ? null : 'montant'))} aria-label={donne ? `${euro(total)} dépensés sur ${euro(donne, true)}. Changer le montant` : undefined} className="presse budget-dit flex min-h-11 w-full items-center gap-2 text-left">
                <span className={donne ? '' : 'font-semibold text-teinte-fonce'}>{donne ? <><b className="font-bold text-encre">{euro(total, true)}</b> {prevues.length ? 'sur' : 'dépensés sur'} {euro(donne, donne % 100 === 0)}{prevues.length > 0 && !tout && ` d’ici le ${finDuMois(mois).slice(8)}`}</> : tout ? 'Fixer un montant' : 'Fixer un budget pour le mois'}</span><PenLine size={16} strokeWidth={2.4} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
              </button>
              <Etage ouvert={volet === 'montant'} deborde={4}><ReglerMontant key={`${dans}`} b={b} env={env} mois={mois} onFini={() => setVolet(null)} /></Etage>
            </>
          )}
          {!tout && mois > courant && <p className="budget-dit mt-1">Tes dépenses « chaque mois » s’ajouteront au début du mois.</p>}
          {env?.range ? <Btn kind="teinte" className="mt-4" onClick={() => { success(); void tous.rangerEnveloppe(env.id, false).then((ok) => ok || toast('Pas enregistré. Vérifie ta connexion et réessaie.', 'err')) }}><ArchiveRestore size={19} strokeWidth={2.4} aria-hidden="true" /> Ressortir ce budget</Btn>
            : env && !depenses.length ? <div className="mt-3 border-t border-[rgba(150,122,235,0.14)] pt-5 text-center"><Accueil /><Ajouter ajout={ajout} explique /></div>
            : <Ajouter ajout={ajout} explique={false} />}
          {suite}
        </section>
      ) : (
        <section className="budget-carte overflow-hidden px-4 pt-3.5">
          {lesMiennes > 0 && <><p className="budget-dit">Ce mois-ci</p><Montant c={lesMiennes} exact={lesMiennes < 10000} className="block font-rond text-[40px] font-extrabold leading-[1.1] tracking-[-0.035em] tabular-nums" /></>}
          <p className="budget-dit mt-1 text-balance">{b.etat.ouvert ? (voient.length ? `${listeDeNoms(voient.map((m) => m.display_name))} ${voient.length > 1 ? 'suivent' : 'suit'} le budget de la maison.` : 'Tu vois ici ce que tu ajoutes.') : responsable ? 'Rien que pour toi. Le budget de la maison s’ouvre avec ta première dépense commune.' : 'Tu vois ici ce que tu ajoutes. Le budget de la maison n’est pas encore ouvert.'}</p>
          <Ajouter ajout={ajout} explique={false} />
          {suite}
        </section>
      )}
      <p role="status" className="sr-only">{ajout.note ? `${euro(ajout.note.total)} noté.${budget ? `${tout ? ` Total : ${euro(total, true)}.` : ` Total de ${moisDit(mois).toLowerCase()} : ${euro(total, true)}.`}${donne ? (reste < 0 ? ` ${euro(-reste, true)} de plus que prévu.` : ` Il reste ${euro(reste, true)}.`) : ''}` : ''}` : ''}</p>
      {toutes && <ToutesDepenses b={tous} dans={dans} depart={toutes} depenses={depenses} partie={(d) => retraits.has(cleDepense(d.id))} membres={state.members} ligne={(d, v) => ligne(d, { ...v, dehors: true })} onClose={() => setToutes(null)} />}
      {feuilles}
    </div>
  )
}

/** Les mois côte à côte (l'avis du designer, 26 déc.) : on compare d'un coup d'œil, on touche celui qu'on veut revoir. */
function BandeMois({ depenses, mois, onChoisir }: { depenses: readonly Depense[]; mois: string; onChoisir: (m: string) => void }) {
  const courant = todayKey().slice(0, 7), vus = depenses.map((d) => d.jour.slice(0, 7)), boite = useRef<HTMLDivElement>(null)
  const tries = [...vus, mois, courant].sort(), premier = tries[0], dernier = tries[tries.length - 1]
  const l: string[] = []
  for (let m = premier; m <= dernier; m = moisPlus(m, 1)) l.push(m)
  const t = l.map((m) => totalDuMois(depenses, m)), haut = Math.max(1, ...t), ans = premier.slice(0, 4) !== dernier.slice(0, 4)
  // le mois regardé est en vue, même quand les plus anciens arrivent
  useLayoutEffect(() => { const b = boite.current, x = b?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (b && x) b.scrollLeft = x.offsetLeft - (b.clientWidth - x.offsetWidth) / 2 }, [l.length])
  return (
    <div ref={boite} className="budget-mois no-bar relative -mx-4 flex overflow-x-auto px-3 pb-2 pt-1" role="group" aria-label="Les mois">
      {l.map((m, i) => {
        const on = m === mois
        return (
          <button key={m} type="button" aria-pressed={on} aria-label={`${moisDit(m)}, ${euro(t[i], true)}`} onClick={() => onChoisir(m)} className="presse flex w-[62px] shrink-0 flex-col items-center">
            <span className={`text-[13px] tabular-nums leading-[18px] ${on ? 'font-bold' : 'font-medium text-brume'}`}>{prixBarre(t[i])}</span>
            <span className="mt-1 flex h-[44px] w-[34px] items-end"><span className="budget-barre w-full rounded-[7px] transition-colors duration-300" style={{ height: `${Math.max(4, (Math.max(0, t[i]) / haut) * 44)}px`, background: on ? '#a07fe4' : '#e7def8' }} /></span>
            <span className={`mt-1.5 text-[13px] leading-[18px] ${on ? 'font-bold text-teinte-fonce' : 'font-semibold'}`}>{new Date(`${m}-15T12:00`).toLocaleDateString('fr-FR', { month: 'short' })}</span>
            {ans && <span className="text-[13px] leading-[16px] text-brume">{i === 0 || m.endsWith('-01') ? m.slice(0, 4) : '\u00a0'}</span>}
          </button>
        )
      })}
    </div>
  )
}

/** « Courses, Enfants » : un ticket réparti. */
const repartie = (d: Pick<SaisieDepense, 'total' | 'poste' | 'articles'>) => { const p = parts(d); return p.length > 2 ? `${p.length} catégories` : p.length > 1 ? p.map((x) => posteDe(x.k).nom).join(', ') : '' }

type Baton = { cle: string; /** sous le bâton */ nom: string; /** dit en entier à VoiceOver */ entier?: string; v: number; dit: string; image?: ReactNode; sous?: string }
/** Des bâtons debout, posés sur une ligne (Elisa, 27 déc. : « je préfère en bâton vers le haut, et pareil sur l'onglet budget ») : le montant
 *  dessus, l'image et le nom dessous. Jusqu'à cinq, ils se partagent la carte ; au-delà, le suivant dépasse un peu et dit que ça glisse. */
function Batons({ l, on, nom, onChoisir, versLe }: { l: Baton[]; on: string | null; nom: string; onChoisir: (cle: string) => void; /** celui qu'on veut voir en arrivant */ versLe?: string | null }) {
  const boite = useRef<HTMLDivElement>(null), plus = Math.max(1, ...l.map((x) => x.v)), glisse = l.length > 5
  useLayoutEffect(() => { const b = boite.current, x = versLe && b?.querySelector<HTMLElement>(`[data-cle="${versLe}"]`); if (b && x) b.scrollLeft = x.offsetLeft - (b.clientWidth - x.offsetWidth) / 2 }, [versLe, l.length])
  return (
    <div ref={boite} className={`budget-batons no-bar relative -mx-4 flex overflow-x-auto px-3 ${glisse ? 'budget-batons-glisse' : 'budget-batons-peu'}`} role="group" aria-label={nom}>
      {l.map((x, i) => (
        <button key={x.cle} type="button" data-cle={x.cle} aria-pressed={on === x.cle} aria-label={`${x.entier ?? x.nom}, ${euro(x.v, true)}`} onClick={() => onChoisir(x.cle)} className="budget-baton presse flex min-w-max flex-col items-center" style={{ flex: glisse ? '0 0 max(64px, calc((100% - 12px) / 5.35))' : '1 0 0', maxWidth: glisse ? undefined : 104 }}>
          <span className="flex h-[152px] w-full flex-col items-center justify-end">
            <span className={`mb-1.5 whitespace-nowrap text-[14.5px] leading-[18px] tabular-nums ${on && on !== x.cle ? 'font-semibold text-brume' : 'font-bold'}`}>{x.dit}</span>
            <span className="budget-baton-barre" style={{ height: x.v > 0 ? Math.max(4, (x.v / plus) * 122) : 0, animationDelay: `${Math.min(i, 7) * 45}ms`, background: on && on !== x.cle ? '#ddd0f6' : '#a07fe4' }} />
          </span>
          <span className="budget-baton-sol" aria-hidden="true" />
          {x.image}
          <span className={`budget-dit poste-nom mt-1 whitespace-nowrap px-[3px] ${on === x.cle ? 'font-bold! text-teinte-fonce!' : 'font-semibold!'}`}>{x.nom}</span>
          {x.sous && <span className="text-[13px] leading-[16px] text-brume">{x.sous}</span>}
        </button>
      ))}
    </div>
  )
}
/** Les mois d'un budget « en tout » (des vacances payées en trois fois) : on en touche un, ses dépenses s'ouvrent. */
function BatonsMois({ depenses, onMois }: { depenses: readonly Depense[]; onMois: (m: string) => void }) {
  const notes = depenses.filter((d) => !d.prive).map((d) => d.jour.slice(0, 7)).sort(), tous = moisSuivis(notes[0], notes[notes.length - 1]), ans = new Set(tous.map((m) => m.slice(0, 4))).size > 1
  return <Batons nom="Les mois" on={null} versLe={tous[tous.length - 1]} onChoisir={onMois} l={tous.map((m) => { const v = totalDuMois(depenses, m); return { cle: m, nom: new Date(`${m}-15T12:00`).toLocaleDateString('fr-FR', { month: 'short' }), entier: moisDit(m), v, dit: v < 0 ? euroSigne(v, true) : prixBarre(v), sous: ans ? m.slice(0, 4) : undefined } })} />
}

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
        : <><Btn kind="teinte" onClick={ajout.ticket}><Camera size={19} strokeWidth={2.4} aria-hidden="true" /> Ajouter le ticket</Btn><button type="button" onClick={ajout.main} className="presse flex min-h-11 w-full items-center justify-center text-note font-semibold text-teinte-fonce">Noter le total</button></>}
      {ajout.feuille}
    </div>
  )
}

// ───── Une dépense : le ticket lu, écrite à la main, ou rouverte ─────

/** Le total en grand, tout se corrige en touchant ; « Noter 84,20 € » fait relire le montant. */
function DepenseSheet({ b, dans, depense, depart, onClose, onNote, onReprendre, onFichiers, onRembourser }: {
  /** tous les budgets ; `dans` : celui qu'on regarde */ b: BudgetVivant; dans: string | null; depense?: Depense; depart?: Depart; onClose: () => void; onNote: (d: SaisieDepense) => void; onReprendre?: () => void; onFichiers?: (l: File[], photo?: boolean) => void; onRembourser?: () => void
}) {
  const { state, run, toast } = useHome()
  const moi = state.me.id, depenses = b.etat?.depenses ?? [], responsable = state.me.role === 'responsable'
  const lu = depart?.lu, lit = depart?.etat === 'lit', photo = !!depart && depart.etat !== 'main'
  const de = depart?.rembourse
  const posteDuDepart = (): Poste => depense?.poste ?? (lu ? posteHabituel(lu.ou, depenses) ?? lu.poste : de?.poste ?? 'autres')
  const partir = () => ({
    /** la monnaie du ticket ; le montant tapé est dans celle-là, et la dépense se note dans celle de la maison */ dev: lu?.devise || devise(),
    /** le budget où elle compte */ enveloppe: (depense ? depense.enveloppe : de ? de.enveloppe : dans) ?? null,
    /** « Un remboursement » : il se retire du total */ rembourse: depense ? depense.total < 0 : !!de || (lu?.total ?? 0) < 0,
    ou: depense?.ou ?? lu?.ou ?? de?.ou ?? '', jour: depense?.jour ?? lu?.jour ?? (photo ? '' : todayKey()), texte: depense ? ecrireMontant(Math.abs(depense.total)) : lu?.total ? ecrireChamp(Math.abs(lu.total), lu.devise || devise()) : de ? ecrireMontant(de.total) : '',
    poste: posteDuDepart(), articles: (depense?.articles ?? (lu ? rangerArticles(chezNous(lu), posteDuDepart(), depenses) : [])) as ArticleTicket[], prive: depense?.prive ?? de?.prive ?? false, mensuel: depense?.mensuel ?? false,
  })
  const [f, setF] = useState(partir)
  const vuIci = dansBudget(b, f.enveloppe), budget = vuIci.etat?.budget ?? null, source = depense ? dansBudget(b, depense.enveloppe ?? null).etat?.budget ?? null : null
  const [id] = useState(() => depense?.id ?? uid())
  const [volet, setVolet] = useState<'poste' | 'budget' | null>(null), [date, setDate] = useState(false), [grand, setGrand] = useState(false), [repartir, setRepartir] = useState(false)
  const [payeEn, setPayeEn] = useState(false), [cocher, setCocher] = useState(true), [doublon, setDoublon] = useState<Depense | null>(null), [occupe, setOccupe] = useState(false)
  /** le poste choisi à la main n'est plus deviné ; le total retouché n'est plus à vérifier */
  const touche = useRef({ poste: !!depense || !!de, autre: false }), [corrige, setCorrige] = useState(false)
  // écrite à la main : le clavier des chiffres est là dès l'ouverture
  const champ = useFocusPose<HTMLInputElement>(depart?.etat === 'main'), postes = useRef<HTMLDivElement>(null), budgets = useRef<HTMLDivElement>(null)
  const montantLu = lirePrix(f.texte, f.dev), ailleurs = f.dev !== devise(), ici = montantLu && convertir(montantLu, f.dev), total = ici && (f.rembourse ? -ici : ici)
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
    setF((v) => ({ ...neuf, prive: v.prive, enveloppe: v.enveloppe }))
    setCorrige(false)
    setVolet(null)
    touche.current = { poste: false, autre: false }
    setDoublon(lu?.total && neuf.jour ? dejaNote({ id, total: convertir(lu.total, neuf.dev), jour: neuf.jour, enveloppe: f.enveloppe }, depenses) ?? null : null)
    if (depart.etat === 'lu') (lu?.total ? success : choc)()
  }, [depart]) // eslint-disable-line react-hooks/exhaustive-deps
  const surListe: ListItem[] = lus.length && !depense && !f.prive ? state.items.filter((i) => i.kind === 'course' && !i.done && !i.id.startsWith('attente-') && surLeTicket(i.title, lus) >= 0) : []
  const zeroLu = depart?.etat === 'lu' && lu?.total === 0 && !corrige
  const illisible = depart?.etat === 'lu' && !total && !corrige && !zeroLu, doute = depart?.etat === 'lu' && !!total && !lu?.sur && !corrige
  const change = !!depense && !!total && (depense.ou !== f.ou.trim() || depense.total !== total || depense.jour !== f.jour || depense.poste !== f.poste || depense.prive !== f.prive || (depense.enveloppe ?? null) !== f.enveloppe || depense.mensuel !== f.mensuel || JSON.stringify(depense.articles) !== JSON.stringify(articles))
  // (ce qui revient chaque mois va dans une seule catégorie : une répartition ne se remettrait pas)
  const mensualiser = (mensuel: boolean) => (select(), changer({ mensuel, ...(mensuel ? { articles: f.articles.filter((a) => a.n !== PART) } : {}) }))
  const auteur = !depense || depense.par === moi
  const voient = quiVoit(vuIci, state.members, moi)
  // plusieurs budgets : on dit lequel (la changer de budget, c'est l'enlever du premier : le même droit que la retirer)
  const possibles = (b.etat?.autres ?? []).filter((x) => !x.range || x.id === depense?.enveloppe), leBudget = possibles.find((x) => x.id === f.enveloppe), choixBudget = possibles.length > 0 && (!depense || peutRetirer(depense, !!source?.regle, moi))
  // l'interrupteur n'apparaît que s'il veut dire quelque chose : quelqu'un d'autre verrait cette dépense, ou c'est une surprise
  const verront = voient.filter((m) => m.id !== moi), plusTard = !budget && !responsable
  const choixVisible = auteur && (f.prive || verront.length > 0 || (autresComptes(state.members, moi).length > 0 && (plusTard || f.poste === 'cadeaux')))
  const noter = async () => {
    if (!total || !f.jour || occupe) return
    const d = { id, ou: f.ou.trim(), total, jour: f.jour, poste: f.poste, articles, prive: f.prive, mensuel: f.mensuel, enveloppe: f.enveloppe }
    const deja = depense || touche.current.autre ? null : dejaNote(d, depenses)
    if (deja) return void (await clavierRange(), setDoublon(deja))
    setOccupe(true)
    // (la feuille ne se ferme qu'une fois la dépense enregistrée : dans un magasin sans réseau, le ticket lu n'est pas perdu)
    if (!(await b.noter(d))) return void (setOccupe(false), toast('Pas enregistré. Vérifie ta connexion et réessaie.', 'err'))
    success()
    if (cocher && surListe.length) {
      const ids = new Set(surListe.map((i) => i.id))
      void run(async (a) => { for (const i of surListe) await a.toggleItem(i, moi) }, undefined, (s) => ({ ...s, items: s.items.map((x) => (ids.has(x.id) ? { ...x, done: true, done_by: moi } : x)) }))
    }
    onNote(d)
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
  /** Payé en livres : le ticket se relit dans cette monnaie (« 12 500 » n'est un total qu'en francs CFA) ; un montant retouché reste. */
  const payerEn = (dev: string) => {
    const relu = depart?.mots?.length ? lireTicket(depart.mots, todayKey(), langue(), devise(), dev) : null, n = relu?.total ? Math.abs(relu.total) : montantLu
    if (relu?.sur) setCorrige(true)
    changer({ dev, texte: corrige || !relu?.total ? (montantLu ? ecrireChamp(sansCentimes(dev) ? Math.round(n! / 100) * 100 : n!, dev) : '') : ecrireChamp(n!, dev), ...(relu?.articles.length ? { articles: rangerArticles(chezNous({ ...relu, devise: dev }), f.poste, depenses) } : {}) })
  }
  const quiter = async () => {
    // un ticket lu ou un montant écrit ne se perd pas d'un glissement
    if (depense ? !change : !total || lit) return onClose()
    if (await (depense ? quitterQuandMeme('Tu n’as pas enregistré', 'Tes changements ne seront pas gardés.', 'Quitter sans enregistrer') : quitterQuandMeme('Ce n’est pas encore noté', `${euro(Math.abs(total!))} ne ${f.rembourse ? 'se retirera pas du' : 'sera pas dans le'} budget.`, 'Quitter sans noter'))) onClose()
  }
  const papier = lu?.papier ?? (depart?.facture && !lu ? 'facture' : 'ticket'), facture = papier !== 'ticket'
  const titre = lit ? 'Une dépense' : photo && !lu ? 'Ton justificatif' : photo ? { ticket: 'Ton ticket', facture: 'Ta facture', avoir: 'Un remboursement', devis: 'Un devis' }[papier] : f.rembourse ? 'Un remboursement' : 'Une dépense'
  if (doublon) return (
    <Sheet title={titre} onClose={onClose} footer={<><Btn onClick={() => (tap(), onClose())}>{facture ? 'Ne pas la remettre' : 'Ne pas le remettre'}</Btn><Btn kind="teinte" className="mt-2" onClick={() => (tap(), (touche.current.autre = true), setDoublon(null))}>{photo && !facture ? 'C’est un autre ticket' : facture ? 'C’est une autre facture' : 'C’est une autre dépense'}</Btn></>}>
      <div className="flex flex-col items-center pb-2 pt-1 text-center">
        {depart?.vue ? <Papier vue={depart.vue} /> : <ImagePoste poste={doublon.poste} taille={84} />}
        <h2 className="mt-5 font-rond text-titre2">{doublon.par === moi ? `Tu l’as déjà noté${facture ? 'e' : ''}` : `Déjà noté${facture ? 'e' : ''} par ${state.members.find((m) => m.id === doublon.par)?.display_name ?? 'quelqu’un'}`}</h2>
        <p className="mt-1.5 text-sous text-brume">{[doublon.ou, jourDit(doublon.jour).toLowerCase(), euro(doublon.total)].filter(Boolean).join(', ')}</p>
      </div>
    </Sheet>
  )
  if (lit) return (
    <Sheet title={titre} onClose={onClose} footer={<Btn disabled neutreDesactive>Noter</Btn>}>
      <div className="flex flex-col items-center pb-6 pt-8 text-center" role="status">
        <div className="budget-lecture" aria-hidden="true"><i /><i /><i /><i /><i /><b /></div>
        <h2 className="mt-6 font-rond text-titre2">Mochi lit ton justificatif</h2>
        <p className="mt-1.5 text-sous text-brume">Il reste sur ton iPhone.</p>
      </div>
    </Sheet>
  )
  // le magasin tient lieu de titre : il se corrige sur place
  const magasin = photo && <label className="mx-auto flex min-h-11 w-fit max-w-full items-center gap-1.5 pl-[54px] text-corps font-semibold max-[359px]:pl-0"><span className="budget-montant budget-magasin" data-v={f.ou || (facture ? 'De qui' : 'Le magasin')}>{champOu()}</span><PenLine size={15} strokeWidth={2.4} className="shrink-0 text-teinte-fonce" aria-hidden="true" /></label>
  const choixSens = !depense && !photo && <Segments value={f.rembourse ? 'plus' : 'moins'} onChange={(v) => (select(), changer({ rembourse: v === 'plus', ...(v === 'plus' ? { mensuel: false } : {}) }))} options={[{ key: 'moins', label: 'Dépense' }, { key: 'plus', label: <><span className="max-[359px]:hidden">Remboursement</span><span className="hidden max-[359px]:inline">Remboursé</span></> }]} />
  const aVerifier = zeroLu ? 'Total à zéro, rien à noter.' : illisible ? depart?.souci ?? 'Mochi n’arrive pas à lire le total' : doute ? 'Difficile à lire, vérifie le total' : papier === 'devis' ? 'Un devis, pas encore une dépense' : papier === 'avoir' ? 'Un remboursement' : 'Total'
  function champOu() { return (
    <input value={f.ou} maxLength={60} placeholder={photo ? (facture ? 'De qui' : 'Le magasin') : f.rembourse ? 'Ex. : mutuelle, retour' : 'Ex. : cantine, essence'} aria-label={photo ? (facture ? 'De qui vient la facture' : 'Le magasin') : undefined} enterKeyHint="done" autoCapitalize="sentences" onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      onChange={(e) => { const ou = e.target.value; changer({ ou, ...(touche.current.poste ? {} : { poste: posteHabituel(ou, depenses) ?? posteDit(ou) ?? (photo ? f.poste : 'autres') }) }) }}
      className={photo ? '' : 'min-w-0 flex-1 bg-transparent text-right text-corps font-semibold outline-none placeholder:font-normal placeholder:text-pale'} />
  ) }
  // (une nouvelle dépense : on touche « € » pour dire qu'on a payé en livres)
  const leSigne = (cote: boolean) => cote === signeDevant(f.dev) && (depense
    ? <span aria-hidden="true" className={signe(f.dev).length > 1 ? 'whitespace-nowrap text-[0.55em] tracking-normal' : cote ? '-mr-1.5' : ''}>{signe(f.dev)}</span>
    : <button type="button" aria-label={`Payé en ${nomDevise(f.dev)}. Changer de monnaie`} onClick={async (e) => { e.preventDefault(); tap(); await clavierRange(); setPayeEn(true) }} className="presse relative inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap before:absolute before:-inset-x-1 before:-inset-y-2"><span className={signe(f.dev).length > 1 ? 'text-[0.55em] tracking-normal' : ''}>{signe(f.dev)}</span><ChevronDown size={16} strokeWidth={3} className="text-teinte-fonce" aria-hidden="true" /></button>)
  const montant = (
    <>
      <label className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap font-rond text-[38px] font-extrabold leading-tight tracking-[-0.03em] tabular-nums max-[350px]:text-[30px] ${illisible || doute ? 'budget-doute mt-1.5 rounded-[18px] px-3' : ''}`}>
        {leSigne(true)}<span className="budget-montant" data-v={f.texte || chiffres(0, false, f.dev)}><input ref={champ} value={f.texte} onChange={(e) => (setCorrige(true), changer({ texte: taper(e.target.value, f.dev) }))} onFocus={(e) => e.target.select()} onBlur={() => montantLu && changer({ texte: ecrireChamp(montantLu, f.dev) })}
          inputMode="decimal" enterKeyHint="done" placeholder={chiffres(0, false, f.dev)} aria-label="Montant" aria-describedby={photo ? 'budget-total-dit' : undefined} /></span>
        {leSigne(false)}{!!f.texte && !!depense && <PenLine size={17} strokeWidth={2.4} className="ml-1 shrink-0 text-teinte-fonce" aria-hidden="true" />}
      </label>
      {ailleurs && !!ici && <p className="budget-dit anim-fondu">soit {euro(ici)}</p>}
    </>
  )
  return (
    <Sheet title={titre} enTete={choixSens || magasin || undefined} onClose={() => void quiter()} cacherBasAuClavier footer={
      depense ? <>
        {change && <Btn onClick={() => void noter()} disabled={occupe}>Enregistrer</Btn>}
        <Ronds className={change ? 'pt-3 pb-3' : '-mt-2 pb-3.5'} gestes={[
          depense.total > 0 && !change && !!onRembourser && { icone: Undo2, mot: 'On m’a remboursé', onClick: onRembourser },
          peutRetirer(depense, !!source?.regle, moi) && { icone: Trash2, mot: 'Retirer', dit: 'Retirer cette dépense', genre: 'retirer', onClick: () => void retirer() },
        ]} />
        {!peutRetirer(depense, !!source?.regle, moi) && !change && <p className="budget-dit pt-1 text-center">C’est {nomDe(depense.par, state.members)} qui peut la retirer.</p>}
      </> : <Btn onClick={() => void noter()} disabled={occupe} manque={!total ? 'le total' : !f.jour ? 'la date' : null} onManque={() => { if (!total) champ.current?.focus(); else if (!f.jour) setDate(true) }}>{total ? `Noter ${euro(Math.abs(total))}` : 'Noter'}{doute && <span className="sr-only">, total à vérifier</span>}</Btn>
    }>
      {photo ? (
        <div className="flex items-center gap-4">
          <button type="button" aria-label={facture ? 'Voir la facture en grand' : 'Voir le ticket en grand'} disabled={!depart?.vue} onClick={() => (tap(), setGrand(true))} className="presse shrink-0"><Papier vue={depart?.vue ?? null} /></button>
          <div className="min-w-0 flex-1">
            <p id="budget-total-dit" className={zeroLu || illisible || doute || papier === 'devis' ? 'text-balance text-sous font-semibold leading-snug text-peche-fonce' : papier === 'avoir' ? 'text-sous font-semibold leading-snug text-vert-fonce' : 'sr-only'}>{aVerifier}</p>
            <p role="alert" className="sr-only">{lu?.total ? `${facture ? 'Facture lue' : 'Ticket lu'} : ${prix(Math.abs(lu.total), false, lu.devise || devise())}. ${doute || papier === 'devis' ? aVerifier : ''}` : aVerifier}</p>
            {montant}
            {onReprendre && <button type="button" onClick={onReprendre} className="presse flex min-h-11 items-center gap-1.5 text-sous font-semibold text-teinte-fonce"><Camera size={16} strokeWidth={2.4} aria-hidden="true" /> Reprendre</button>}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center pt-1">
          {montant}
          {depense && (depense.par !== moi || depense.modif) && <p className="budget-dit mt-1 text-center">{[depense.par !== moi && `Ajouté par ${depense.par ? nomDe(depense.par, state.members) : 'quelqu’un qui a quitté la maison'}`, depense.modif && `${depense.par !== moi ? 'corrigé' : 'Corrigé'} par ${depense.modif === moi ? 'toi' : nomDe(depense.modif, state.members)}`].filter(Boolean).join(', ')}</p>}
          {onFichiers && !depense && !f.rembourse && !f.texte && <Fichiers onFichiers={onFichiers} className="budget-contour mt-3 min-h-[46px] rounded-full px-5 text-sous font-bold text-teinte-fonce"><FileText size={18} strokeWidth={2.3} aria-hidden="true" /> Importer une photo ou un PDF</Fichiers>}
        </div>
      )}
      <div className="budget-carte mt-4 overflow-hidden">
        {!photo && <label className="budget-ligne flex min-h-[54px] w-full items-center gap-3 px-4"><span className="text-corps text-brume">{lus.length ? 'Où' : 'Quoi'}</span>{champOu()}</label>}
        <Champ nom="Quand" onClick={async () => { tap(); await clavierRange(); setDate(true) }}>{f.jour ? jourDit(f.jour) : 'Choisir une date'}</Champ>
        <Champ nom="Pour" ouvert={volet === 'poste'} onClick={() => { select(); setVolet(volet === 'poste' ? null : 'poste'); if (volet !== 'poste') window.setTimeout(() => montrerDans(postes.current), 360) }}>{morceaux.length > 1 ? <><span className="flex shrink-0 max-[359px]:hidden">{morceaux.slice(0, 3).map((p, i) => <span key={p.k} className={i ? '-ml-1.5' : ''}><ImagePoste poste={p.k} taille={26} /></span>)}</span><span className="truncate">{morceaux.length > 2 ? `${posteDe(morceaux[0].k).nom} +${morceaux.length - 1}` : morceaux.map((x) => posteDe(x.k).nom).join(', ')}</span></> : <><ImagePoste key={morceaux[0]?.k ?? f.poste} className="anim-pop" poste={morceaux[0]?.k ?? f.poste} taille={26} /> {posteDe(morceaux[0]?.k ?? f.poste).nom}</>}</Champ>
        <Etage ouvert={volet === 'poste'}>
          <div ref={postes} className="grid grid-cols-4 gap-1.5 px-3 pb-3 pt-1" role="radiogroup" aria-label="Pour quoi">
            {POSTES.map((p) => (
              <button key={p.k} type="button" role="radio" aria-checked={f.poste === p.k} onClick={() => { select(); touche.current.poste = true; changer({ poste: p.k }); window.setTimeout(() => setVolet(null), 160) }} className={`presse flex min-w-0 flex-col items-center rounded-[16px] px-0.5 pb-2 pt-1.5 ${f.poste === p.k ? 'budget-choix-on' : ''}`}>
                <ImagePoste poste={p.k} taille={38} /><span className="mt-0.5 max-w-full truncate text-[13px] font-semibold text-[#4a4458] max-[359px]:text-[11.5px]">{p.nom}</span>
              </button>
            ))}
            {!f.rembourse && !f.mensuel && !!total && !lus.length && <button type="button" onClick={async () => { tap(); await clavierRange(); setVolet(null); setRepartir(true) }} className="presse col-span-4 min-h-11 text-sous font-semibold text-teinte-fonce">Répartir entre plusieurs</button>}
          </div>
        </Etage>
        {/* les articles, et où va chacun : les couches comptent dans « Enfants », pas dans « Courses » */}
        {lus.length > 0 && (
          <button type="button" onClick={async () => { tap(); await clavierRange(); setRepartir(true) }} className="presse-ligne -mt-1.5 flex min-h-11 w-full items-center justify-end gap-1 px-4 pb-1 text-sous font-semibold text-teinte-fonce">
            {facture ? `Répartir ${lus.length > 1 ? `${lus.length} lignes` : 'cette ligne'}` : combien(lus) > 1 ? `Répartir ${combien(lus)} articles` : 'Répartir 1 article'} <ChevronRight size={16} strokeWidth={2.5} className="shrink-0" aria-hidden="true" />
          </button>
        )}
        {choixBudget && <>
          <Champ nom="Budget" ouvert={volet === 'budget'} onClick={async () => { select(); await clavierRange(); setVolet(volet === 'budget' ? null : 'budget'); if (volet !== 'budget') window.setTimeout(() => montrerDans(budgets.current), 360) }}><ImageBudget key={f.enveloppe ?? 'maison'} className="anim-pop" image={leBudget?.image ?? null} taille={26} /> <span className="truncate">{leBudget?.nom ?? 'La maison'}</span></Champ>
          <Etage ouvert={volet === 'budget'}>
            <div ref={budgets} className="flex flex-wrap gap-2 px-3 pb-3 pt-1" role="radiogroup" aria-label="Dans quel budget">
              {[null, ...possibles].map((x: Enveloppe | null) => <button key={x?.id ?? 'maison'} type="button" role="radio" aria-checked={f.enveloppe === (x?.id ?? null)} onClick={() => { select(); changer({ enveloppe: x?.id ?? null }); window.setTimeout(() => setVolet(null), 160) }} className={`presse flex min-h-[48px] max-w-full items-center gap-2 rounded-full pl-2.5 pr-4 text-left text-sous font-semibold ${f.enveloppe === (x?.id ?? null) ? 'budget-choix-on text-teinte-fonce' : 'budget-choix'}`}><ImageBudget image={x?.image ?? null} taille={30} /> {x?.nom ?? 'La maison'}</button>)}
            </div>
          </Etage>
        </>}
        {/* loyer, cantine, électricité : les ressaisir chaque mois, c'est ce qui fait abandonner un budget */}
        {(!photo || papier === 'facture') && !lus.length && !f.rembourse && (f.mensuel || !leBudget || leBudget.mensuel) && (
          <div className="budget-ligne">
            <div className="flex min-h-[54px] items-center justify-between gap-3 px-4"><button type="button" tabIndex={-1} aria-hidden="true" onClick={() => mensualiser(!f.mensuel)} className="min-h-[54px] flex-1 text-left text-corps text-brume">Chaque mois</button><Switch on={f.mensuel} onChange={mensualiser} label="Chaque mois" /></div>
            <Etage ouvert={f.mensuel}><p className="budget-dit px-4 pb-3">Elle se remet toute seule, dès le 1er du mois.</p></Etage>
          </div>
        )}
      </div>
      {choixVisible && (
        <div className="budget-carte mt-3 flex min-h-[60px] items-center gap-3 px-4 py-2.5">
          <Lock size={19} strokeWidth={2.4} className={`shrink-0 ${f.prive ? 'text-teinte-fonce' : 'text-brume'}`} aria-hidden="true" />
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => (select(), changer({ prive: !f.prive }))} className="min-w-0 flex-1 text-left"><span className="block text-corps font-semibold">Garder pour moi</span><span className="budget-dit block text-pretty">{f.prive ? f.rembourse ? 'Personne d’autre ne le voit, et il ne compte pas dans le total.' : 'Personne d’autre ne la voit, et elle ne compte pas dans le total.' : f.poste === 'cadeaux' ? 'Une surprise ? Personne d’autre ne la verra.' : verront.length > 2 ? `Vue par ${verront.length} proches` : verront.length ? `Vue par ${listeDeNoms(verront.map((m) => m.display_name))}` : 'Vue par ceux qui suivront le budget de la maison'}</span></button>
          <Switch on={f.prive} onChange={(prive) => (select(), changer({ prive }))} label="Garder pour moi" />
        </div>
      )}
      {/* (privé : cocher la liste commune trahirait l'achat, donc le cadeau) */}
      <Etage ouvert={surListe.length > 0} deborde={14}>
        <button type="button" role="checkbox" aria-checked={cocher} onClick={() => (select(), setCocher(!cocher))} className="presse budget-carte mt-3 flex w-full items-center gap-3 px-3.5 py-3 text-left">
          <ImagePoste poste="courses" taille={40} />
          <span className="min-w-0 flex-1"><span className="block text-corps font-bold">{surListe.length > 1 ? `Cocher ${surListe.length} articles de ta liste` : 'Cocher 1 article de ta liste'}</span><span className="budget-dit block">{surListe.slice(0, surListe.length > 5 ? 4 : 5).map((i) => i.title).join(', ')}{surListe.length > 5 && ` et ${surListe.length - 4} autres`}</span></span>
          <Rond on={cocher} />
        </button>
      </Etage>
      {repartir && !!total && <Repartir total={total} poste={f.poste} articles={articles} onGarder={(l, poste) => { if (poste !== f.poste) touche.current.poste = true; changer({ articles: l, poste }); setRepartir(false) }} onClose={() => setRepartir(false)} />}
      {payeEn && <MonnaieTicketSheet ici={f.dev} onChoisir={payerEn} onClose={() => setPayeEn(false)} />}
      {date && <ChoixDate titre="Quand" value={f.jour} min={`${moisPlus(todayKey().slice(0, 7), -MOIS_MAX)}-01`} max={daysAgoKey(-31)} onChoisir={(jour) => changer({ jour })} onClose={() => setDate(false)} />}
      {grand && depart?.vue && <Sheet title={titre} onClose={() => setGrand(false)} tall><img src={depart.vue} alt={titre} className="mx-auto w-full max-w-[460px] rounded-[14px]" /><p className="pt-3 text-center text-note text-brume">Nidoo ne garde pas cette photo. {facture ? 'Garde ta facture, elle peut servir.' : 'Pour un échange ou une garantie, garde ton ticket.'}</p></Sheet>}
    </Sheet>
  )
}
/** On en a pris plusieurs : « ×2 », à côté du nom ; le prix de la ligne est celui des deux. */
const Fois = ({ a }: { a: ArticleTicket }) => <span className="shrink-0 rounded-full bg-[#ece4fb] px-2 py-0.5 text-sous font-bold leading-snug tabular-nums text-teinte-fonce" role="img" aria-label={`${a.q} fois`}>×{a.q}</span>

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
  // par catégorie, ce qu'on a mis à part d'abord ; celle du ticket, qui prend tout le reste, en dernier
  const ordre = lus ? l.flatMap((a, i) => (a.p > 0 && a.n !== PART ? [i] : [])) : []
  const groupes = POSTES.map((x) => ({ k: x.k, l: ordre.filter((i) => (l[i].k ?? poste) === x.k), total: p.find((y) => y.k === x.k)?.total ?? 0 })).filter((g) => g.l.length).sort((x, y) => Number(x.k === poste) - Number(y.k === poste))
  // chaque article glisse jusqu'à sa nouvelle place
  const boite = useRef<HTMLDivElement>(null), places = useRef<Map<string, number> | null>(null)
  const chacun = () => [...(boite.current?.querySelectorAll<HTMLElement>('button[data-glisse]') ?? [])]
  useLayoutEffect(() => {
    const avant = places.current
    places.current = null
    if (!avant || animationsCalmes()) return
    for (const el of chacun()) { const y = (avant.get(el.dataset.glisse!) ?? NaN) - el.getBoundingClientRect().top; if (Math.abs(y) > 1) el.animate([{ transform: `translateY(${y}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(0.3, 0.9, 0.3, 1)' }) }
  }, [l])
  const mettre = (k: Poste) => {
    success()
    places.current = new Map(chacun().map((el) => [el.dataset.glisse!, el.getBoundingClientRect().top]))
    setL((v) => v.map((a, i) => (pris.includes(i) ? { n: a.n, p: a.p, ...(a.q ? { q: a.q } : {}), ...(k === poste ? {} : { k }) } : a)))
    setPris([])
  }
  const change = JSON.stringify(donnes) !== JSON.stringify(articles)
  const fermer = async () => { if (!change || (await quitterQuandMeme('Ta répartition n’est pas gardée', 'Touche « C’est bon » pour la garder.', 'Quitter sans garder'))) onClose() }
  const Postes = ({ sauf, onChoisir, petit }: { sauf?: Poste[]; onChoisir: (k: Poste) => void; petit?: boolean }) => (
    <div className="grid grid-cols-4 gap-1.5">
      {POSTES.filter((x) => !sauf?.includes(x.k)).map((x) => (
        <button key={x.k} type="button" onClick={() => onChoisir(x.k)} className="presse budget-poste flex min-w-0 flex-col items-center rounded-[16px] px-0.5 pb-1.5 pt-1.5"><ImagePoste poste={x.k} taille={petit ? 30 : 36} /><span className="mt-0.5 max-w-full truncate text-[13px] font-semibold text-[#4a4458] max-[359px]:text-[11.5px]">{x.nom}</span></button>
      ))}
    </div>
  )
  return (
    <Sheet title={lus ? 'Répartir le ticket' : 'Répartir la dépense'} onClose={() => void fermer()} tall footer={pris.length ? (
      <div className="anim-fondu"><p className="mb-2.5 text-center text-sous font-semibold" role="status">Mettre {combien(pris.map((i) => l[i])) > 1 ? `ces ${combien(pris.map((i) => l[i]))} articles` : 'cet article'} dans</p><Postes petit onChoisir={mettre} /></div>
    ) : <Btn disabled={trop} onClick={() => { tap(); if (p.length === 1 && p[0].k !== poste) onGarder(donnes.map(({ k: _, ...a }) => a), p[0].k); else onGarder(donnes, poste) }}>C’est bon</Btn>}>
      {!lus && <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(4, Math.max(2, p.length))}, minmax(0, 1fr))` }} aria-live="polite">
        {p.map((x) => <div key={x.k} className="budget-poste flex min-w-0 flex-col items-center rounded-[20px] px-1 pb-2.5 pt-2"><ImagePoste poste={x.k} taille={40} /><span className="mt-1 max-w-full truncate text-note font-semibold text-brume">{posteDe(x.k).nom}</span><span className="whitespace-nowrap font-rond text-corps font-bold tabular-nums">{signe().length > 1 ? prixCourt(x.total) : euro(x.total)}</span></div>)}
        {p.length === 1 && <div className="grid min-w-0 place-items-center rounded-[20px] px-3 text-center text-note text-brume shadow-[inset_0_0_0_1.5px_#e3d9f8]">Choisis une catégorie, puis son montant</div>}
      </div>}
      {lus ? (
        <div ref={boite} className="flex flex-col gap-3">
          <p className="budget-dit px-1">Touche ce que tu veux mettre ailleurs.</p>
          {groupes.map((g) => (
              <section key={g.k} data-glisse={g.k} className="budget-carte" aria-label={posteDe(g.k).nom}>
                <div className="budget-ligne flex min-h-[54px] items-center gap-3 px-3.5">
                  <ImagePoste poste={g.k} taille={32} /><span className="min-w-0 flex-1 truncate font-rond text-corps font-bold">{posteDe(g.k).nom}</span><Montant c={g.total} exact className="shrink-0 text-corps font-bold tabular-nums" />
                </div>
                {g.l.map((i) => {
                  const on = pris.includes(i)
                  return (
                    <button key={i} type="button" role="checkbox" aria-checked={on} data-glisse={i} onClick={(e) => { select(); setPris(on ? pris.filter((x) => x !== i) : [...pris, i]); const el = e.currentTarget; if (!pris.length) window.setTimeout(() => montrerDans(el), 60) }} className={`budget-ligne presse-ligne flex min-h-[50px] w-full items-center gap-3 px-3.5 scroll-mb-3 text-left transition-colors last:rounded-b-[24px] ${on ? 'bg-[#f3edff]' : ''}`}>
                      <Rond on={on} /><span className="line-clamp-2 min-w-0 flex-1 py-1 text-corps leading-snug">{nomArticle(l[i].n)}</span>{l[i].q && <Fois a={l[i]} />}<span className="budget-dit shrink-0 tabular-nums">{euro(l[i].p)}</span>
                    </button>
                  )
                })}
              </section>
          ))}
        </div>
      ) : (
        <>
          {Object.keys(textes).length > 0 && (
            <div className="budget-carte mt-4 overflow-hidden">
              {(Object.entries(textes) as [Poste, string][]).map(([k, t]) => (
                <div key={k} className="budget-ligne flex min-h-[58px] items-center gap-3 pl-3.5 pr-1.5">
                  <ImagePoste poste={k} taille={34} /><span className="min-w-0 flex-1 truncate text-corps font-semibold">{posteDe(k).nom}</span>
                  <label className="flex items-center gap-1 text-corps font-bold tabular-nums">{signeDevant() && signe()}<span className="budget-montant" data-v={t || chiffres(0)}><input value={t} ref={(e) => { if (e && nouveau.current === k) (nouveau.current = null, e.focus({ preventScroll: true })) }} onChange={(e) => setTextes({ ...textes, [k]: taper(e.target.value) })} inputMode="decimal" enterKeyHint="done" placeholder={chiffres(0)} aria-label={`Montant pour ${posteDe(k).nom}`} /></span>{!signeDevant() && ` ${signe()}`}</label>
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

// ───── Le montant, sur place ─────
/** « 600 € » : il se fixe dans la carte, sans feuille de plus. */
function ReglerMontant({ b, env, mois, onFini }: { b: BudgetVivant; env: Enveloppe | null; mois: string; onFini: () => void }) {
  const { toast } = useHome()
  const grand = pasDuMois(), mini = Math.max(100, grand / 50), avant = moisPlus(mois, -1), depense = env ? 0 : totalDuMois(b.etat?.depenses ?? [], avant)
  // la première fois : ce que la maison a dépensé le mois d'avant, arrondi au-dessus ; on n'a plus qu'à ajuster
  const deja = b.etat?.budget?.repere ?? null, depart = deja ?? (depense > 0 ? Math.ceil(depense / grand) * grand : null)
  const [texte, setTexte] = useState(() => (depart ? ecrireMontant(depart) : '')), c = lireMontant(texte) || null
  // on touche le montant : la place est libre pour écrire le nouveau, l'ancien reste en gris (rien d'écrit : il revient). Le sélectionner
  // posait les deux poignées de l'iPhone par-dessus (Elisa, 28 déc.)
  const [ancien, setAncien] = useState<string | null>(null), exemple = ancien || ecrireMontant(12 * grand)
  const champ = useRef<HTMLInputElement>(null)
  // de 50 € en 50 € au-dessus de 100 €, puis de 10 en 10, et d'euro en euro sous 10 € (« on ne peut pas mettre moins que 50 euros »)
  const cran = (x: number, monte: boolean) => { const sous = (n: number) => (monte ? x < n : x <= n); return sous(grand / 5) ? mini : sous(grand * 2) ? grand / 5 : grand }
  const la = c ?? lireMontant(ancien ?? '') ?? null
  const pas = (n: number) => { select(); champ.current?.blur(); setAncien(null); if (!la) return setTexte(ecrireMontant(12 * grand)); const k = cran(la, n > 0); setTexte(ecrireMontant(Math.max(mini, (n > 0 ? Math.floor(la / k) + 1 : Math.ceil(la / k) - 1) * k))) }
  const regler = async (x: number | null) => {
    success()
    champ.current?.blur()
    onFini()
    const ok = env ? await b.garderEnveloppe({ id: env.id, nom: env.nom, image: env.image, montant: x, mensuel: env.mensuel, acces: null }) : await b.reglerRepere(x)
    if (!ok) toast('Pas enregistré. Vérifie ta connexion et réessaie.', 'err')
  }
  const rond = 'presse grid h-12 w-12 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce'
  return (
    // (« OK », au-dessus du clavier : le montant est gardé, sans avoir à toucher « Enregistrer » ensuite)
    <form className="pb-2 pt-1" data-ok-envoie="" onSubmit={(e) => { e.preventDefault(); if (c && c >= mini) void regler(c); else champ.current?.blur() }}>
      <div className="grid grid-cols-[48px_minmax(0,1fr)_48px] items-center gap-2.5">
        <button type="button" onClick={() => pas(-1)} disabled={!!la && la <= mini} aria-label="Moins" className={`${rond} disabled:text-[#b9a6ea]`}><Minus size={21} strokeWidth={2.7} aria-hidden="true" /></button>
        <label className="budget-nom flex min-h-[52px] min-w-0 items-center justify-center gap-1.5 overflow-hidden rounded-[18px] px-3 font-rond text-[26px] font-extrabold tabular-nums">
          {signeDevant() && <span aria-hidden="true">{signe()}</span>}<span className="budget-montant" data-v={texte || exemple}><input ref={champ} value={texte} onChange={(e) => setTexte(taper(e.target.value))} onFocus={() => { if (texte) (setAncien(texte), setTexte('')) }} onBlur={() => { if (!texte && ancien) setTexte(ancien); setAncien(null) }} inputMode="decimal" enterKeyHint="done" placeholder={exemple} aria-label="Le montant du budget" /></span>{!signeDevant() && <span aria-hidden="true">{signe()}</span>}
        </label>
        <button type="button" onClick={() => pas(1)} aria-label="Plus" className={rond}><Plus size={21} strokeWidth={2.7} aria-hidden="true" /></button>
      </div>
      {depense > 0 && <p className="budget-dit mt-2 text-center">{`En ${moisDit(avant).toLowerCase()}, la maison a dépensé ${euro(depense, true)}.`}</p>}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
        {deja && <button type="button" onClick={() => void regler(null)} className="presse min-h-11 px-3 text-sous font-semibold text-brume">Ne plus en fixer</button>}
        <button type="submit" disabled={!c || c < mini} className="presse flex min-h-11 items-center gap-1.5 rounded-full bg-teinte px-5 text-sous font-bold text-white disabled:bg-[#eceaf3] disabled:text-[#77708a]"><Check size={16} strokeWidth={3} aria-hidden="true" /> Enregistrer</button>
      </div>
    </form>
  )
}

// ───── Qui le voit, sur place ─────
/** Une pastille en haut de la carte dit qui voit ce budget ; on la touche, on coche, c'est gardé tout de suite (Elisa, 28 déc. : « je ne
 *  comprends rien au niveau confidentialité »). Une maison : toute la maison ; un cadenas : toi seule. */
function QuiLeVoit({ b, ouvert, onOuvrir }: { b: BudgetVivant; ouvert: boolean; onOuvrir: () => void }) {
  const { state } = useHome()
  const moi = state.me.id, autres = autresComptes(state.members, moi), budget = b.etat!.budget!
  const ceux = autres.filter((m) => voitBudget(budget, m.id)), tous = ceux.length === autres.length && autres.length > 1
  const dit = !ceux.length ? 'Toi uniquement' : tous ? 'Toute la maison' : ceux.length > 2 ? `Toi et ${ceux.length} proches` : listeDeNoms(['Toi', ...ceux.map((m) => m.display_name)])
  return (
    <button type="button" aria-expanded={ouvert} aria-label={`Qui voit ce budget : ${dit}`} onClick={onOuvrir} className="presse budget-vu flex min-h-11 min-w-0 items-center text-left">
      <span className="flex min-h-9 min-w-0 items-center gap-1.5 rounded-full py-1 pl-2.5 pr-2 text-sous font-semibold leading-tight text-teinte-fonce">
        {!ceux.length ? <Lock size={14} strokeWidth={2.7} className="shrink-0" aria-hidden="true" /> : tous ? <House size={15} strokeWidth={2.6} className="shrink-0" aria-hidden="true" /> : <span className="-ml-1 flex shrink-0 -space-x-1.5 max-[359px]:hidden" aria-hidden="true">{ceux.map((m) => <span key={m.id} className="rounded-full shadow-[0_0_0_1.5px_#f3edff]"><Avatar m={m} size={24} /></span>)}</span>}
        <span className="min-w-0 wrap-break-word">{dit}</span>
        <ChevronDown size={15} strokeWidth={2.7} className={`shrink-0 transition-transform duration-300 ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
      </span>
    </button>
  )
}
function ChoisirQui({ b }: { b: BudgetVivant }) {
  const { state, toast } = useHome()
  const autres = autresComptes(state.members, state.me.id), budget = b.etat!.budget!
  const [choix, setChoix] = useState<string[] | null>(null), avec = choix ?? autres.filter((m) => voitBudget(budget, m.id)).map((m) => m.id)
  // une personne après l'autre, dans l'ordre : le dernier choix est celui qui reste
  const suite = useRef<Promise<unknown>>(Promise.resolve()), tour = useRef(0)
  const changer = (l: string[]) => {
    setChoix(l)
    const n = ++tour.current
    // (« toute la maison » : ceux d'aujourd'hui ; quelqu'un qui arrive plus tard ne le voit pas d'office)
    suite.current = suite.current.then(async () => {
      if (n !== tour.current) return
      const ok = await b.reglerAcces(l.length ? { visibilite: 'selection', visible_par: l } : { visibilite: 'prive', visible_par: [] })
      if (n !== tour.current) return
      setChoix(null)
      if (!ok) toast('Pas enregistré. Vérifie ta connexion et réessaie.', 'err')
    })
  }
  return (
    <div className="budget-partage mb-3 mt-1 overflow-hidden rounded-[20px]">
      <p className="px-3.5 pt-3 font-rond text-corps font-bold">Qui voit ce budget</p>
      {budget.regle ? <>
        <p className="budget-dit px-3.5 pb-2.5 pt-0.5 text-pretty">Ceux que tu coches voient toutes ses dépenses, sauf celles que tu gardes pour toi.</p>
        <div className="border-t border-[rgba(150,122,235,0.14)] "><ChoixPersonnes autres={autres} avec={avec} onChange={changer} /></div>
      </> : <p className="budget-dit px-3.5 pb-3 pt-0.5">{budget.par ? `Choisi par ${nomDe(budget.par, state.members)}` : ''}</p>}
    </div>
  )
}
