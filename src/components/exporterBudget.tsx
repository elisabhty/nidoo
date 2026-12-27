// « Exporter » le budget (Elisa, 26 déc., puis « un filtre date pour l'export ») : les dates qu'on veut, à garder en PDF ou à continuer
// dans Excel. Depuis « Toutes les dépenses », ce qu'on a cherché part avec. Ce qui est « moi uniquement » n'y est pas, et on le dit.
import { FileText, Lock, Table2, X } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Depense } from '../lib/budget'
import { deLaPeriode, excelDuBudget, moisDe } from '../lib/budgetExport'
import { MOIS_MAX, moisPlus } from '../lib/budgetVivant'
import { artDuBudget } from '../lib/enveloppes'
import { select, tap } from '../lib/haptic'
import { prechargerPdf } from '../lib/pdfBase'
import { partagerFichier } from '../lib/pdfPartage'
import { dansLaPeriode, duMoisAuMois, enPeriode, unSeulMois, type Bornes } from '../lib/periode'
import { useHome } from '../lib/store'
import { dansBudget, type BudgetVivant } from '../lib/useBudget'
import { todayKey } from '../lib/util'
import { ImageBudget, Montant } from './budgetPieces'
import { ChoixPeriode } from './periodeBudget'
import { Sheet } from './ui'

