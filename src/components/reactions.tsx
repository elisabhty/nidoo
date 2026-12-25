// Les réactions du fil, à l'écran : leur image, la planche de toutes les réactions, et qui a réagi.
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Heart, Plus } from 'lucide-react'
import { FEUTRINE, PANDA, RAPIDES, CLAVIER, premierEmoji, reaction, recentes, retenir, type Reac } from '../lib/reactions'
import { select, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { FamilyState, Moment } from '../lib/types'
import { StickerImg } from './stickers'
import { surEcran } from './surEcran'
import { Art, Avatar, Btn, Sheet } from './ui'

/** Réagir à une publication (ou retirer sa réaction), tout de suite à l'écran. */
export function useReagir() {
  const { state, run } = useHome()
  return (mo: Moment, cle: string | null) => {
    select()
    if (cle) retenir(cle)
    void run(
      (api) => api.react(mo, state.me.id, cle),
      undefined,
      (st: FamilyState) => ({ ...st, reactions: [...st.reactions.filter((r) => !(r.moment_id === mo.id && r.member_id === st.me.id)), ...(cle ? [{ moment_id: mo.id, member_id: st.me.id, emoji: cle }] : [])] }),
    )
  }
}

/** Une réaction : une image du panda, un émoji en feutrine, ou un émoji du clavier. */
export function ReactionImg({ r, size }: { r: Reac; size: number }) {
  if (r.art) return <Art name={r.art} size={size} />
  if (r.sticker) return <StickerImg cle={r.sticker} className="block shrink-0 object-contain" style={{ width: size, height: size }} />
  return (
    <span className="flex shrink-0 select-none items-center justify-center leading-none" style={{ width: size, height: size, fontSize: Math.round(size * 0.84) }} aria-hidden="true">
      {r.emoji}
    </span>
  )
}

function Case({ r, ma, onChoix, taille = 40 }: { r: Reac; ma?: string; onChoix: (cle: string) => void; taille?: number }) {
  const choisie = ma === r.cle
  return (
    <button
      onClick={() => onChoix(r.cle)}
      aria-label={r.emoji ? `Réagir avec ${r.emoji}` : r.label}
      aria-pressed={choisie}
      className={`reaction-case flex aspect-square w-full items-center justify-center rounded-[16px] transition-colors ${choisie ? 'bg-teinte-doux ring-2 ring-teinte/50' : ''}`}
    >
      <ReactionImg r={r} size={taille} />
    </button>
  )
}

function Partie({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="mt-4 first:mt-0">
      <h3 className="mb-1.5 px-1 text-note font-semibold text-brume">{titre}</h3>
      {children}
    </section>
  )
}

/** Toutes les réactions : les dernières utilisées, le panda, la feutrine, les émojis du clavier, et n'importe quel autre. */
export function ToutesReactions({ ma, onChoix, onClose }: { ma?: string; onChoix: (cle: string | null) => void; onClose: () => void }) {
  const [autre, setAutre] = useState('')
  const recents = useMemo(() => recentes().map((c) => reaction(c)!).filter(Boolean), [])
  const tape = premierEmoji(autre)
  const choisir = (cle: string) => {
    select()
    onChoix(ma === cle ? null : cle)
  }
  return (
    <Sheet
      title="Réagir"
      tall
      onClose={onClose}
      footer={
        ma ? (
          <Btn kind="gris" onClick={() => { tap(); onChoix(null) }}>
            Retirer ma réaction
          </Btn>
        ) : undefined
      }
    >
      {recents.length > 0 && (
        <Partie titre="Récentes">
          <div className="grid grid-cols-6 gap-1">{recents.slice(0, 6).map((r) => <Case key={r.cle} r={r} ma={ma} onChoix={choisir} />)}</div>
        </Partie>
      )}
      <Partie titre="Le panda">
        <div className="grid grid-cols-6 gap-1">{[...RAPIDES, ...PANDA].map((r) => <Case key={r.cle} r={r} ma={ma} onChoix={choisir} />)}</div>
      </Partie>
      <Partie titre="En feutrine">
        <div className="grid grid-cols-6 gap-1">{FEUTRINE.map((r) => <Case key={r.cle} r={r} ma={ma} onChoix={choisir} />)}</div>
      </Partie>
      <Partie titre="Émojis">
        {/* n'importe quel autre : le clavier des émojis de l'iPhone */}
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (tape) choisir(tape)
          }}
        >
          <input
            value={autre}
            onChange={(e) => setAutre(e.target.value.slice(0, 32))}
            placeholder="Un autre émoji 🙂"
            aria-label="Un autre émoji"
            enterKeyHint="done"
            autoComplete="off"
            className="min-h-11 min-w-0 flex-1 rounded-full bg-carte px-4 text-corps shadow-carte outline-hidden placeholder:text-brume focus:ring-2 focus:ring-teinte/40"
          />
          <button type="submit" disabled={!tape} className="presse ios-primary btn-desactive flex h-11 shrink-0 items-center gap-1.5 rounded-full pl-3 pr-4 text-sous font-bold text-white">
            {tape && <span className="text-[20px] leading-none">{tape}</span>}
            Réagir
          </button>
        </form>
        <p className="mt-1.5 px-1 text-note text-brume">{autre.trim() && !tape ? 'Seulement un émoji.' : 'Touche 🌐 ou 🙂 sur le clavier pour trouver tous les émojis.'}</p>
        <div className="mt-3 grid grid-cols-8 gap-0.5">{CLAVIER.map((e) => <Case key={e} r={reaction(e)!} ma={ma} onChoix={choisir} taille={30} />)}</div>
      </Partie>
    </Sheet>
  )
}

