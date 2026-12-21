// Ce qui accompagne la carte du repas, sur la Maison : le nom et les repères d'un plat, et le petit menu « ⋮ ».
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { duree, preparationDe } from '../lib/etapes'
import { recetteDe, type Menu } from '../lib/menus'
import type { Recette } from '../lib/recettes'

/** « 1 h · Facile » */
export function detailsDe(r: Recette | null): string {
  const p = r ? preparationDe(r.id) : null
  return p ? `${duree(p.minutes)} · ${p.difficulte === 'facile' ? 'Facile' : 'Moyen'}` : ''
}
export const nomDe = (m: Menu) => recetteDe(m)?.nom ?? m.titre ?? ''

export type ActionBulle = { label: string; icone: ReactNode; go: () => void; rouge?: boolean }
/** Un petit menu qui s'ouvre sous son bouton (« ⋮ »), au-dessus s'il n'y a pas la place ; toucher ailleurs le ferme.
 *  À poser dans <AuDessus> : il passe devant tout l'écran. */
export function MenuBulle({ bouton, label, actions, onClose }: { bouton: HTMLElement; label: string; actions: ActionBulle[]; onClose: () => void }) {
  const fond = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [ou, setOu] = useState<{ right: number; top: number; haut: boolean } | null>(null)
  useLayoutEffect(() => {
    if (!fond.current || !menu.current) return
    const f = fond.current.getBoundingClientRect()
    const b = bouton.getBoundingClientRect()
    const h = menu.current.offsetHeight
    // la barre des onglets recouvre le bas de l'écran
    const nav = document.querySelector('.nidoo-nav-bouton')?.getBoundingClientRect().top ?? f.bottom
    const haut = b.bottom + 2 + h > Math.min(f.bottom, nav) - 12
    setOu({ right: Math.max(12, f.right - b.right), top: (haut ? b.top - h - 2 : b.bottom + 2) - f.top, haut })
  }, [bouton])
  const fermer = useRef(onClose)
  fermer.current = onClose
  useEffect(() => {
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true })
    // à côté du menu : c'est le fond qui ferme, au clic (fermé dès l'appui, le toucher ouvrait aussi ce qui est dessous) ;
    // ailleurs (la barre des onglets) : il se ferme, et l'onglet s'ouvre
    const dehors = (e: PointerEvent) => { if (!fond.current?.contains(e.target as Node)) fermer.current() }
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Tab') return e.preventDefault(), fermer.current(), bouton.focus({ preventScroll: true })
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      const l = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
      l[(l.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length]?.focus()
    }
    document.addEventListener('pointerdown', dehors, true)
    document.addEventListener('keydown', touche)
    return () => {
      document.removeEventListener('pointerdown', dehors, true)
      document.removeEventListener('keydown', touche)
    }
  }, [bouton])
  return (
    <div ref={fond} data-sortie="bulle" className="absolute inset-0 z-40 touch-none" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={menu} role="menu" aria-label={label} className={`${ou ? 'bulle-menu' : 'invisible'} absolute min-w-[212px] overflow-hidden rounded-[18px] bg-carte p-1.5 shadow-[0_0_0_1px_rgba(60,56,82,0.08),0_16px_40px_-12px_rgba(32,27,46,0.32)]`}
        style={ou ? { right: ou.right, top: ou.top, transformOrigin: ou.haut ? 'bottom right' : 'top right' } : { right: 0, top: 0 }}>
        {actions.map((x) => (
          <button key={x.label} type="button" role="menuitem" onClick={() => (onClose(), x.go())}
            className={`presse-ligne flex min-h-11 w-full items-center gap-2.5 rounded-[13px] px-3 text-left text-sous font-semibold outline-hidden ${x.rouge ? 'text-[#C0392B]' : 'text-encre'}`}>
            <span className={`shrink-0 ${x.rouge ? '' : 'text-teinte-fonce'}`} aria-hidden="true">{x.icone}</span>
            {x.label}
          </button>
        ))}
      </div>
    </div>
  )
}
