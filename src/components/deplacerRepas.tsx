// Déplacer un plat dans la semaine (Elisa, 17 déc. : « si on est le soir, on peut pas le déplacer à la matinée, c'est déjà
// passé. Soit le lendemain, soit dans la semaine… Est-ce qu'on peut faire drag and drop ? »). La même petite semaine, un
// jour par ligne, midi et soir : on la touche (« Déplacer », « Garder les restes »), ou elle arrive sous le doigt dès
// qu'on soulève un plat d'un appui long, et on le lâche dessus. Ce qui est passé ne se touche pas ; un repas déjà pris
// dit son plat, et les deux s'échangent.
import { Moon, Sun } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { isoJour, plusJours } from '../lib/cours'
import { choc, select } from '../lib/haptic'
import { creneauEnClair, creneauxRestes, dateDe, estAccompagnement, JOURS, joursOuPoser, platsDu, recetteDe, repasPasse, type Creneau, type Menu, type Repas } from '../lib/menus'
import { Vignette } from './menus'
import { nomDe } from './repasMaison'
import { surEcran } from './surEcran'
import { Sheet } from './ui'

const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const cleDe = (c: Creneau) => `${c.jour}|${c.repas}`
const REPAS: Repas[] = ['midi', 'soir']
/** Le plat d'un repas, d'abord ; à défaut, l'entrée ou le dessert. */
const principal = (l: Menu[]) => l.find((m) => !estAccompagnement(recetteDe(m))) ?? l[0]

function PetiteSemaine({ jours, menus, maintenant, de, ouvert, lue, vise, onChoisir }: {
  jours: string[]; menus: Menu[]; maintenant: Date
  /** d'où vient le plat */
  de: Creneau
  ouvert: (c: Creneau) => boolean
  /** la semaine de ce jour est arrivée */
  lue: (jour: string) => boolean
  /** le repas sous le doigt */
  vise?: Creneau | null
  onChoisir?: (c: Creneau) => void
}) {
  const auj = isoJour(maintenant)
  const demain = isoJour(plusJours(maintenant, 1))
  return (
    <div data-petite-semaine className="grid grid-cols-[64px_1fr_1fr] gap-1.5">
      <span />
      {REPAS.map((r) => (
        <span key={r} className="flex items-center justify-center gap-1 pb-0.5 text-mini font-bold text-brume">
          {r === 'midi' ? <Sun size={13} strokeWidth={2.5} aria-hidden="true" /> : <Moon size={13} strokeWidth={2.5} aria-hidden="true" />}{r === 'midi' ? 'Midi' : 'Soir'}
        </span>
      ))}
      {jours.map((jour) => {
        const d = dateDe(jour)
        return [
          <span key={jour} className="flex min-w-0 flex-col justify-center leading-none">
            <span className="text-mini font-bold">{jour === auj ? 'Auj.' : jour === demain ? 'Demain' : JOURS[(d.getDay() + 6) % 7]}</span>
            <span className="mt-1 text-[11px] font-semibold text-brume">{d.getDate()}</span>
          </span>,
          ...REPAS.map((repas) => {
            const c = { jour, repas }
            const k = cleDe(c)
            const ici = k === cleDe(de)
            const m = principal(platsDu(menus, jour, repas))
            const ok = ouvert(c) && !ici && lue(jour)
            const dessous = !!vise && cleDe(vise) === k
            const dit = `${majuscule(creneauEnClair(c, maintenant))}, ${ici ? 'là où il est' : !ouvert(c) ? (repasPasse(c, maintenant) ? 'passé' : 'pas possible') : m ? `déjà prévu : ${nomDe(m)}` : 'libre'}`
            return (
              <button key={k} type="button" data-creneau={k} disabled={!ok} aria-label={dit} onClick={() => onChoisir?.(c)}
                className={`presse flex h-[42px] min-w-0 items-center gap-1.5 rounded-[13px] px-2 text-left text-[12px] font-semibold leading-[1.15] transition-[background-color,box-shadow] duration-150 ${
                  dessous ? `bg-teinte text-white shadow-[0_6px_16px_-6px_rgba(104,64,204,0.7)] ${m ? '' : 'justify-center'}`
                  : ici ? 'bg-teinte-doux text-teinte-fonce'
                  : !ouvert(c) ? 'justify-center text-brume/55'
                  : !lue(jour) ? 'animate-pulse bg-doux motion-reduce:animate-none'
                  : m ? 'bg-carte text-encre shadow-[inset_0_0_0_1px_rgba(60,56,82,0.14)]'
                  : 'justify-center border-[1.5px] border-dashed border-[#CFC4EC] text-teinte-fonce'}`}>
                {!ouvert(c) && !ici ? (repasPasse(c, maintenant) ? 'Passé' : '') : !lue(jour) ? null : m ? (
                  <>
                    <span className="shrink-0 text-[17px] leading-none" aria-hidden="true">{recetteDe(m)?.emoji ?? '🍽️'}</span>
                    <span className="line-clamp-2 min-w-0 flex-1 [overflow-wrap:anywhere]">{nomDe(m)}</span>
                  </>
                ) : dessous ? 'Ici' : 'Libre'}
              </button>
            )
          }),
        ]
      })}
    </div>
  )
}

