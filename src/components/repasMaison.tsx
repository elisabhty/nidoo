// Ce qui s'ouvre depuis la carte « on mange quoi ? » de la Maison (maquette d'Elisa, 15 déc.) : « Mettre au menu »
// demande quand et pour combien ; « ⋮ » modifie ou retire le plat ; « Mes repas » montre ce qui est prévu, et mène à
// l'onglet « Repas ».
import { CalendarDays, CalendarPlus, Check, ChevronRight, Minus, Plus } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { duree, preparationDe } from '../lib/etapes'
import { select, tap } from '../lib/haptic'
import { creneauEnClair, creneauEnDeux, nombreDeRepas, platsDu, prochainsCreneaux, recetteDe, type Creneau, type Menu } from '../lib/menus'
import type { Recette } from '../lib/recettes'
import { Vignette } from './menus'
import { Btn, Sheet } from './ui'

/** « 1 h · Facile » */
export function detailsDe(r: Recette | null): string {
  const p = r ? preparationDe(r.id) : null
  return p ? `${duree(p.minutes)} · ${p.difficulte === 'facile' ? 'Facile' : 'Moyen'}` : ''
}
const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
export const nomDe = (m: Menu) => recetteDe(m)?.nom ?? m.titre ?? ''

/** Quand, et pour combien. `plat` : il est déjà au menu, on le modifie. */
export function MettreAuMenuSheet({ recette, plat, depart, menus, personnes, maintenant, onValider, onClose }: {
  recette: Recette | null; plat?: Menu | null; depart: Creneau; menus: Menu[]; /** toute la maison */ personnes: number; maintenant: Date
  onValider: (c: Creneau, portions: number | null, bouton: Element) => void; onClose: () => void
}) {
  // les cases ne changent pas sous le doigt si 14 h sonne pendant qu'on choisit
  const [cases] = useState(() => {
    const l = prochainsCreneaux(maintenant)
    return l.some((c) => c.jour === depart.jour && c.repas === depart.repas) ? l : [depart, ...l].slice(0, 3)
  })
  const [choix, setChoix] = useState(depart)
  const [n, setN] = useState(plat?.portions ?? personnes)
  const bas = useRef<HTMLDivElement>(null)
  // un autre plat à ce repas-là : on le dit, les deux seront servis
  const deja = platsDu(menus, choix.jour, choix.repas).filter((m) => m.id !== plat?.id)
  const nom = recette?.nom ?? plat?.titre ?? ''
  const rond = 'presse grid h-11 w-11 shrink-0 place-items-center rounded-full disabled:opacity-35'
  return (
    <Sheet title={plat ? 'Modifier le repas' : 'Planifier un repas'} onClose={onClose}
      footer={
        <div ref={bas}>
          <Btn onClick={() => onValider(choix, n === personnes ? null : n, bas.current!)}>
            <Check size={19} strokeWidth={3} aria-hidden="true" /> Valider ce repas
          </Btn>
        </div>
      }>
      <div className="-mt-1 flex items-center gap-3.5">
        <Vignette r={recette} titre={plat?.titre} taille={56} />
        <div className="min-w-0 flex-1">
          <p className="font-rond text-titre3 leading-[1.18]">{nom}</p>
          {recette && <p className="mt-0.5 text-note text-brume">{detailsDe(recette)}</p>}
        </div>
      </div>
      <p id="repas-quand" className="mt-5 text-note font-semibold text-brume">On le mange quand{' '}?</p>
      <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-labelledby="repas-quand">
        {cases.map((c) => {
          const on = c.jour === choix.jour && c.repas === choix.repas
          const [haut, dessous] = creneauEnDeux(c, maintenant)
          return (
            <button key={`${c.jour}${c.repas}`} type="button" aria-pressed={on} onClick={() => (select(), setChoix(c))}
              className={`presse flex min-h-[60px] flex-col items-center justify-center rounded-[16px] px-1 text-center transition-[background-color,box-shadow,color] duration-200 ${on ? 'bg-teinte-doux text-teinte-fonce shadow-[0_0_0_2px_var(--color-teinte)]' : 'bg-carte text-encre shadow-carte'}`}>
              <span className="text-note font-bold leading-tight">{haut}</span>
              <span className={`mt-0.5 text-note leading-tight ${on ? '' : 'text-brume'}`}>{dessous}</span>
            </button>
          )
        })}
      </div>
      {deja.length > 0 && (
        <p key={deja[0].id} className="anim-fondu mt-2.5 text-note leading-snug text-brume">
          Déjà prévu : <b className="font-semibold text-encre">{deja.map(nomDe).join(', ')}</b>. Ce plat s’ajoutera.
        </p>
      )}
      <div className="mt-4 flex items-center gap-2 rounded-[18px] bg-carte py-3 pl-4 pr-3 shadow-carte" role="group" aria-label={`Pour ${n} personne${n > 1 ? 's' : ''}`}>
        <div className="min-w-0 flex-1">
          <p className="text-sous font-bold">Convives à table</p>
          <p className="text-note leading-snug text-brume">Les quantités s’ajustent</p>
        </div>
        <button type="button" disabled={n <= 1} onClick={() => (select(), setN(n - 1))} aria-label="Une personne de moins" className={`${rond} bg-neutre text-encre`}><Minus size={18} strokeWidth={2.6} /></button>
        <span key={n} className="anim-fondu min-w-7 text-center font-rond text-[19px] font-bold tabular-nums" aria-live="polite">{n}</span>
        <button type="button" disabled={n >= 30} onClick={() => (select(), setN(n + 1))} aria-label="Une personne de plus" className={`${rond} bg-teinte-doux text-teinte-fonce`}><Plus size={18} strokeWidth={2.6} /></button>
      </div>
    </Sheet>
  )
}