export type FiltreExport = { /** « Santé », « « couches » » */ nom: string; garder: (tout: readonly Depense[]) => Depense[] }
export function ExporterBudget({ b: tous, dans: dansDepart, choisir = false, mois = todayKey().slice(0, 7), p: depart, filtre: filtreDepart, onClose }: { b: BudgetVivant; /** ce budget-là (null : la maison) */ dans: string | null; /** ouvert des réglages : on dit lequel */ choisir?: boolean; /** le mois que la page montre */ mois?: string; /** (null : tout) */ p?: Bornes | null; filtre?: FiltreExport; onClose: () => void }) {
  const { state, toast } = useHome()
  const [dans, setDans] = useState(dansDepart), env = tous.etat?.autres?.find((x) => x.id === dans) ?? null, b = dansBudget(tous, dans), enTout = !!env && !env.mensuel
  const [p, setP] = useState<Bornes | null>(depart === undefined ? duMoisAuMois(mois) : depart), [filtre, setFiltre] = useState(filtreDepart), [occupe, setOccupe] = useState<'pdf' | 'excel' | null>(null)
  const courant = todayKey().slice(0, 7), debut = p ? p.du.slice(0, 7) : moisPlus(courant, -MOIS_MAX)
  // les mois d'avant se chargent dès l'ouverture : au toucher, le fichier part tout de suite
  useEffect(() => { void prechargerPdf().catch(() => {}) }, [])
  useEffect(() => { void b.jusqua(debut) }, [debut, dans]) // eslint-disable-line react-hooks/exhaustive-deps
  /** « Tout » : du premier mois où il y a quelque chose au dernier */
  const choisies = (tout: readonly Depense[]) => {
    const l = filtre ? filtre.garder(tout) : [...tout], m = moisDe(l.filter((d) => !d.prive)), q = p ?? (m.length ? duMoisAuMois(m[0], m[m.length - 1]) : duMoisAuMois(courant))
    return { l, q }
  }
  const tout = b.etat?.depenses ?? [], { l, q } = useMemo(() => choisies(tout), [tous.etat, dans, p, filtre]) // eslint-disable-line react-hooks/exhaustive-deps
  const vues = deLaPeriode(l, q), n = vues.length, prives = l.some((d) => d.prive && dansLaPeriode(d.jour, q))
  const prenom = (id: string | null) => state.members.find((m) => m.id === id)?.display_name ?? ''
  const faire = async (quoi: 'pdf' | 'excel') => {
    if (occupe) return
    tap()
    setOccupe(quoi)
    try {
      const etat = await b.jusqua(debut)
      if (!etat) throw new Error('réseau')
      const x = choisies(etat.depenses)
      const f = quoi === 'excel' ? excelDuBudget(x.l, x.q, prenom, [env?.nom, filtre?.nom].filter(Boolean).join(' '))
        : await (await import('../lib/budgetPdf')).pdfBudget(x.l, x.q, { famille: state.family.name, prenom, budget: env?.nom, image: env ? artDuBudget(env.image) : undefined, filtre: filtre?.nom, enTout: enTout && !p, repere: !filtre && (enTout ? !p : unSeulMois(x.q) === courant) ? etat.budget?.repere : null })
      await partagerFichier(f)
    } catch {
      toast('Le fichier n’a pas pu être préparé. Vérifie ta connexion et réessaie.', 'err')
    } finally {
      setOccupe(null)
    }
  }
  const bouton = (quoi: 'pdf' | 'excel', icone: ReactNode, nom: string, dit: string) => (
    <button type="button" disabled={!n || !!occupe} aria-busy={occupe === quoi} onClick={() => void faire(quoi)} className="presse flex min-h-[64px] min-w-0 items-center justify-center gap-2.5 rounded-[22px] bg-teinte-doux px-2 text-left text-teinte-fonce transition-opacity disabled:opacity-45">
      {icone}<span className="min-w-0"><span className="block text-corps font-bold leading-tight">{nom}</span><span className="budget-dit block leading-tight!" role={occupe === quoi ? 'status' : undefined}>{occupe === quoi ? 'Un instant…' : dit}</span></span>
    </button>
  )
  return (
    <Sheet title="Exporter" onClose={onClose}>
      {filtre && <button type="button" onClick={() => (select(), setFiltre(undefined))} aria-label={`Seulement ${filtre.nom}. Tout reprendre`} className="presse budget-choix-on mb-2.5 flex min-h-11 max-w-full items-center gap-2 rounded-full pl-4 pr-3 text-sous font-semibold text-teinte-fonce"><span className="min-w-0 truncate">{filtre.nom}</span><X size={16} strokeWidth={2.6} className="shrink-0" aria-hidden="true" /></button>}
      {choisir && !!tous.etat?.autres?.length && (
        <div className="no-bar -mx-5 mb-3 flex gap-2 overflow-x-auto px-5 py-0.5" role="radiogroup" aria-label="Quel budget">
          {[null, ...tous.etat.autres].map((x) => <button key={x?.id ?? 'maison'} type="button" role="radio" aria-checked={dans === (x?.id ?? null)} onClick={() => { select(); setDans(x?.id ?? null); setP(x && !x.mensuel ? null : duMoisAuMois(mois)) }} className={`presse flex min-h-[48px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full pl-2.5 pr-4 text-sous font-semibold ${dans === (x?.id ?? null) ? 'budget-choix-on text-teinte-fonce' : 'budget-choix'}`}><ImageBudget image={x?.image ?? null} taille={30} /> {x?.nom ?? 'La maison'}</button>)}
        </div>
      )}
      <ChoixPeriode value={p} mois={mois} onChange={setP} />
      <p className="my-4 text-center text-corps font-semibold" role="status">{n ? <>{n} dépense{n > 1 ? 's' : ''} · <Montant c={vues.reduce((s, d) => s + d.total, 0)} className="tabular-nums" /></> : <span className="font-medium text-brume">Rien {p ? enPeriode(p) : 'à exporter'}</span>}</p>
      <div className="grid grid-cols-2 gap-2">
        {bouton('pdf', <FileText size={23} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />, 'PDF', 'à imprimer')}
        {bouton('excel', <Table2 size={23} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />, 'Excel', 'ou Numbers')}
      </div>
      {prives && <p className="budget-dit mt-3.5 flex items-center justify-center gap-1.5"><Lock size={14} strokeWidth={2.5} className="shrink-0" aria-hidden="true" /> Tes dépenses à toi n’y sont pas.</p>}
    </Sheet>
  )
}
