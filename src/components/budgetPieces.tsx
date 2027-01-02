// Les petites pièces partagées par les écrans du budget : l'image d'une catégorie, un total qui défile jusqu'à sa valeur.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, House, PenLine } from 'lucide-react'
import { euro, euroSigne, FAMILLES_POSTES, posteDe, postesFrequents, type Depense, type Poste } from '../lib/budget'
import { artDuBudget } from '../lib/enveloppes'
import { animationsCalmes } from '../lib/fete'
import { select } from '../lib/haptic'
import type { Member } from '../lib/types'
import { ajusterNom, Avatar, choisir, montrerDans } from './ui'

export const ImagePoste = ({ poste, taille, className = '' }: { poste: Poste; taille: number; className?: string }) => (
  <img src={`./art/${posteDe(poste).art}.webp`} alt="" width={taille} height={taille} draggable={false} className={`shrink-0 select-none object-contain ${className}`} style={{ width: taille, height: taille }} />
)

/** Toutes les catégories (2 janv.) : d'abord les plus utilisées dans cette maison, puis « Tout voir », par familles. Sans `choisi`, ce sont de
 *  simples boutons (ranger un article ailleurs). `petit` : en bas d'une feuille, où la hauteur est comptée. */
export function ChoixPoste({ choisi, depenses, sauf = [], petit = false, onChoisir }: { choisi?: Poste; depenses: readonly Depense[]; sauf?: readonly Poste[]; petit?: boolean; onChoisir: (k: Poste) => void }) {
  const [tout, setTout] = useState(false), boite = useRef<HTMLDivElement>(null)
  const frequents = postesFrequents(depenses, choisi ?? null, 11 + sauf.length).filter((k) => !sauf.includes(k)).slice(0, petit ? 7 : 11)
  const autres = FAMILLES_POSTES.flatMap((f) => f.postes).filter((p) => !frequents.includes(p.k) && !sauf.includes(p.k))
  const grille = 'grid grid-cols-4 gap-x-1 gap-y-1.5 max-[359px]:grid-cols-3', taille = petit ? 46 : 58
  const nomCase = 'mt-0.5 max-w-full truncate text-[13px] font-semibold text-[#4a4458]'
  const une = (k: Poste) => (
    <button key={k} type="button" {...(choisi ? { role: 'radio', 'aria-checked': choisi === k } : {})} onClick={() => onChoisir(k)} className={`presse flex min-w-0 flex-col items-center rounded-[18px] px-px pb-2 pt-1.5 ${choisi === k ? 'budget-choix-on' : ''}`}>
      <ImagePoste poste={k} taille={taille} /><span ref={ajusterNom} className={nomCase}>{posteDe(k).nom}</span>
    </button>
  )
  return (
    <div ref={boite} {...(choisi ? { role: 'radiogroup' } : { role: 'group' })} aria-label="Pour quoi" className={tout && petit ? 'no-bar -mx-1 max-h-[46vh] overflow-y-auto overscroll-contain px-1' : ''}>
      {!tout ? (
        <div className={grille}>
          {frequents.map(une)}
          <button type="button" aria-expanded={false} onClick={() => { select(); setTout(true); if (!petit) window.setTimeout(() => montrerDans(boite.current, 'start'), 60) }} aria-label={`Voir les ${frequents.length + autres.length} catégories`} className="presse flex min-w-0 flex-col items-center rounded-[18px] px-0.5 pb-2 pt-1.5">
            <span className="grid grid-cols-2 place-items-center rounded-[16px] bg-[#f3edff]" style={{ width: taille, height: taille, padding: 3 }} aria-hidden="true">{autres.slice(0, 4).map((p) => <ImagePoste key={p.k} poste={p.k} taille={(taille - 8) / 2} />)}</span>
            <span className={`${nomCase} text-teinte-fonce!`}>Tout voir</span>
          </button>
        </div>
      ) : (
        <div className="anim-fondu">
          {FAMILLES_POSTES.map((f) => { const l = f.postes.filter((p) => !sauf.includes(p.k)); return l.length > 0 && <div key={f.nom} role="group" aria-label={f.nom}><p className="px-1.5 pb-1 pt-2.5 text-note font-bold text-brume" aria-hidden="true">{f.nom}</p><div className={grille}>{l.map((p) => une(p.k))}</div></div> })}
        </div>
      )}
    </div>
  )
}

/** Le total, qui défile jusqu'à sa nouvelle valeur : c'est lui qui dit que le ticket est noté. `exact` : avec les centimes ; `signe` :
 *  un remboursement se lit « +25 € », comme dans la liste. */
