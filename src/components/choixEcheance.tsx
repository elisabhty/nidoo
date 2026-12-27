// L'échéance d'une tâche (Elisa, 14 déc. : « on voit la date limite s'il y en a une ») : un jour, facultatif. Dans
// « Ajouter une tâche » et « Modifier la tâche » : aujourd'hui, demain, ou un autre jour (le calendrier de
// l'iPhone). Sur la ligne : « Aujourd'hui », « Demain », « Ven. 18 déc. », « En retard · lun. 7 déc. ».
import { heureLocale } from '../langues/dates'
import type { PointerEvent, ReactNode } from 'react'
import { CalendarDays, Clock, Repeat } from 'lucide-react'
import { select } from '../lib/haptic'
import { isoDe } from '../lib/moisGrille'
import { couleurPuce } from '../lib/puces'

/** Le jour d'une échéance « AAAA-MM-JJ », à minuit ici. */
export function jourEcheance(iso: string): Date {
  const [a, m, j] = iso.split('-').map(Number)
  return new Date(a, (m || 1) - 1, j || 1)
}

/** Dans combien de jours (négatif : en retard). */
export function joursAvantEcheance(iso: string, ref = new Date()): number {
  const d = jourEcheance(iso)
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate())) / 86400000)
}

/** Ce qu'on en dit sur la ligne, et si ça presse (aujourd'hui en violet, en retard en corail : .echeance-presse). */
export function echeanceDite(iso: string, ref = new Date()): { texte: string; presse: boolean; retard?: boolean } {
  const n = joursAvantEcheance(iso, ref)
  const court = jourEcheance(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(/^./, (c) => c.toUpperCase())
  if (n < 0) return { texte: `En retard · ${court}`, presse: true, retard: true }
  if (n === 0) return { texte: 'Aujourd’hui', presse: true }
  if (n === 1) return { texte: 'Demain', presse: false }
  return { texte: court, presse: false }
}

/** « 18h00 » : l'heure d'une tâche, comme partout dans l'appli. */
export const heureCourte = (h: string) => heureLocale(+h.slice(0, 2), +h.slice(3, 5)) ?? `${Number(h.slice(0, 2))}h${h.slice(3)}`

/** Le signe d'une échéance sur une ligne de tâche. `rythme` : elle revient (« Tous les lundis »), deux flèches à la place
 *  du calendrier. */
export function Echeance({ iso, heure, rythme, className = '' }: { iso: string; heure?: string | null; rythme?: string | null; className?: string }) {
  const d = echeanceDite(iso)
  const Signe = rythme ? Repeat : CalendarDays
  return (
    <span className={`flex w-fit items-center gap-1 text-note font-semibold ${d.presse ? 'echeance-presse' : 'text-brume'} ${className}`} data-retard={d.retard}>
      <Signe size={13} strokeWidth={2.4} className="shrink-0" aria-hidden="true" /> {d.texte}{heure && ` · ${heureCourte(heure)}`}
      {rythme && <span className="sr-only">, {rythme.toLowerCase()}</span>}
    </span>
  )
}

export function ChoixEcheance({ value, onChange, heure, onHeure, onPointerDown, disabled = false, grand = false, sansDate = false, suite }: {
  value: string | null
  onChange: (iso: string | null) => void
  /** son heure (Elisa, 26 déc.), une fois le jour choisi : le téléphone sonne à ce moment-là */
  heure?: string | null
  onHeure?: (h: string | null) => void
  onPointerDown?: (e: PointerEvent) => void
  disabled?: boolean
  grand?: boolean
  /** « Pas de date » en premier, quand la fiche a la place : l'enlever se voit */
  sansDate?: boolean
  /** à la suite des jours, sur la même rangée (« Répéter ») */
  suite?: ReactNode
}) {
  const auj = new Date()
  const demain = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() + 1)
  // pas de pastille « Aucune » dans la carte d'ajout (déjà haute, clavier ouvert) : on retouche le jour choisi pour
  // l'enlever ; un autre jour s'efface dans le calendrier de l'iPhone
  const rapides = [
    { iso: isoDe(auj), label: 'Aujourd’hui' },
    { iso: isoDe(demain), label: 'Demain' },
  ]
  const autre = !!value && !rapides.some((r) => r.iso === value)
  const puce = (on: boolean) =>
    `presse flex ${grand ? 'min-h-11' : 'min-h-[38px]'} shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sous font-semibold ${couleurPuce(on)}`
  return (
    // dans la fiche, quatre pastilles : deux rangées égales (« Autre jour » restait seul en dessous)
    <div role="group" aria-label="Échéance" className={sansDate ? 'grid grid-cols-2 gap-1.5 [&>*]:justify-center' : 'flex flex-wrap gap-1.5'}>
      {sansDate && (
        <button type="button" disabled={disabled} onPointerDown={onPointerDown} onClick={() => (select(), onChange(null))} aria-pressed={!value} className={puce(!value)}>Pas de date</button>
      )}
      {rapides.map((r) => (
        <button key={r.label} type="button" disabled={disabled} onPointerDown={onPointerDown} onClick={() => (select(), onChange(value === r.iso ? null : r.iso))} aria-pressed={value === r.iso} className={puce(value === r.iso)}>
          {r.label}
        </button>
      ))}
      {/* un autre jour : le calendrier de l'iPhone, posé sur la pastille */}
      <label className={`relative ${puce(autre)} ${disabled ? 'opacity-50' : ''}`}>
        <CalendarDays size={15} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />
        {autre && value ? jourEcheance(value).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(/^./, (c) => c.toUpperCase()) : 'Autre jour'}
        <input
          type="date"
          aria-label="Choisir un autre jour"
          disabled={disabled}
          min={isoDe(auj)}
          value={value ?? ''}
          onChange={(e) => (select(), onChange(/^\d{4}-\d{2}-\d{2}$/.test(e.target.value) ? e.target.value : null))}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
      {/* son heure, seulement quand elle a un jour ; elle s'efface dans l'horloge de l'iPhone */}
      {value && onHeure && (
        <label className={`relative ${puce(!!heure)} ${sansDate ? 'col-span-2' : ''} ${disabled ? 'opacity-50' : ''}`}>
          <Clock size={15} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />
          {heure ? `Rappel à ${heureCourte(heure)}` : 'Ajouter une heure'}
          <input
            type="time"
            aria-label="L’heure du rappel"
            disabled={disabled}
            value={heure ?? ''}
            onChange={(e) => (select(), onHeure(/^\d{2}:\d{2}$/.test(e.target.value) ? e.target.value : null))}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
      )}
      {suite}
    </div>
  )
}
