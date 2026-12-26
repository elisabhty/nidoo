// « Exporter » le budget (Elisa, 26 déc.) : le mois qu'on regarde ou son année, à garder en PDF ou à continuer dans Excel. Tout se
// prépare sur le téléphone ; ce qui est « moi uniquement » n'y est pas, et on le dit.
import { FileText, Table2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { deLaPeriode, excelDuBudget, nomDuMois, type Periode } from '../lib/budgetExport'
import { select, tap } from '../lib/haptic'
import { prechargerPdf } from '../lib/pdfBase'
import { partagerFichier } from '../lib/pdfPartage'
import { useHome } from '../lib/store'
import type { BudgetVivant } from '../lib/useBudget'
import { todayKey } from '../lib/util'
import { Choix } from './exporter'
import { Segments, Sheet } from './ui'

export function ExporterBudget({ b, mois = todayKey().slice(0, 7), onClose }: { b: BudgetVivant; mois?: string; onClose: () => void }) {
  const { state, toast } = useHome()
  const [quoi, setQuoi] = useState<'mois' | 'annee'>('mois'), [occupe, setOccupe] = useState<'pdf' | 'excel' | null>(null)
  const p: Periode = quoi === 'mois' ? { cle: mois, nom: nomDuMois(mois) } : { cle: mois.slice(0, 4), nom: mois.slice(0, 4) }
  // l'année se charge dès l'ouverture : au toucher, le fichier part tout de suite
  useEffect(() => { void prechargerPdf().catch(() => {}); void b.jusqua(`${mois.slice(0, 4)}-01`) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const tout = b.etat?.depenses ?? [], l = useMemo(() => deLaPeriode(tout, p), [tout, p.cle]) // eslint-disable-line react-hooks/exhaustive-deps
  const prives = tout.filter((d) => d.prive && d.jour.startsWith(p.cle)).length
  const prenom = (id: string | null) => state.members.find((m) => m.id === id)?.display_name ?? ''
  const faire = async (q: 'pdf' | 'excel') => {
    if (occupe) return
    tap()
    setOccupe(q)
    try {
      const etat = await b.jusqua(`${p.cle.slice(0, 4)}-01`)
      if (!etat) throw new Error('réseau')
      const f = q === 'excel' ? excelDuBudget(etat.depenses, p, prenom)
        : await (await import('../lib/budgetPdf')).pdfBudget(etat.depenses, p, { famille: state.family.name, prenom, repere: p.cle === todayKey().slice(0, 7) ? etat.budget?.repere : null })
      await partagerFichier(f)
    } catch {
      toast('Le fichier n’a pas pu être préparé. Vérifie ta connexion et réessaie.', 'err')
    } finally {
      setOccupe(null)
    }
  }
  const n = l.length, dit = `${n} dépense${n > 1 ? 's' : ''}`
  return (
    <Sheet title="Exporter le budget" onClose={onClose}>
      <Segments value={quoi} onChange={(q) => (select(), setQuoi(q))} options={[{ key: 'mois', label: nomDuMois(mois, mois.slice(0, 4) !== todayKey().slice(0, 4)) }, { key: 'annee', label: `Toute l’année ${mois.slice(0, 4)}` }]} />
      {n ? (
        <div className="groupe mt-4 shadow-carte">
          <Choix icone={<FileText size={21} strokeWidth={2.2} aria-hidden="true" />} teinte="#7A5AE0" nom="À garder ou à imprimer" dit={`${dit}, en PDF`} occupe={occupe === 'pdf' && 'Je prépare la feuille…'} onClick={() => void faire('pdf')} />
          <Choix icone={<Table2 size={21} strokeWidth={2.2} aria-hidden="true" />} teinte="#4F9A73" nom="Pour Excel ou Numbers" dit="Un tableau, avec les totaux par mois et les articles" occupe={occupe === 'excel' && 'Un instant…'} dernier onClick={() => void faire('excel')} />
        </div>
      ) : <p className="mt-4 py-6 text-center text-sous text-brume">Rien à exporter pour {quoi === 'mois' ? nomDuMois(mois).toLowerCase() : p.nom}.</p>}
      {prives > 0 && <p className="mx-1 mt-3 text-note text-brume">Sans {prives > 1 ? `tes ${prives} dépenses « moi uniquement »` : 'ta dépense « moi uniquement »'} : quelqu’un d’autre pourrait ouvrir le fichier.</p>}
    </Sheet>
  )
}