/** « Déplacer » et « Garder les restes » : on touche le repas où ça va. `lot` : un plat, ou tout le repas. */
export function DeplacerSheet({ lot, restes = false, menus, maintenant, lue, onChoisir, onClose }: { lot: Menu[]; restes?: boolean; menus: Menu[]; maintenant: Date; lue: (jour: string) => boolean; onChoisir: (c: Creneau) => void; onClose: () => void }) {
  const m = principal(lot)
  const possibles = restes ? creneauxRestes(m, maintenant) : []
  const jours = restes ? [...new Set(possibles.map((c) => c.jour))] : joursOuPoser(m.jour, maintenant)
  const ouvert = (c: Creneau) => (restes ? possibles.some((x) => cleDe(x) === cleDe(c)) : !repasPasse(c, maintenant))
  const echange = !restes && !repasPasse(m, maintenant) && lot.some((x) => !estAccompagnement(recetteDe(x))) && jours.some((jour) => REPAS.some((repas) => ouvert({ jour, repas }) && cleDe({ jour, repas }) !== cleDe(m) && platsDu(menus, jour, repas).length))
  return (
    <Sheet title={restes ? 'Garder les restes' : 'Déplacer'} onClose={onClose}>
      <div className="mb-4 mt-1 flex items-center gap-3">
        <Vignette r={recetteDe(m)} titre={m.titre} taille={46} grand />
        <p className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sous font-bold leading-snug">{nomDe(m)}{lot.length > 1 ? ` + ${lot.length - 1}` : ''}</span>
          <span className="block text-note text-brume">{restes ? 'Pour quel repas ?' : majuscule(creneauEnClair(m, maintenant))}</span>
        </p>
      </div>
      <PetiteSemaine jours={jours} menus={menus} maintenant={maintenant} de={m} ouvert={ouvert} lue={lue} onChoisir={onChoisir} />
      {(echange || restes) && <p className="mt-3 text-center text-mini leading-snug text-brume">{restes ? 'Au frigo, trois jours au plus.' : 'Sur un repas déjà prévu, les deux plats s’échangent.'}</p>}
    </Sheet>
  )
}

// ───────── Glisser-déposer ─────────

type Glisse = { m: Menu; x: number; y: number; dx: number; dy: number; largeur: number; /** le repas sous le doigt */ cible: Creneau | null; /** sous le doigt, un repas où il ne peut pas aller */ ferme: boolean; /** le doigt est sur la petite semaine : le plat se fait petit, on voit où on le lâche */ dessus: boolean; /** la petite semaine est en haut de l'écran */ haut: boolean; /** le doigt a bougé */ bouge: boolean }

/** Un appui long soulève un plat (un petit retour haptique), puis il suit le doigt jusqu'à un repas de la petite semaine,
 *  un repas de la page ou un jour de la bande. Relâché sans avoir bougé : la même semaine s'ouvre, à toucher. */
