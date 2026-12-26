import { type MouseEvent, type MutableRefObject, type ReactNode } from 'react'

/** Deux cibles indépendantes : le rond valide, le texte et l'avatar ouvrent la fiche.
 * Les courses gardent leur bouton unique dans Organize. Le premier enfant du bouton
 * reste le rond, pour les animations bravo et rebond. */
export function ZonesTache({
  titre, fait = false, occupee, editing, coche, children, onCocher, onModifier, cible,
  hauteur = 'min-h-[54px] py-2', classeContenu = '', visee = false,
}: {
  titre: string
  fait?: boolean
  occupee: boolean
  editing: boolean
  coche: ReactNode
  children: ReactNode
  onCocher: (e: MouseEvent<HTMLButtonElement>) => void
  onModifier: () => void
  cible?: MutableRefObject<HTMLButtonElement | null>
  hauteur?: string
  classeContenu?: string
  visee?: boolean
}) {
  const contenu = `flex min-w-0 flex-1 self-stretch items-center gap-2 pl-1.5 pr-3 text-left ${hauteur} ${classeContenu}`
  return (
    <>
      <button
        type="button"
        ref={cible}
        data-coche-tache
        data-visee={visee ? '' : undefined}
        onClick={onCocher}
        disabled={occupee}
        aria-pressed={fait}
        aria-label={`${fait ? 'Décocher' : 'Cocher'} ${titre}`}
        className={`presse coche-tactile flex w-[50px] shrink-0 self-stretch items-center justify-center pl-4 pr-1.5 ${hauteur} ${visee ? 'outline-none!' : ''}`}
      >
        {coche}
      </button>
      {editing ? (
        <div className={contenu}>{children}</div>
      ) : (
        <button type="button" onClick={onModifier} disabled={occupee} aria-label={`Modifier ${titre}`} className={`presse-ligne [--pl-gauche:-3px] ${contenu}`}>
          {children}
        </button>
      )}
    </>
  )
}

/** Le texte d'une tâche n'est plus dans le bouton du rond ; le rebond vise
 * néanmoins le rond. Pour les courses, le bouton unique garde son comportement. */
export function rondDepuisTitre(cible: Element): Element | null | undefined {
  return cible.closest('[data-ligne-tache]')?.querySelector('[data-coche-tache]')?.firstElementChild
    ?? cible.closest('button')?.firstElementChild
}
