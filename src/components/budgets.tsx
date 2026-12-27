// Plusieurs budgets (Elisa, 27 déc. : « genre budget vacances… on pourra créer des budgets ») : la rangée en haut de la page (ce qu'il
// reste dans chacun, d'un coup d'œil), la feuille qui en crée ou en change un, et ceux qui sont finis. Les règles : lib/enveloppes.ts.
import { useEffect, useRef, useState } from 'react'
import { Archive, ArchiveRestore, PenLine, Plus, Trash2 } from 'lucide-react'
import { ecrireMontant, euro, lireMontant, totalDuMois, voitBudget } from '../lib/budget'
import { signe, signeDevant, taper } from '../lib/devise'
import { artDuBudget, depenseDans, idees, imageDuNom, imagesDeBudget, NOM_MAX, type Enveloppe } from '../lib/enveloppes'
import { animationsCalmes } from '../lib/fete'
import { select, success, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { BudgetVivant } from '../lib/useBudget'
import { todayKey, uid } from '../lib/util'
import { garderLesMots, tr } from '../langues/parole'
import { autresComptes, Champ, ChoixPersonnes, ImageBudget, quitterQuandMeme, Tetes } from './budgetPieces'
import { Btn, clavierRange, confirmer, Etage, montrerDans, Segments, Sheet } from './ui'
import { UneLigne } from './uneLigne'
import './budget.css'

const mois = () => todayKey().slice(0, 7)
/** « reste 288 € », « 40 € de plus », ou ce qui est dépensé quand il n'y a pas de montant. */
const enBref = (montant: number | null | undefined, depense: number) => !montant ? euro(depense, true) : montant >= depense ? `reste ${euro(montant - depense, true)}` : `${euro(depense - montant, true)} de plus`
export const resteDit = (b: BudgetVivant, e: Enveloppe | null) => {
  const l = b.etat?.depenses ?? []
  if (e) return e.range ? euro(e.total, true) : enBref(e.montant, depenseDans(l, e, mois()))
  return b.etat?.budget ? enBref(b.etat.budget.repere, totalDuMois(l.filter((d) => !d.enveloppe), mois())) : null
}

const Puce = ({ image, nom, dit, on, onClick }: { image: string | null; nom: string; dit?: string | null; on: boolean; onClick: () => void }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={`presse budget-poste flex min-h-[64px] shrink-0 items-center gap-2.5 rounded-[22px] py-1.5 pl-2.5 pr-4 text-left ${on ? 'budget-poste-on' : ''}`}>
    <ImageBudget image={image} taille={42} />
    <span className="whitespace-nowrap"><span className="block text-sous font-bold leading-snug">{nom}</span>{dit && <span className="budget-dit poste-nom block leading-snug! tabular-nums">{dit}</span>}</span>
  </button>
)

export function RangeeBudgets({ b, vu, onVoir, onNouveau, onRanges }: { b: BudgetVivant; vu: string | null; onVoir: (id: string | null) => void; onNouveau: () => void; onRanges: () => void }) {
  const autres = b.etat?.autres ?? [], ouverts = autres.filter((e) => !e.range || e.id === vu), ranges = autres.length - ouverts.length
  const boite = useRef<HTMLDivElement>(null)
  // (le nom qu'on a écrit reste dans nos mots, dans toutes les langues)
  garderLesMots(autres)
  // celui qu'on regarde est en vue, et un bout du suivant aussi ; déjà en vue, rien ne bouge
  useEffect(() => {
    const x = boite.current, el = x?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!x || !el) return
    const a = el.offsetLeft - 48, z = el.offsetLeft + el.offsetWidth + 72, voulu = a < x.scrollLeft ? a : z > x.scrollLeft + x.clientWidth ? z - x.clientWidth : null
    if (voulu !== null) x.scrollTo({ left: voulu, behavior: animationsCalmes() ? 'auto' : 'smooth' })
  }, [vu, ouverts.length])
  const puce = (id: string | null, image: string | null, nom: string, dit?: string | null) => <Puce key={id ?? 'maison'} image={image} nom={nom} dit={dit} on={vu === id} onClick={() => (select(), onVoir(id))} />
  return (
    <div ref={boite} className="no-bar relative -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5" role="group" aria-label="Les budgets">
      {puce(null, null, 'La maison', resteDit(b, null))}
      {ouverts.map((e) => puce(e.id, e.image, e.nom, resteDit(b, e)))}
      {ranges > 0 && (
        <button type="button" onClick={() => (tap(), onRanges())} className="presse budget-poste flex min-h-[64px] shrink-0 items-center gap-2 whitespace-nowrap rounded-[22px] px-4 text-sous font-bold text-[#4a4458]">
          <Archive size={18} strokeWidth={2.3} aria-hidden="true" /> Rangés · {ranges}
        </button>
      )}
      {/* seul avec la maison, il s'explique ; ensuite, un « + » qui reste au bord, même quand la rangée glisse */}
      {autres.length ? (
        <span className="budget-bord sticky -right-4 -mr-4 flex shrink-0 items-center pl-4 pr-4">
          <button type="button" aria-label="Nouveau budget" onClick={() => (tap(), onNouveau())} className="presse grid h-12 w-12 place-items-center rounded-full bg-white text-teinte-fonce shadow-[0_0_0_1px_rgba(150,122,235,0.2),0_6px_16px_-6px_rgba(96,66,180,0.45)]"><Plus size={22} strokeWidth={2.7} aria-hidden="true" /></button>
        </span>
      ) : (
        <button type="button" onClick={() => (tap(), onNouveau())} className="presse budget-neuf flex min-h-[64px] shrink-0 items-center gap-2.5 rounded-[22px] py-1.5 pl-3 pr-4 text-left">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><Plus size={20} strokeWidth={2.7} aria-hidden="true" /></span>
          <span className="whitespace-nowrap"><span className="block text-sous font-bold leading-snug text-teinte-fonce">Nouveau budget</span><span className="budget-dit poste-nom block leading-snug!">vacances, Noël…</span></span>
        </button>
      )}
    </div>
  )
}