export function useGlisser(racine: RefObject<HTMLElement | null>, actions: { ouvert: (c: Creneau) => boolean; deposer: (m: Menu, c: Creneau) => void; surPlace: (m: Menu) => void }) {
  const [glisse, setGlisse] = useState<Glisse | null>(null)
  const g = useRef<Glisse | null>(null)
  const etat = useRef<{ x0: number; y0: number; timer: number; actif: boolean; pid: number } | null>(null)
  /** on vient de lâcher un plat : le « clic » qui suit n'en est pas un */
  const pose = useRef(false)
  const a = useRef(actions)
  a.current = actions
  const maj = (x: Glisse | null) => {
    g.current = x
    setGlisse(x)
  }
  // Pendant qu'un plat est soulevé, la page ne défile pas sous le doigt. Safari n'écoute, pour un geste, que ce qui était
  // déjà branché quand il a commencé : branché une fois le plat soulevé, ce « non » arrivait trop tard, la page partait
  // et le plat retombait (Elisa, 17 déc. : « est-ce qu'on peut faire drag and drop ? » : il y était, sans marcher).
  useEffect(() => {
    const el = racine.current
    if (!el) return
    const bloque = (e: TouchEvent) => void (etat.current?.actif && e.cancelable && e.preventDefault())
    // lâché, il n'y a pas de toucher en plus : ce « clic » tombait sur la feuille qui vient de s'ouvrir, et la refermait
    const sansClic = (e: TouchEvent) => void (pose.current && e.cancelable && e.preventDefault())
    el.addEventListener('touchmove', bloque, { passive: false })
    el.addEventListener('touchend', sansClic, { passive: false })
    return () => {
      el.removeEventListener('touchmove', bloque)
      el.removeEventListener('touchend', sansClic)
    }
  }, [racine])
  const sous = (x: number, y: number, m: Menu): Pick<Glisse, 'cible' | 'ferme' | 'dessus'> => {
    const el = document.elementFromPoint(x, y)
    const dessus = !!el?.closest('[data-petite-semaine]')
    const c = el?.closest<HTMLElement>('[data-creneau]')?.dataset.creneau?.split('|')
    const jour = c ? undefined : el?.closest<HTMLElement>('[data-jour]')?.dataset.jour
    // un jour de la bande : le même repas, ou l'autre quand celui-là est passé
    const autre: Repas = m.repas === 'soir' ? 'midi' : 'soir'
    const vu: Creneau | null = c ? { jour: c[0], repas: c[1] as Repas } : jour ? [m.repas, autre].map((repas) => ({ jour, repas })).find(a.current.ouvert) ?? { jour, repas: m.repas } : null
    if (!vu || cleDe(vu) === cleDe(m)) return { cible: null, ferme: false, dessus }
    const ok = a.current.ouvert(vu)
    return { cible: ok ? vu : null, ferme: !ok, dessus }
  }
  const fin = (lacher: boolean) => {
    const e = etat.current
    etat.current = null
    if (!e) return
    window.clearTimeout(e.timer)
    const x = g.current
    if (!e.actif || !x) return
    pose.current = true
    window.setTimeout(() => (pose.current = false), 60)
    maj(null)
    if (!lacher) return
    if (!x.bouge) window.setTimeout(() => a.current.surPlace(x.m), 80)
    else if (x.cible) a.current.deposer(x.m, x.cible)
    else if (x.ferme) choc()
  }
  // (le plat soulevé peut disparaître de la page en route, un proche l'a retiré : on écoute aussi la fin du geste d'ici)
  const enCours = !!glisse
  useEffect(() => {
    if (!enCours) return
    const leve = () => fin(true)
    const rate = () => fin(false)
    window.addEventListener('pointerup', leve)
    window.addEventListener('pointercancel', rate)
    return () => {
      window.removeEventListener('pointerup', leve)
      window.removeEventListener('pointercancel', rate)
    }
  }, [enCours]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => window.clearTimeout(etat.current?.timer), [])

  const proprietes = (m: Menu) => ({
    onPointerDown: (ev: React.PointerEvent<HTMLElement>) => {
      if (ev.button !== 0 || !ev.isPrimary || (ev.target as HTMLElement).closest('button[data-sans-glisser]')) return
      const el = ev.currentTarget
      const x0 = ev.clientX
      const y0 = ev.clientY
      const soulever = () => {
        const e = etat.current
        if (!e) return
        e.actif = true
        const r = el.getBoundingClientRect()
        select()
        maj({ m, x: x0, y: y0, dx: x0 - r.left, dy: y0 - r.top, largeur: r.width, cible: null, ferme: false, dessus: false, haut: y0 > window.innerHeight / 2, bouge: false })
      }
      etat.current = { x0, y0, actif: false, pid: ev.pointerId, timer: window.setTimeout(soulever, ev.pointerType === 'mouse' ? 160 : 320) }
    },
    onPointerMove: (ev: React.PointerEvent<HTMLElement>) => {
      const e = etat.current
      if (!e || e.pid !== ev.pointerId) return
      const loin = Math.hypot(ev.clientX - e.x0, ev.clientY - e.y0) > 9
      if (!e.actif) {
        // on bouge avant l'appui long : c'est qu'on fait défiler la page
        if (loin) {
          window.clearTimeout(e.timer)
          etat.current = null
        }
        return
      }
      const x = g.current
      if (!x || (!x.bouge && !loin)) return
      ev.preventDefault()
      const s = sous(ev.clientX, ev.clientY, m)
      if (s.cible && (!x.cible || cleDe(s.cible) !== cleDe(x.cible))) select()
      maj({ ...x, ...s, bouge: true, x: ev.clientX, y: ev.clientY })
    },
    onPointerUp: () => fin(true),
    onPointerCancel: () => fin(false),
    onContextMenu: (ev: React.MouseEvent) => ev.preventDefault(),
    // le plat qu'on vient de lâcher n'ouvre pas sa recette
    onClickCapture: (ev: React.MouseEvent) => {
      if (!pose.current) return
      ev.preventDefault()
      ev.stopPropagation()
    },
  })
  return { glisse, proprietes }
}

