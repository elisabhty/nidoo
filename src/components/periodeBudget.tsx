// Le filtre par dates du budget (Elisa, 26 déc. : « un filtre date pour l'export ou la recherche ») : le même aux deux endroits.
// Cinq raccourcis avec de vrais noms de mois, et « Dates » : le calendrier de l'appli, où l'on touche le premier jour puis le dernier.
import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { MOIS_MAX, moisPlus } from '../lib/budgetVivant'
import { select, tap } from '../lib/haptic'
import { memePeriode, nomDePeriode, raccourcis, type Bornes } from '../lib/periode'
import { daysAgoKey, todayKey } from '../lib/util'
import { ChoixDate } from './choixDate'
import { clavierRange } from './ui'
import './budget.css'

/** `mois` : celui que la page montre. `onFini` : un raccourci touché, ou les deux dates choisies (la grille peut se replier). */
export function ChoixPeriode({ value, mois, onChange, onFini }: { value: Bornes | null; mois?: string; onChange: (p: Bornes | null) => void; onFini?: () => void }) {
  const auj = todayKey(), cases = raccourcis(auj, mois), i = cases.findIndex((c) => memePeriode(c.p, value)), libre = i < 0
  const [calendrier, setCalendrier] = useState<'deux' | 'du' | 'au' | null>(null)
  const n = libre ? 5 : i, min = `${moisPlus(auj.slice(0, 7), -MOIS_MAX)}-01`, max = daysAgoKey(-31)
  const ouvrir = async (q: 'deux' | 'du' | 'au') => { tap(); await clavierRange(); setCalendrier(q) }
  const jour = (iso: string) => nomDePeriode({ du: iso, au: iso }, true)
  return (
    <div>
      <div className="periode-grille" role="radiogroup" aria-label="Quelles dates">
        <span className="periode-choisie" aria-hidden="true" style={{ transform: `translate(calc(${n % 3} * (100% + 8px)), ${Math.floor(n / 3) * 52}px)` }} />
        {cases.map((c, k) => <button key={k} type="button" role="radio" aria-checked={k === i} onClick={() => (select(), onChange(c.p), onFini?.())} className="periode-case presse">{c.nom}</button>)}
        <button type="button" role="radio" aria-checked={libre} aria-label={libre ? `Dates : ${nomDePeriode(value!)}. Les changer` : 'Choisir les dates'} onClick={() => void ouvrir('deux')} className="periode-case presse"><CalendarDays size={16} strokeWidth={2.4} aria-hidden="true" /> Dates</button>
      </div>
      {libre && (
        <div className="anim-fondu mt-2 grid grid-cols-2 gap-2">
          {(['du', 'au'] as const).map((q) => <button key={q} type="button" onClick={() => void ouvrir(q)} className="presse budget-choix min-h-12 rounded-full px-2 text-sous font-semibold"><span className="text-brume">{q === 'du' ? 'Du' : 'Au'}</span> {jour(value![q])}</button>)}
        </div>
      )}
      {calendrier === 'deux' && <ChoixDate titre="Quelles dates" value={!value ? '' : value.au < auj ? value.au : auj} periode={value} min={min} max={max} onPeriode={(p) => (onChange(p), onFini?.())} onClose={() => setCalendrier(null)} />}
      {(calendrier === 'du' || calendrier === 'au') && libre && (
        <ChoixDate titre={calendrier === 'du' ? 'Du' : 'Au'} value={value![calendrier]} min={calendrier === 'au' ? value!.du : min} max={calendrier === 'du' ? value!.au : max} onChoisir={(iso) => onChange({ ...value!, [calendrier]: iso })} onClose={() => setCalendrier(null)} />
      )}
    </div>
  )
}
