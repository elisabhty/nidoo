// Le haut des courses (Elisa, 27 déc., choisi parmi trois propositions) : un seul champ, et trois niveaux. Écrire un article ;
// une recette entière, derrière « + » ou dès qu'on touche le champ ; Rayons, Suggestions et Historique en simples mots gris.
import { BookOpen, ChevronRight, History, LayoutGrid, Paperclip, Plus, Sparkles, X } from 'lucide-react'
import { useEffect, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { select, tap } from '../lib/haptic'
import { apresClavier } from './ui'

export type AidesDesCourses = { rayons: () => void; suggestions: () => void; historique: () => void; /** les suggestions sont dépliées */ depliees: boolean }
// (le clavier ne se ferme pas sous le doigt : il se range une fois la ligne choisie, puis la feuille s'ouvre)
const garder = (e: PointerEvent) => e.preventDefault()

/** Rayons, Suggestions, Historique : des aides, sans couleur ni relief. */
export function MotsGris({ aides, avant }: { aides: AidesDesCourses; /** ce qui se ferme d'abord (le menu du « + ») */ avant?: () => void }) {
  const mot = (icone: ReactNode, nom: string, go: () => void, deplie?: boolean) => (
    <button type="button" onPointerDown={avant && garder} onClick={() => (select(), avant?.(), apresClavier(go))} {...(deplie === undefined ? {} : { 'aria-expanded': deplie, 'aria-controls': 'course-suggestions' })}
      className={`presse course-raccourci flex min-h-11 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-1.5 text-note font-semibold transition-colors duration-200 max-[360px]:px-1 ${deplie ? 'text-teinte-fonce' : 'text-brume'}`}>
      <span className="shrink-0 max-[360px]:hidden" aria-hidden="true">{icone}</span>{nom}
    </button>
  )
  return (
    <div className="flex justify-between">
      {mot(<LayoutGrid size={16} strokeWidth={2.2} />, 'Rayons', aides.rayons)}
      {mot(<Sparkles size={16} strokeWidth={2.2} />, 'Suggestions', aides.suggestions, aides.depliees)}
      {mot(<History size={16} strokeWidth={2.2} />, 'Historique', aides.historique)}
    </div>
  )
}

/** « + », à gauche du champ : il ouvre et referme le menu, même quand on a commencé à écrire. */
export const BoutonPlus = ({ ouvert, onToucher }: { ouvert: boolean; onToucher: () => void }) => (
  <button type="button" aria-label={ouvert ? 'Fermer' : 'Autres façons d’ajouter'} aria-expanded={ouvert} aria-controls="courses-plus" onPointerDown={garder} onClick={() => (select(), onToucher())} className="presse -ml-2 grid h-12 w-11 shrink-0 place-items-center">
    <span className={`relative grid h-8 w-8 place-items-center rounded-full transition-colors duration-200 ${ouvert ? 'bg-teinte text-white' : 'bg-teinte-doux text-teinte-fonce'}`}>
      <Plus size={18} strokeWidth={2.6} aria-hidden="true" className={`absolute transition-[opacity,transform] duration-200 motion-reduce:transition-none ${ouvert ? 'rotate-45 opacity-0' : ''}`} />
      <X size={17} strokeWidth={2.6} aria-hidden="true" className={`absolute transition-[opacity,transform] duration-200 motion-reduce:transition-none ${ouvert ? '' : '-rotate-45 opacity-0'}`} />
    </span>
  </button>
)

/** Le menu, sous le champ, par-dessus la page : rien ne bouge dessous. Un toucher ailleurs le ferme, sans rien bloquer. */
export function MenuPlus({ ouvert, zone, onFermer, onImporter, onRecettes, aides }: { ouvert: boolean; zone: RefObject<HTMLElement | null>; onFermer: () => void; onImporter: () => void; onRecettes: () => void; aides: AidesDesCourses }) {
  useEffect(() => {
    if (!ouvert) return
    const ailleurs = (e: Event) => { if (!zone.current?.contains(e.target as Node)) onFermer() }
    const echap = (e: KeyboardEvent) => { if (e.key === 'Escape') onFermer() }
    document.addEventListener('pointerdown', ailleurs)
    document.addEventListener('keydown', echap)
    return () => (document.removeEventListener('pointerdown', ailleurs), document.removeEventListener('keydown', echap))
  }, [ouvert]) // eslint-disable-line react-hooks/exhaustive-deps
  const ligne = (icone: ReactNode, mot: string, aide: string, go: () => void) => (
    <button type="button" onPointerDown={garder} onClick={() => (tap(), onFermer(), apresClavier(go))} className="presse flex min-h-[56px] w-full items-center gap-3 px-3 py-2 text-left">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" aria-hidden="true">{icone}</span>
      <span className="min-w-0 flex-1"><span className="block text-corps font-bold leading-tight text-encre">{mot}</span><span className="mt-0.5 block text-note leading-tight text-brume">{aide}</span></span>
      <ChevronRight size={17} className="shrink-0 text-brume" aria-hidden="true" />
    </button>
  )
  return (
    <div id="courses-plus" role="group" aria-label="Autres façons d’ajouter" className={`absolute inset-x-0 top-full z-30 mt-1.5 origin-top overflow-hidden rounded-[20px] bg-carte pt-1 shadow-[0_12px_40px_rgba(29,26,43,0.22)] transition-[opacity,transform,visibility] duration-200 motion-reduce:transition-none ${ouvert ? '' : 'invisible -translate-y-1 scale-[0.98] opacity-0'}`}>
      {ligne(<Paperclip size={18} strokeWidth={2.2} />, 'Importer une recette', 'Lien, photo, PDF ou texte', onImporter)}
      {ligne(<BookOpen size={18} strokeWidth={2.2} />, 'Nos recettes', 'Celles de Nidoo et les vôtres', onRecettes)}
      <div className="mx-3 border-t border-trait" />
      <MotsGris aides={aides} avant={onFermer} />
    </div>
  )
}