/** « Mes repas à venir » : ce qui est prévu, dans l'ordre. Rien encore : on invite à planifier le premier, avec l'idée
 *  du moment. */
export function RepasAVenirSheet({ menus, personnes, maintenant, ajoute, idee, onRecette, onPlanifier, onSemaine, onClose }: {
  /** à venir, dans l'ordre */ menus: Menu[]; personnes: number; maintenant: Date; /** celui qu'on vient d'ajouter */ ajoute: string | null; idee: Recette | null
  onRecette: (m: Menu) => void; onPlanifier: () => void; onSemaine: () => void; onClose: () => void
}) {
  const n = nombreDeRepas(menus)
  return (
    <Sheet title="Mes repas à venir" onClose={onClose}
      footer={
        <div className="space-y-2">
          {!n && idee && <Btn onClick={onPlanifier}><CalendarPlus size={18} strokeWidth={2.4} aria-hidden="true" /> Planifier ce repas</Btn>}
          <Btn kind="teinte" onClick={onSemaine}><CalendarDays size={18} strokeWidth={2.4} aria-hidden="true" /> Organiser ma semaine</Btn>
        </div>
      }>
      {n ? (
        <>
          <p className="text-center text-note text-brume">{n} repas planifié{n > 1 ? 's' : ''}</p>
          <ul className="mt-3 space-y-2.5">
            {menus.map((m) => {
              const r = recetteDe(m)
              const neuf = m.id === ajoute
              const details = detailsDe(r)
              return (
                <li key={m.id}>
                  <button type="button" disabled={!r} onClick={() => (tap(), onRecette(m))} aria-label={`${majuscule(creneauEnClair(m, maintenant))}, pour ${m.portions ?? personnes} : ${nomDe(m)}${r ? '. Voir la recette' : ''}`}
                    className={`presse flex w-full items-center gap-3 rounded-[18px] p-2.5 pr-3 text-left ${neuf ? 'bg-teinte-doux/55 shadow-[0_0_0_1.5px_var(--color-teinte)]' : 'bg-carte shadow-carte'}`}>
                    <Vignette r={r} titre={m.titre} taille={54} batch={m.batch} pret={!!m.pret} />
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[11.5px] font-bold uppercase leading-snug tracking-[0.06em] ${neuf ? 'text-teinte-fonce' : 'text-brume'}`}>{creneauEnClair(m, maintenant)} · {m.portions ?? personnes} pers.</span>
                      <span className="mt-0.5 block font-rond text-appel font-bold leading-[1.2]">{nomDe(m)}</span>
                      {details && <span className="mt-0.5 block text-note leading-snug text-brume">{details}</span>}
                    </span>
                    {neuf ? <span className="shrink-0 rounded-full bg-teinte px-2.5 py-1 text-mini font-bold text-white">Ajouté</span> : r && <ChevronRight size={17} strokeWidth={2.4} className="shrink-0 text-pale" aria-hidden="true" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      ) : (
        <div className="pb-1 text-center">
          <p className="-mt-1 font-rond text-titre3">Planifie ton premier repas</p>
          <p className="mx-auto mt-1 max-w-[290px] text-note text-brume">{idee ? 'Rien de prévu pour l’instant. On commence par celui-ci ?' : 'Rien de prévu pour l’instant.'}</p>
          {idee && (
            <div className="mt-4 flex items-center gap-3 rounded-[18px] bg-carte p-2.5 pr-3.5 text-left shadow-carte">
              <Vignette r={idee} taille={54} />
              <span className="min-w-0 flex-1">
                <span className="block font-rond text-appel font-bold leading-[1.2]">{idee.nom}</span>
                <span className="mt-0.5 block text-note text-brume">{detailsDe(idee)}</span>
              </span>
            </div>
          )}
        </div>
      )}
    </Sheet>
  )
}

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
    <div ref={fond} className="absolute inset-0 z-40 touch-none" onClick={(e) => e.target === e.currentTarget && onClose()}>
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