/** Qui a réagi, et comment (en touchant les réactions sous une publication). Pour une adresse de la Wishlist
 *  (Elisa, 21 déc.) : ses réactions (`liste`), et qui l'aime (`aiment`, un cœur). */
export function QuiAReagi({ momentId, liste, aiment = [], onClose }: { momentId?: string; liste?: { member_id: string; emoji: string }[]; aiment?: string[]; onClose: () => void }) {
  const { state } = useHome()
  const { me, members, reactions } = state
  const membre = (id: string) => members.find((x) => x.id === id) ?? (id === me.id ? me : undefined)
  const source = liste ?? reactions.filter((r) => r.moment_id === momentId)
  const reacs = source.filter((r) => reaction(r.emoji)).map((r) => ({ r: reaction(r.emoji)!, id: r.member_id }))
  // une ligne par personne : son cœur, sa réaction, ou les deux
  const ids = [...new Set([...aiment, ...reacs.map((x) => x.id)])]
  const toutes = ids
    .map((id) => ({ m: membre(id), r: reacs.find((x) => x.id === id)?.r ?? null, aime: aiment.includes(id) }))
    .filter((x) => x.m)
    .sort((a, b) => (a.m!.id === me.id ? -1 : b.m!.id === me.id ? 1 : 0))
  const sortes = [...new Map(toutes.filter((x) => x.r).map((x) => [x.r!.cle, x.r!])).values()]
  const nbAiment = toutes.filter((x) => x.aime).length
  const [filtre, setFiltre] = useState<string | null>(null)
  const vues = filtre === '♥' ? toutes.filter((x) => x.aime) : filtre ? toutes.filter((x) => x.r?.cle === filtre) : toutes
  return (
    <Sheet title="Réactions" onClose={onClose}>
      {sortes.length + (nbAiment ? 1 : 0) > 1 && (
        <div className="no-bar -mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Trier les réactions">
          <button onClick={() => { select(); setFiltre(null) }} aria-pressed={!filtre} className={`presse flex h-10 shrink-0 items-center rounded-full px-3.5 text-note font-bold ${!filtre ? 'bg-teinte text-white' : 'bg-carte text-encre shadow-carte'}`}>
            Toutes · {toutes.length}
          </button>
          {nbAiment > 0 && (
            <button onClick={() => { select(); setFiltre('♥') }} aria-pressed={filtre === '♥'} aria-label={`J’aime : ${nbAiment}`} className={`presse flex h-10 shrink-0 items-center gap-1.5 rounded-full pl-2.5 pr-3 text-note font-bold ${filtre === '♥' ? 'bg-teinte text-white' : 'bg-carte text-encre shadow-carte'}`}>
              <Heart size={18} strokeWidth={2.4} fill="currentColor" className={filtre === '♥' ? '' : 'text-[#C2456E]'} aria-hidden="true" />
              {nbAiment}
            </button>
          )}
          {sortes.map((r) => (
            <button key={r.cle} onClick={() => { select(); setFiltre(r.cle) }} aria-pressed={filtre === r.cle} aria-label={`${r.emoji ?? r.label} : ${toutes.filter((x) => x.r?.cle === r.cle).length}`} className={`presse flex h-10 shrink-0 items-center gap-1 rounded-full pl-2 pr-3 text-note font-bold ${filtre === r.cle ? 'bg-teinte text-white' : 'bg-carte text-encre shadow-carte'}`}>
              <ReactionImg r={r} size={24} />
              {toutes.filter((x) => x.r?.cle === r.cle).length}
            </button>
          ))}
        </div>
      )}
      <div className="overflow-hidden rounded-groupe bg-carte shadow-carte">
        {vues.map(({ r, m, aime }, i) => (
          <div key={m!.id} className={`flex min-h-[58px] items-center gap-3 px-4 ${i ? 'border-t border-trait' : ''}`}>
            <Avatar m={m!} size={38} />
            <span className="min-w-0 flex-1 truncate text-corps font-semibold">{m!.id === me.id ? 'Toi' : m!.display_name}</span>
            <span className="flex items-center gap-1.5 text-note text-brume">
              {r && !r.emoji && <span className="max-w-[110px] truncate">{r.label}</span>}
              {aime && <Heart size={24} strokeWidth={2.4} fill="currentColor" className="text-[#C2456E]" aria-label="J’aime" />}
              {r && <ReactionImg r={r} size={32} />}
            </span>
          </div>
        ))}
      </div>
    </Sheet>
  )
}

