// « Consulter l'historique des accès » (Elisa, 25 déc. au soir) : quand la fiche a été ouverte et relue, et ce qu'on a changé,
// jour par jour. Rien du contenu de la fiche.
import { MochiVide } from './mochiVide'
import { Clock, Eye, KeyRound, Link2, Pause, Pencil, Play, Plus, ShieldAlert, type LucideProps } from 'lucide-react'
import { useEffect, useState, type ComponentType } from 'react'
import { MOTS_JOURNAL, type Evenement, type LigneJournal } from '../lib/journalPartage'
import { direHeure, jourDit, type Partage } from '../lib/partages'
import { useHome } from '../lib/store'
import { errorText } from '../lib/util'
import { Sheet } from './ui'

const ICONES: Record<Evenement, ComponentType<LucideProps>> = { cree: Plus, ouverte: Eye, lue: Eye, code: KeyRound, lien: Link2, prolonge: Clock, modifie: Pencil, pause: Pause, reprise: Play, bloque: ShieldAlert, suggestion: Pencil }

export function HistoriqueSheet({ p, onClose }: { p: Partage; onClose: () => void }) {
  const { api } = useHome()
  const [l, setL] = useState<LigneJournal[] | null>(null)
  const [souci, setSouci] = useState<string | null>(null)
  useEffect(() => { api.historiquePartage(p.id).then(setL, (e: unknown) => setSouci(errorText(e))) }, [api, p.id])
  const jours: { jour: string; lignes: LigneJournal[] }[] = []
  for (const x of l ?? []) { const jour = jourDit(x.le); const d = jours[jours.length - 1]; if (d?.jour === jour) d.lignes.push(x); else jours.push({ jour, lignes: [x] }) }
  return (
    <Sheet title="Historique des accès" onClose={onClose} tall>
      <p className="mb-4 px-1 text-center text-sous leading-snug text-brume">Partage avec {p.nom}</p>
      {souci && <p role="alert" className="px-1 text-center text-note font-semibold text-peche-fonce">{souci}</p>}
      {jours.map(({ jour, lignes }) => (
        <section key={jour} className="mb-5">
          <h3 className="mb-2 px-1 font-rond text-titre3 first-letter:uppercase">{jour}</h3>
          <ul className="groupe shadow-carte">
            {lignes.map((x, i) => {
              const I = ICONES[x.quoi] ?? Eye, vue = x.quoi === 'ouverte' || x.quoi === 'lue'
              return (
                <li key={`${x.le}${x.quoi}`} className="flex items-center gap-3 pl-4">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-[10px] ${vue ? 'bg-teinte-doux text-teinte-fonce' : 'bg-doux text-brume'}`} aria-hidden="true"><I size={17} strokeWidth={2.3} /></span>
                  <span className={`flex min-h-[54px] min-w-0 flex-1 items-center justify-between gap-3 py-2 pr-4 ${i < lignes.length - 1 ? 'border-b border-trait' : ''}`}><span className="min-w-0 text-corps font-medium leading-snug">{MOTS_JOURNAL[x.quoi]}</span><time dateTime={x.le} className="shrink-0 text-note tabular-nums text-brume">{direHeure(new Date(x.le))}</time></span>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      {l && (l.length ? <p className="px-1 pb-2 text-center text-note leading-snug text-brume" style={{ textWrap: 'balance' }}>Cet historique s’efface avec le partage.</p> : <MochiVide petit pose="attend" texte="Rien pour l’instant." />)}
    </Sheet>
  )
}