export function Montant({ c, className = '', exact = false, signe = false }: { c: number; className?: string; exact?: boolean; signe?: boolean }) {
  const [vu, setVu] = useState(c)
  const de = useRef(c)
  useEffect(() => {
    const debut = de.current, t0 = performance.now()
    if (debut === c || animationsCalmes()) return void (de.current = c, setVu(c))
    let r = 0
    const pas = (t: number) => {
      const p = Math.min(1, (t - t0) / 700), v = debut + (c - debut) * (1 - (1 - p) ** 3)
      de.current = p === 1 ? c : v
      setVu(de.current)
      if (p < 1) r = requestAnimationFrame(pas)
    }
    r = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(r)
  }, [c])
  const dit = signe ? euroSigne : euro
  return <span className={className}><span aria-hidden="true">{dit(Math.round(vu), !exact)}</span><span className="sr-only">{dit(c)}</span></span>
}

/** L'image d'un budget (« la plage ») ; null : la maison. */
export const ImageBudget = ({ image, taille, className = '' }: { image: string | null; taille: number; className?: string }) => (
  <img src={`./art/${artDuBudget(image)}.webp`} alt="" width={taille} height={taille} draggable={false} className={`shrink-0 select-none object-contain ${className}`} style={{ width: taille, height: taille }} />
)

/** Quitter sans perdre ce qu'on vient d'écrire : rester est le grand bouton (Josette, 71 ans, allait toucher « Quitter »). */
export const quitterQuandMeme = async (title: string, message: string, quitter: string) =>
  (await choisir({ title, message, actions: [{ label: 'Continuer' }, { label: quitter }], confirmation: { icone: <PenLine size={24} strokeWidth={2.3} />, second: true } })) === 1
export const autresComptes = (membres: readonly Member[], moi: string) => membres.filter((m) => m.user_id && m.id !== moi)
export const Tetes = ({ l, taille }: { l: readonly Member[]; taille: number }) => (
  <span className="flex shrink-0 items-center">
    {l.slice(0, l.length > 4 ? 3 : 4).map((m, i) => <span key={m.id} className={`rounded-full bg-carte p-[2px] ${i ? '-ml-2.5' : ''}`}><Avatar m={m} size={taille} /></span>)}
    {l.length > 4 && <span className="-ml-2.5 grid shrink-0 place-items-center rounded-full bg-[#f3edff] text-[10.5px] font-bold text-teinte-fonce shadow-[0_0_0_2px_#fff]" style={{ width: taille, height: taille }}>+{l.length - 3}</span>}
  </span>
)

export const Champ = ({ nom, ouvert, children, onClick }: { nom: string; ouvert?: boolean; children: ReactNode; onClick: () => void }) => (
  <button type="button" aria-expanded={ouvert} onClick={onClick} className="budget-ligne presse-ligne flex min-h-[54px] w-full items-center gap-3 px-4 text-left">
    <span className="flex-1 text-corps text-brume">{nom}</span><span className="flex min-w-0 items-center gap-2 text-corps font-semibold">{children}</span><ChevronDown size={16} className={`shrink-0 text-brume transition-transform duration-300 ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
  </button>
)
export const Rond = ({ on }: { on: boolean }) => <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${on ? 'bg-vert text-white' : 'budget-rond text-transparent'}`}><Check size={16} strokeWidth={3.2} aria-hidden="true" /></span>

/** Qui le voit, une personne par ligne ; « Toute la maison » dès qu'il y en a deux. */
export function ChoixPersonnes({ autres, avec, onChange }: { autres: readonly Member[]; avec: readonly string[]; onChange: (l: string[]) => void }) {
  const tous = avec.length === autres.length
  return (
      <>
        {autres.length > 1 && (
          <button type="button" role="checkbox" aria-checked={tous} onClick={() => (select(), onChange(tous ? [] : autres.map((m) => m.id)))} className={`budget-ligne budget-qui presse-ligne flex min-h-[62px] w-full items-center gap-3 px-3.5 text-left ${tous ? 'budget-qui-on' : ''}`}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f6f2ff] text-teinte-fonce"><House size={19} strokeWidth={2.3} aria-hidden="true" /></span><span className="flex-1 text-corps font-semibold">Toute la maison</span><Rond on={tous} />
          </button>
        )}
        {autres.map((m, i) => {
          const on = avec.includes(m.id)
          return (
            <button key={m.id} type="button" role="checkbox" aria-checked={on} onClick={() => (select(), onChange(on ? avec.filter((x) => x !== m.id) : [...avec, m.id]))} style={{ transitionDelay: `${(i + 1) * 45}ms` }} className={`budget-ligne budget-qui presse-ligne flex min-h-[62px] w-full items-center gap-3 px-3.5 text-left ${on ? 'budget-qui-on' : ''}`}>
              <Avatar m={m} size={40} /><span className="min-w-0 flex-1 truncate text-corps font-semibold">{m.display_name}</span><Rond on={on} />
            </button>
          )
        })}
      </>
  )
}