/** Le plat soulevé suit le doigt, et la petite semaine arrive du côté de l'écran où le doigt n'est pas. */
export function PlatSouleve({ glisse, menus, maintenant, jours, lue }: { glisse: Glisse; menus: Menu[]; maintenant: Date; /** les jours où il peut aller */ jours: string[]; lue: (jour: string) => boolean }) {
  const { m, cible, dessus, haut } = glisse
  // elle tient dans la moitié de l'écran : sur un petit iPhone, les premiers jours seulement (« Déplacer » les montre tous)
  const lignes = Math.max(3, Math.min(jours.length, Math.floor((window.innerHeight / 2 - 84) / 48)))
  const enFace = cible && !repasPasse(m, maintenant) && !estAccompagnement(recetteDe(m)) ? platsDu(menus, cible.jour, cible.repas).find((x) => !estAccompagnement(recetteDe(x))) : undefined
  return surEcran(
    <>
      <div className="anim-fondu pointer-events-none absolute inset-0 z-[78] bg-[#201b2e]/20" aria-hidden="true" />
      <div className="anim-fondu absolute inset-x-3 z-[80] rounded-[26px] bg-carte p-3.5 shadow-[0_24px_60px_-18px_rgba(32,27,46,0.5)]" style={haut ? { top: 'calc(var(--sat) + 8px)' } : { bottom: 'calc(var(--sab) + 8px)' }}>
        <p role="status" className="mb-2 truncate text-center text-sous font-bold">
          {cible ? <>{majuscule(creneauEnClair(cible, maintenant))}{enFace && <span className="font-semibold text-brume">, échangé avec {nomDe(enFace)}</span>}</> : 'Glisse-le sur un repas'}
        </p>
        <PetiteSemaine jours={jours.slice(0, lignes)} menus={menus} maintenant={maintenant} de={m} ouvert={(c) => !repasPasse(c, maintenant)} lue={lue} vise={cible} />
      </div>
      {dessus ? (
        <div className="pointer-events-none fixed z-[90]" style={{ left: glisse.x - 24, top: glisse.y - 62 }}>
          <span className="anim-pop block rounded-[16px] shadow-[0_14px_30px_-10px_rgba(40,20,90,0.6)]"><Vignette r={recetteDe(m)} titre={m.titre} taille={48} grand /></span>
        </div>
      ) : (
        <div className="pointer-events-none fixed z-[90] flex min-h-[58px] items-center gap-2.5 rounded-[18px] bg-carte p-1.5 pr-3 shadow-[0_18px_40px_-12px_rgba(40,20,90,0.45)]"
          style={{ left: glisse.x - glisse.dx, top: glisse.y - Math.min(glisse.dy, 40), width: glisse.largeur, transform: 'scale(1.03) rotate(-1.2deg)' }}>
          <Vignette r={recetteDe(m)} titre={m.titre} />
          <span className="line-clamp-2 text-sous font-bold leading-snug">{nomDe(m)}</span>
        </div>
      )}
    </>,
  )
}