/** Les cinq réactions du panda, la sienne si elle vient d'ailleurs, et « + » pour toutes les autres : posées au-dessus
 *  du bouton qui les ouvre, sur tout l'écran (une carte qui coupe ce qui dépasse ne les cache pas). */
export function ChoixRapide({ ancre, ma, onChoix, onPlus, onClose }: { ancre: HTMLElement; ma?: string; onChoix: (cle: string | null) => void; onPlus: () => void; onClose: () => void }) {
  const mienne = reaction(ma)
  const liste = mienne && !RAPIDES.some((r) => r.cle === mienne.cle) ? [...RAPIDES, mienne] : RAPIDES
  const boite = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<CSSProperties | null>(null)
  useLayoutEffect(() => {
    const cadre = (ancre.closest('.app-frame') as HTMLElement | null) ?? document.body
    const f = cadre.getBoundingClientRect()
    const a = ancre.getBoundingClientRect()
    const l = boite.current?.offsetWidth ?? 300
    const left = Math.max(8, Math.min(a.left - f.left - 6, f.width - l - 8))
    // au-dessus du bouton ; trop près du haut, en dessous
    setPlace(a.top - f.top > 80 ? { left, bottom: f.bottom - a.top + 6 } : { left, top: a.bottom - f.top + 6 })
  }, [ancre])
  return surEcran(
    <>
      <button type="button" className="absolute inset-0 z-60 cursor-default" aria-label="Fermer les réactions" onClick={onClose} />
      <div ref={boite} data-sortie="bulle" className={`absolute z-61 flex items-center gap-0.5 rounded-full bg-white p-1.5 shadow-[0_12px_32px_rgba(29,26,43,0.24)] ${place ? 'anim-pop' : 'invisible left-0 top-0'}`} style={place ?? undefined} role="group" aria-label="Choisir une réaction">
        {place && liste.map((r, i) => (
          <button
            key={r.cle}
            type="button"
            onClick={() => onChoix(ma === r.cle ? null : r.cle)}
            aria-label={r.emoji ? `Réagir avec ${r.emoji}` : r.label}
            aria-pressed={ma === r.cle}
            className={`reaction-choix flex h-11 items-center justify-center rounded-full ${liste.length > 5 ? 'w-[42px]' : 'w-11'} ${ma === r.cle ? 'bg-teinte-doux' : ''}`}
            style={{ animationDelay: `${i * 0.035}s` }}
          >
            <ReactionImg r={r} size={32} />
          </button>
        ))}
        {!place && liste.map((r) => <span key={r.cle} className={`block h-11 ${liste.length > 5 ? 'w-[42px]' : 'w-11'}`} />)}
        <button type="button" onClick={onPlus} aria-label="Plus de réactions" className="reaction-choix ml-0.5 flex h-11 w-11 items-center justify-center rounded-full" style={{ animationDelay: `${liste.length * 0.035}s` }}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-remplissage text-encre">
            <Plus size={20} strokeWidth={2.6} />
          </span>
        </button>
      </div>
    </>,
  )
}