/** Ceux qui sont finis : on peut les relire, et les ressortir. */
export function BudgetsRanges({ b, onVoir, onClose }: { b: BudgetVivant; onVoir: (id: string) => void; onClose: () => void }) {
  const l = (b.etat?.autres ?? []).filter((e) => e.range).sort((x, y) => y.range!.localeCompare(x.range!))
  return (
    <Sheet title="Budgets rangés" onClose={onClose}>
      <div className="budget-carte overflow-hidden">
        {l.map((e) => (
          <button key={e.id} type="button" onClick={() => (tap(), onClose(), onVoir(e.id))} className="budget-ligne presse-ligne flex min-h-[64px] w-full items-center gap-3 px-3.5 py-2 text-left">
            <ImageBudget image={e.image} taille={40} />
            <span className="min-w-0 flex-1"><span className="block wrap-break-word text-corps font-semibold leading-snug">{e.nom}</span><span className="budget-dit block">Rangé le {new Date(e.range!).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(e.range!.slice(0, 4) !== todayKey().slice(0, 4) ? { year: 'numeric' } : {}) })}</span></span>
            <span className="shrink-0 text-corps font-bold tabular-nums">{euro(e.total, true)}</span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

/** Un nouveau budget, ou celui-là à changer : un nom suffit. L'image suit le nom ; le montant est facultatif. */
export function BudgetSheet({ b, id, onGarde, onClose }: { b: BudgetVivant; /** null : un nouveau */ id: string | null; /** celui qu'on regarde ensuite (null : la maison) */ onGarde: (id: string | null) => void; onClose: () => void }) {
  const { state, toast } = useHome()
  const moi = state.me.id, e = b.etat?.autres?.find((x) => x.id === id) ?? null, autres = autresComptes(state.members, moi), regle = !e || e.regle
  const [neuf] = useState(uid)
  const [f, setF] = useState(() => ({
    nom: e?.nom ?? '', image: e?.image ?? 'tirelire', texte: e?.montant ? ecrireMontant(e.montant) : '', mensuel: e?.mensuel ?? false,
    // (un nouveau : ceux qui voient déjà celui de la maison, si j'en suis ; on les voit sur la feuille, et on les change d'un toucher)
    avec: autres.filter((m) => (e ? voitBudget(e, m.id) : !!b.etat?.budget && b.etat.voient.includes(m.id))).map((m) => m.id),
  }))
  const [depart] = useState(f), [volet, setVolet] = useState<'image' | 'qui' | null>(null), [occupe, setOccupe] = useState(false)
  /** l'image choisie à la main ne suit plus le nom */
  const choisie = useRef(!!e), champ = useRef<HTMLInputElement>(null), images = useRef<HTMLDivElement>(null), gens = useRef<HTMLDivElement>(null)
  const changer = (x: Partial<typeof f>) => setF((v) => ({ ...v, ...x }))
  const nommer = (nom: string, image?: string) => changer({ nom, ...(choisie.current ? {} : { image: image ?? imageDuNom(nom) ?? 'tirelire' }) })
  const montant = lireMontant(f.texte), nom = f.nom.trim(), change = JSON.stringify(f) !== JSON.stringify(depart)
  const n = e ? (b.etat?.depenses ?? []).filter((d) => d.enveloppe === e.id).length : 0
  const garder = async () => {
    if (!nom || occupe) return
    setOccupe(true)
    const cle = e?.id ?? neuf, memes = !!e && f.avec.length === depart.avec.length && f.avec.every((x) => depart.avec.includes(x))
    // (« toute la maison » : ceux d'aujourd'hui, comme pour le budget de la maison)
    const ok = await b.garderEnveloppe({ id: cle, nom, image: f.image, montant: montant || null, mensuel: f.mensuel, acces: memes ? null : f.avec.length ? { visibilite: 'selection', visible_par: f.avec } : { visibilite: 'prive', visible_par: [] } })
    if (!ok) return void (setOccupe(false), toast('Pas enregistré. Vérifie ta connexion et réessaie.', 'err'))
    success()
    onGarde(cle)
    onClose()
  }
  const quitter = async () => {
    if (!change || (await quitterQuandMeme(e ? 'Tu n’as pas enregistré' : 'Ton budget n’est pas encore créé', e ? 'Tes changements ne seront pas gardés.' : 'Touche « Créer ce budget » pour le garder.', e ? 'Quitter sans enregistrer' : 'Quitter sans créer'))) onClose()
  }
  const ranger = async (oui: boolean) => {
    if (!e) return
    success()
    onClose()
    if (oui) onGarde(null)
    const ok = await b.rangerEnveloppe(e.id, oui)
    if (!ok) return void toast('Pas enregistré. Vérifie ta connexion et réessaie.', 'err')
    if (oui) toast('Rangé, au bout de la rangée', 'ok', { label: 'Annuler', run: () => { onGarde(e.id); void b.rangerEnveloppe(e.id, false) } })
  }
  const supprimer = async () => {
    if (!e || !(await confirmer({ title: `Supprimer « ${e.nom} » ?`, message: n > 1 ? `Ses ${n} dépenses partent aussi. Pour les garder, range-le plutôt.` : n ? 'Sa dépense part aussi. Pour la garder, range-le plutôt.' : 'Il n’y a encore rien dedans.', confirm: 'Supprimer', destructive: true }))) return
    onClose()
    onGarde(null)
    if (!(await b.supprimerEnveloppe(e.id))) toast('Pas supprimé. Vérifie ta connexion et réessaie.', 'err')
  }
  const ouvrir = async (v: 'image' | 'qui') => {
    select()
    await clavierRange()
    setVolet(volet === v ? null : v)
    if (volet !== v) window.setTimeout(() => montrerDans((v === 'image' ? images : gens).current), 360)
  }
  const voient = [state.me, ...autres.filter((m) => f.avec.includes(m.id))]
  return (
    <Sheet title={e ? 'Ce budget' : 'Un nouveau budget'} onClose={() => void quitter()} cacherBasAuClavier footer={<>
      {(!e || change) && <Btn onClick={() => void garder()} disabled={occupe} manque={nom ? null : 'son nom'} onManque={() => champ.current?.focus()}>{e ? 'Enregistrer' : 'Créer ce budget'}</Btn>}
      {e && (
        <div className="flex justify-center gap-2 pt-1">
          <button type="button" onClick={() => void ranger(!e.range)} className="presse flex min-h-11 items-center gap-2 rounded-full px-3 text-sous font-semibold text-teinte-fonce">{e.range ? <><ArchiveRestore size={17} strokeWidth={2.4} aria-hidden="true" /> Ressortir</> : <><Archive size={17} strokeWidth={2.4} aria-hidden="true" /> C’est fini, le ranger</>}</button>
          {regle && <button type="button" onClick={() => void supprimer()} className="presse flex min-h-11 items-center gap-2 rounded-full px-3 text-sous font-semibold text-[#4a4458]"><Trash2 size={17} strokeWidth={2.3} aria-hidden="true" /> Supprimer</button>}
        </div>
      )}
    </>}>
      <div className="flex flex-col items-center">
        <button type="button" aria-expanded={volet === 'image'} aria-label="Changer l’image" onClick={() => void ouvrir('image')} className="presse relative grid h-[104px] w-[104px] place-items-center rounded-full bg-[#f3edff]">
          <ImageBudget key={f.image} image={f.image} taille={74} className="anim-pop" />
          <span className="absolute -right-0.5 bottom-0.5 grid h-8 w-8 place-items-center rounded-full bg-white text-teinte-fonce shadow-[0_2px_8px_rgba(60,40,110,0.18)]"><PenLine size={15} strokeWidth={2.5} aria-hidden="true" /></span>
        </button>
        <input ref={champ} value={f.nom} onChange={(x) => nommer(x.target.value)} maxLength={NOM_MAX} placeholder="Son nom" aria-label="Le nom du budget" autoCapitalize="sentences" enterKeyHint="done" onKeyDown={(x) => x.key === 'Enter' && x.currentTarget.blur()}
          className="budget-nom mt-3 min-h-[52px] w-full rounded-[18px] px-4 text-center font-rond text-titre2 font-extrabold outline-none" />
      </div>
      <Etage ouvert={volet === 'image'} deborde={4}>
        <div ref={images} className="mt-3 grid grid-cols-6 gap-1.5" role="radiogroup" aria-label="Son image">
          {imagesDeBudget.map((x) => (
            <button key={x.k} type="button" role="radio" aria-checked={f.image === x.k} aria-label={x.nom} onClick={() => { select(); choisie.current = true; changer({ image: x.k }); window.setTimeout(() => setVolet(null), 160) }} className={`presse grid aspect-square place-items-center rounded-[16px] ${f.image === x.k ? 'budget-choix-on' : 'budget-choix'}`}><img src={`./art/${artDuBudget(x.k)}.webp`} alt="" loading="lazy" draggable={false} className="h-[72%] w-[72%] object-contain" /></button>
          ))}
        </div>
      </Etage>
      {!e && (
        <Etage ouvert={!nom && volet !== 'image'} deborde={4}>
          <div className="no-bar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 py-0.5" role="group" aria-label="Des idées">
            {idees(todayKey()).map((x) => <button key={x.nom} type="button" onClick={() => (select(), nommer(tr(x.nom), x.image))} className="presse budget-choix flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full pl-2 pr-3.5 text-sous font-semibold"><ImageBudget image={x.image} taille={28} /> {x.nom}</button>)}
          </div>
        </Etage>
      )}
      <div className="budget-carte mt-4 overflow-hidden">
        <label className="budget-ligne flex min-h-[54px] w-full items-center gap-2 px-4"><span className="shrink-0 text-corps text-brume">Montant</span>
          <span className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-corps font-semibold">{!!f.texte && signeDevant() && <span aria-hidden="true">{signe()}</span>}<input value={f.texte} onChange={(x) => changer({ texte: taper(x.target.value) })} onBlur={() => montant && changer({ texte: ecrireMontant(montant) })} inputMode="decimal" enterKeyHint="done" placeholder="Facultatif" aria-label="Montant du budget, facultatif" className={`min-w-0 bg-transparent text-right outline-none placeholder:font-normal placeholder:text-pale ${f.texte && signeDevant() ? '' : 'flex-1'}`} style={f.texte && signeDevant() ? { width: `${f.texte.length + 1}ch` } : undefined} />{!!f.texte && !signeDevant() && <span aria-hidden="true">{signe()}</span>}</span>
        </label>
        <div className="budget-ligne px-3 pb-3 pt-3">
          <Segments value={f.mensuel ? 'mois' : 'tout'} onChange={(v) => (select(), changer({ mensuel: v === 'mois' }))} options={[{ key: 'tout', label: 'En tout' }, { key: 'mois', label: 'Chaque mois' }]} />
          <p className="budget-dit px-1 pt-2.5 text-center">{f.mensuel ? 'Il repart de zéro au début de chaque mois.' : 'Pour un projet, du début à la fin.'}</p>
        </div>
        {autres.length > 0 && (regle ? <>
          <Champ nom="Qui le voit" ouvert={volet === 'qui'} onClick={() => void ouvrir('qui')}>{f.avec.length ? <Tetes l={voient} taille={28} /> : 'Toi uniquement'}</Champ>
          <Etage ouvert={volet === 'qui'}><div ref={gens}><ChoixPersonnes autres={autres} avec={f.avec} onChange={(avec) => changer({ avec })} /></div></Etage>
        </> : <div className="budget-ligne flex min-h-[54px] items-center justify-between gap-3 px-4"><span className="text-corps text-brume">Qui le voit</span><Tetes l={state.members.filter((m) => e!.voient.includes(m.id))} taille={28} /></div>)}
      </div>
      {!e && <UneLigne className="budget-dit mt-3 px-2 text-center text-balance">Ce que tu y mets ne compte pas dans le budget de la maison.</UneLigne>}
      {e && n > 0 && f.avec.some((x) => !depart.avec.includes(x)) && <p className="budget-dit mt-3 px-2 text-center text-balance">Ceux que tu ajoutes voient aussi les dépenses déjà notées, sauf celles pour toi uniquement.</p>}
    </Sheet>
  )
}
