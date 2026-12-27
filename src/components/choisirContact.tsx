// Ajouter quelqu'un sans rien retaper : « Choisir dans mes contacts », et les champs qui vont avec. Le même sur la page Urgences et
// sur la fiche « En cas d'urgence » d'un proche (Elisa, 27 déc. : « tu peux faire la partie contact aussi »).
import { BookUser, ChevronRight } from 'lucide-react'
import { tap } from '../lib/haptic'
import { pont } from '../lib/pont'

/** Le répertoire du téléphone : dans l'appli iPhone, la fiche Contacts d'Apple (NidooPlugin.swift : rien à autoriser) ;
 *  sur le web, là où le navigateur sait l'ouvrir (Contact Picker : Chrome sur Android). Dans les deux cas, on ne reçoit
 *  que la personne et le numéro choisis. Ailleurs (Safari), le bouton n'apparaît pas. null : refermé sans choisir. */
type Choisi = { nom: string; numero: string | null } | null
type ContactPicker = { select: (proprietes: string[], options?: { multiple?: boolean }) => Promise<{ name?: string[]; tel?: string[] }[]> }
export function repertoire(): (() => Promise<Choisi>) | null {
  const iphone = pont
  if (iphone) {
    return async () => {
      const r = await iphone.choisirContact()
      return r.annule ? null : { nom: r.nom ?? '', numero: r.numero || null }
    }
  }
  if (typeof navigator === 'undefined') return null
  const web = (navigator as Navigator & { contacts?: Partial<ContactPicker> }).contacts
  if (!web || typeof web.select !== 'function') return null
  const picker = web as ContactPicker
  return async () => {
    const [p] = await picker.select(['name', 'tel'], { multiple: false })
    return p ? { nom: p.name?.[0] ?? '', numero: p.tel?.[0] ?? null } : null
  }
}

export const CHAMP = 'h-[52px] w-full rounded-[14px] border border-[#E3DFEB] bg-carte px-4 text-corps text-encre outline-hidden placeholder:text-brume focus:border-teinte focus:ring-2 focus:ring-teinte/15'
export const ETIQUETTE = 'mb-1.5 block px-1 text-corps font-semibold text-encre'
/** Les deux façons de ne rien retaper (la famille, le répertoire) : la ligne lilas de l'interface d'Elisa. */
export const CHOIX = 'presse flex min-h-[56px] w-full items-center gap-3 rounded-[16px] bg-teinte-doux px-4 text-left text-teinte-fonce'

/** La ligne qui ouvre le répertoire ; `onChoix` reçoit le nom, et le numéro s'il y en a un. */
export function BoutonContacts({ ouvrir, onChoix, className = '' }: { ouvrir: () => Promise<Choisi>; onChoix: (nom: string, numero: string | null) => void; className?: string }) {
  const choisir = async () => {
    tap()
    try {
      const p = await ouvrir()
      // (le numéro réduit à ses chiffres et au + : un répertoire y glisse parfois des espaces ou des marques invisibles)
      if (p) onChoix(p.nom.trim(), p.numero?.replace(/[^\d+]/g, '') || null)
    } catch {
      /* refermé sans choisir, ou pas de répertoire ici */
    }
  }
  return (
    <button type="button" onClick={() => void choisir()} className={`${CHOIX} ${className}`}>
      <BookUser size={21} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 text-corps font-semibold leading-tight">Choisir dans mes contacts</span>
      <ChevronRight size={19} strokeWidth={2.5} className="shrink-0" aria-hidden="true" />
    </button>
  )
}
