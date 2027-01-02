import { useLangue } from '../langues'
import { lireTournee, type Idee } from '../lib/tournee'
import { ImageIdee } from '../components/imageIdee'
import { ChartNoAxesColumn, Check, ChevronDown, ImagePlus, Pause, Play, Plus, Video, X } from 'lucide-react'
import { ouvrirChoixPhoto } from '../lib/phototheque'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { accompagnerDepli, Avatar, Btn, choisir, clavierRange, Sheet, useHauteurQuiTient, montrerDans, Nombre } from '../components/ui'
import { defilePilote } from '../lib/defilementVolet'
import { filmerVideo, prendrePhoto } from '../components/appareil'
import { ApercuVideo, CoupeVideo, useVideoAPreparer } from '../components/videos'
import { dureeEnMots, VIDEO_FIL_MAX_S } from '../lib/video'
import { compressImage } from '../lib/util'
import { select, tap } from '../lib/haptic'
import { useConfort } from '../lib/confort'
import { apercuMedia, apercuPersonnalise, extraireLienMedia, liensMedia, masqueLienActuel, texteSansLien } from '../lib/lienMedia'
import { ApercuLienCompose, CarteLienFil } from '../components/CarteLienFil'
import { texteLong } from '../lib/suite'
import { useHome } from '../lib/store'
import { reponsesDe, type Member, type Moment } from '../lib/types'

// Ce qui fait une publication du fil : le texte et ses liens, l'aperçu du premier lien, les vocaux, les sondages, la
// photo ; et l'enregistreur de vocaux. Le fil lui-même (un fil d'actualité, façon Facebook, depuis le 27 novembre) est
// dans FilFamilial.tsx ; il n'y a plus de bulles de discussion.

export const heure = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
export const jour = (iso: string) => {
  const d = new Date(iso)
  const a = new Date()
  a.setHours(0, 0, 0, 0)
  const j = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - a.getTime()) / 86400000)
  if (j === 0) return 'Aujourd’hui'
  if (j === -1) return 'Hier'
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase())
}
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

// ───────── Les liens ─────────

/** Un texte long, dans le fil : huit lignes (line-clamp-[8], plus bas), puis « Voir plus » ; il lui en faut plus de
 *  douze pour se replier (on ne cache pas trois lignes derrière un bouton qui en prend deux). */
const LIGNES_SANS_REPLI = 12

/** Le texte d'une publication, toujours à la même taille (Elisa, 2 déc. : « trop grands, les caractères » — un texte
 *  court publié seul s'écrivait en 22 px demi-gras, comme un titre, à côté des autres en 16 px).
 *  emojis : rien que des émojis, publiés seuls (« ❤️ », « 😂😂 ») — eux gardent leur taille, un peu plus grande.
 *  repli : dans le fil, un texte long se replie à huit lignes et « Voir plus » le déplie (Elisa, 2 déc. : « mettre
 *  voir plus quand il y en a trop ») — un long récit prenait tout l'écran et repoussait le reste du fil. */
export function Texte({ body, mine, emojis = false, repli = false, taille = 'text-appel' }: { body: string; mine: boolean; emojis?: boolean; repli?: boolean; taille?: string }) {
  const p = useRef<HTMLParagraphElement>(null)
  const boite = useRef<HTMLDivElement>(null)
  const regle = useRef<HTMLSpanElement>(null)
  const [long, setLong] = useState(false)
  const [ouvert, setOuvert] = useState(false)
  const mesure = useRef(false) // la dernière mesure (ce que vaut « long »)
  const { grand: gros } = useConfort()
  // (la hauteur du texte entier se lit même replié : scrollHeight compte les lignes cachées)
  useLayoutEffect(() => {
    const el = p.current
    if (!repli || !el) return
    // sans mise en page (le fil est monté mais caché, on est sur un autre onglet), rien à mesurer : null
    const lire = () => (el.clientWidth ? texteLong(el.scrollHeight, parseFloat(getComputedStyle(el).lineHeight), LIGNES_SANS_REPLI) : null)
    const mesurer = (toutDeSuite = false) => {
      const l = lire()
      if (l === null || l === mesure.current) return
      mesure.current = l
      if (toutDeSuite) flushSync(() => setLong(l))
      else setLong(l)
    }
    mesurer()
    let ici = true
    void document.fonts?.ready.then(() => ici && mesurer())
    // La largeur change, ou le fil revient à l'écran avec une publication arrivée entre-temps : on remesure avant
    // l'image suivante (flushSync), sinon le texte entier s'affiche le temps d'une image, puis se replie — un saut.
    // On observe une règle sans hauteur, pas le texte : sa taille ne bouge pas quand le texte se replie (observer
    // le texte ferait tourner l'observateur sur lui-même).
    const r = regle.current
    const o = r && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => mesurer(true)) : null
    if (r) o?.observe(r)
    return () => {
      ici = false
      o?.disconnect()
    }
  }, [repli, body, gros])
  // déplié : le texte s'allonge d'un seul mouvement (rien ne saute en dessous)
  const avant = useRef<number | null>(null)
  useLayoutEffect(() => {
    const b = boite.current
    const de = avant.current
    avant.current = null
    if (!b || de === null || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const vers = b.getBoundingClientRect().height
    if (Math.abs(vers - de) < 1) return
    b.style.overflow = 'hidden'
    b.style.height = `${de}px`
    void b.offsetHeight
    b.style.transition = 'height 0.32s cubic-bezier(0.32, 0.72, 0, 1)'
    b.style.height = `${vers}px`
    const fin = () => {
      b.style.transition = ''
      b.style.height = ''
      b.style.overflow = ''
    }
    const t = window.setTimeout(fin, 360)
    return () => {
      window.clearTimeout(t)
      fin()
    }
  }, [ouvert])
  const replie = repli && long && !ouvert
  const morceaux: (string | { url: string; txt: string })[] = []
  let i = 0
  for (const m of liensMedia(body)) {
    if (m.debut > i) morceaux.push(body.slice(i, m.debut))
    morceaux.push({ url: m.url, txt: m.brut })
    i = m.fin
  }
  if (i < body.length) morceaux.push(body.slice(i))
  const texte = (
    <p ref={p} tabIndex={repli && long ? -1 : undefined} className={`whitespace-pre-wrap wrap-break-word ${emojis ? 'text-[22px] leading-[29px]' : taille} ${replie ? 'line-clamp-8' : ''} ${repli && long ? 'outline-hidden' : ''}`}>
      {morceaux.map((x, k) =>
        typeof x === 'string' ? (
          x.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') // pas de « ? » tout seul en début de ligne
        ) : (
          <a key={k} href={x.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className={`wrap-anywhere underline decoration-2 underline-offset-2 ${mine ? 'text-white' : 'text-teinte-fonce'}`}>
            {x.txt}
          </a>
        ),
      )}
    </p>
  )
  if (!repli) return texte
  return (
    <div ref={boite}>
      <span ref={regle} aria-hidden="true" className="block h-0" />
      {texte}
      {replie && (
        <button
          type="button"
          data-haptique="non"
          onClick={() => {
            select()
            avant.current = boite.current?.getBoundingClientRect().height ?? null
            // le bouton s'en va : la lecture (VoiceOver) reprend sur le texte, pas dans le vide
            p.current?.focus({ preventScroll: true })
            setOuvert(true)
          }}
          aria-label="Voir plus : lire toute la publication"
          className="presse -mb-1.5 flex min-h-11 items-center gap-0.5 text-sous font-bold text-teinte-fonce"
        >
          Voir plus
          <ChevronDown size={15} strokeWidth={2.8} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

// ───────── Les vocaux ─────────

/** Une onde « au hasard » mais toujours la même pour un vocal sans onde enregistrée. */
function ondeDe(mo: Moment, n = 32) {
  const src = mo.ondes?.length ? mo.ondes : Array.from({ length: n }, (_, i) => 30 + ((mo.id.charCodeAt(i % mo.id.length) * (i + 7)) % 60))
  return Array.from({ length: n }, (_, i) => src[Math.floor((i * src.length) / n)] ?? 30)
}

export function Vocal({ mo, mine }: { mo: Moment; mine: boolean }) {
  const audio = useRef<HTMLAudioElement | null>(null)
  const [joue, setJoue] = useState(false)
  const [t, setT] = useState(0)
  const duree = mo.duree ?? 0
  const onde = useMemo(() => ondeDe(mo), [mo])
  useEffect(() => () => audio.current?.pause(), [])
  const basculer = () => {
    tap()
    if (!mo.audio_url) return
    if (!audio.current) {
      const a = new Audio(mo.audio_url)
      a.ontimeupdate = () => setT(a.currentTime)
      a.onended = () => {
        setJoue(false)
        setT(0)
      }
      audio.current = a
    }
    if (joue) {
      audio.current.pause()
      setJoue(false)
    } else {
      void audio.current.play().then(() => setJoue(true)).catch(() => setJoue(false))
    }
  }
  const p = duree ? Math.min(1, t / duree) : 0
  return (
    <div className="flex items-center gap-2.5 py-0.5" onClick={(e) => e.stopPropagation()}>
      <button
        onClick={basculer}
        className={`presse flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${mine ? 'bg-white text-teinte' : 'bg-teinte text-white'}`}
        aria-label={joue ? 'Pause' : 'Écouter le vocal'}
      >
        {joue ? <Pause size={18} fill="currentColor" strokeWidth={0} /> : <Play size={18} fill="currentColor" strokeWidth={0} className="translate-x-px" />}
      </button>
      <span className="flex h-9 min-w-0 flex-1 items-center gap-[2px]" aria-hidden="true">
        {onde.map((v, i) => (
          <span
            key={i}
            className="w-[3px] shrink-0 rounded-full transition-colors"
            style={{
              height: `${Math.max(14, Math.min(100, v)) * 0.34}px`,
              background: i / onde.length < p ? (mine ? '#FFFFFF' : '#6646CC') : mine ? 'rgba(255,255,255,0.45)' : 'rgba(102,70,204,0.3)',
              animation: joue && Math.abs(i / onde.length - p) < 0.06 ? 'points 0.6s ease-in-out infinite' : undefined,
            }}
          />
        ))}
      </span>
      <span className={`w-9 shrink-0 text-right text-note font-semibold tabular-nums ${mine ? 'text-white/85' : 'text-brume'}`}>{mmss(joue ? Math.max(0, duree - t) : duree)}</span>
    </div>
  )
}


const AUCUNE: readonly number[] = []
/** Un sondage fait partie de la conversation, avec les résultats partagés en direct.
 *  Le vote s'affiche tout de suite (sans attendre le serveur) et les barres glissent : rien ne clignote. */
export function Sondage({ mo, mine, envoi, pleine = false, sansQuestion = false, detaille = false }: { mo: Moment; mine: boolean; envoi?: boolean; /** dans une publication : toute la largeur */ pleine?: boolean; /** la question est déjà écrite au-dessus de la photo */ sansQuestion?: boolean; /** « Qui a choisi quoi » déjà ouvert (la page Repas : on est là pour préparer) */ detaille?: boolean }) {
  const { state, run } = useHome()
  const options = mo.poll_options ?? []
  const lien = apercuMedia(mo.body ?? '', mo.apercu_lien_masque)
  const metaLien = apercuPersonnalise(lien, mo.apercu_lien)
  const moi = state.me.id
  const lang = useLangue()
  const table = lireTournee(mo.body, lang)
  // « Qui veut quoi ? » : un cappuccino et un croissant (Elisa, 2 janv.) ; un sondage ordinaire garde une seule réponse
  const plusieurs = !!table
  const duServeur = state.pollVotes.filter((v) => v.moment_id === mo.id)
  const monVote = duServeur.find((v) => v.member_id === moi)
  const serveur = monVote ? reponsesDe(monVote) : AUCUNE
  // mon choix, affiché dès le toucher ; il s'efface quand plus rien n'est en route et que le serveur dit la même chose
  // (ou en cas d'erreur)
  const [optimiste, setOptimiste] = useState<readonly number[] | null>(null)
  const [enVol, setEnVol] = useState(false)
  const pareil = optimiste != null && serveur.join() === optimiste.join()
  useEffect(() => {
    if (!enVol && pareil) setOptimiste(null)
  }, [pareil, enVol])
  const mien = optimiste ?? serveur
  const votes = (optimiste == null ? duServeur : [...duServeur.filter((v) => v.member_id !== moi), { member_id: moi, option_index: -1, choix: [...optimiste] }]).filter((v) => reponsesDe(v).length)
  const total = votes.length
  // qui a voté quoi (le plus récent devant) : on voit les portraits à côté de chaque réponse
  const qui = options.map((_, i) => votes.filter((v) => reponsesDe(v).includes(i)).map((v) => state.members.find((m) => m.id === v.member_id)).filter((m): m is NonNullable<typeof m> => !!m))
  // Chaque toucher compte, même pendant l'envoi du vote d'avant (Elisa, 29 nov. : « ça ne répond pas bien ») :
  // le choix s'affiche aussitôt, et seul le dernier part au serveur, une fois le précédent arrivé.
  const voulu = useRef<readonly number[] | null>(null)
  const enCours = useRef(false)
  const [rebond, setRebond] = useState(0)
  const choisirVote = async (index: number) => {
    if (envoi) return
    const deja = mien.includes(index)
    if (deja && !plusieurs) {
      // déjà ma réponse : la coche rebondit, pour dire « c'est bien celle-là »
      tap()
      setRebond((n) => n + 1)
      return
    }
    if (deja) tap()
    else select()
    const suite = !plusieurs ? [index] : deja ? mien.filter((i) => i !== index) : [...mien, index].sort((a, b) => a - b)
    setOptimiste(suite)
    voulu.current = suite
    if (enCours.current) return
    enCours.current = true
    setEnVol(true)
    let ok = true
    while (ok && voulu.current != null) {
      const l: readonly number[] = voulu.current
      voulu.current = null
      ok = await run((api) => api.votePoll(mo, moi, plusieurs ? l : l[0]))
    }
    voulu.current = null
    enCours.current = false
    setEnVol(false)
    if (!ok) setOptimiste(null)
  }
  if (table) return (
    <div className="sondage-bulle w-full" onClick={e => e.stopPropagation()}>
      {!sansQuestion && <div className="mb-3 flex items-center gap-2.5">
        <img src={table.art} alt="" width={46} height={46} draggable={false} className="-my-1 size-[46px] shrink-0 select-none object-contain" />
        <div className="min-w-0 flex-1"><p className="font-rond text-titre3 leading-tight">{table.nom}</p><p className="text-note text-brume">{table.question.replace(table.icone+' '+table.nom+' · ', '')}</p></div>
      </div>}
      <div className="space-y-2">
        {options.map((s, j) => {
          const selected = mien.includes(j)
          const nb = votes.filter(v => reponsesDe(v).includes(j)).length, idee = table.lire(s)
          return (
            <button type="button" key={j} disabled={envoi} aria-pressed={selected} onClick={() => void choisirVote(j)}
              aria-label={`${idee.nom}, ${nb} vote${nb > 1 ? 's' : ''}${qui[j].length ? ' : ' + qui[j].map(m => m.display_name).join(', ') : ''}`}
              className={`presse flex min-h-12 w-full items-center gap-2 rounded-[15px] border px-2.5 py-2 max-[359px]:gap-1.5 max-[359px]:px-2 text-left text-sous ${mine ? (selected ? 'border-white/75 bg-white/15 text-white' : 'border-white/30 bg-white/10 text-white') : selected ? 'border-teinte/65 bg-teinte-doux text-encre' : 'border-teinte/15 bg-carte text-encre'}`}>
              {/* un carré à cocher : il y en a plusieurs possibles (un rond : une seule) */}
              <span className={`grid size-[19px] shrink-0 place-items-center rounded-[6px] border-[1.5px] transition-colors duration-150 motion-reduce:transition-none ${selected ? 'border-teinte bg-teinte text-white' : mine ? 'border-white/55 text-transparent' : 'border-teinte/35 text-transparent'}`} aria-hidden="true"><Check size={11} strokeWidth={4} /></span>
              <ImageIdee idee={idee} taille={36} className={idee.image ? '-my-1' : 'scale-[.84] -my-1'} />
              <span className={`min-w-0 flex-1 wrap-break-word hyphens-auto font-semibold ${/\S{10}/.test(idee.nom) ? 'max-[359px]:text-[13px] max-[359px]:tracking-tight' : ''}`}>{idee.nom}</span>
              <Votants qui={qui[j]} mine={mine} max={Math.max(1, Math.min(qui[j].length, !pleine ? 1 : window.innerWidth < 360 ? 2 : 3))} />
              <span className={`grid min-w-8 shrink-0 place-items-center rounded-full px-1.5 py-1 text-note font-bold tabular-nums ${selected ? 'bg-teinte text-white' : mine ? 'bg-white/15 text-white' : 'bg-remplissage text-brume'}`} aria-hidden="true"><Nombre n={nb} /></span>
            </button>
          )
        })}
      </div>
      <p className={`mt-2 text-note ${mine ? 'text-white/80' : 'text-brume'}`}>{total > 1 ? `${total} ont répondu · ` : total ? '1 a répondu · ' : ''}{'Coche tout ce que tu veux'}</p>
      {total > 0 && <QuiQuoi options={options.map(table.lire)} votes={votes} mine={mine} ouvert={detaille} />}
    </div>
  )
  const vu = mien.length > 0
  return (
    // une largeur fixe : la bulle ne bouge pas quand les pourcentages et « Tu peux changer ton vote » apparaissent
    <div className="sondage-bulle" style={{ width: pleine ? '100%' : 'min(62vw, 300px)' }} onClick={(e) => e.stopPropagation()}>
      {!sansQuestion && (
        <>
          {/* dans le fil, l'en-tête dit déjà « a lancé un sondage » */}
          {!pleine && <p className={`mb-1 text-note font-bold ${mine ? 'text-white/80' : 'text-teinte-fonce'}`}>Sondage</p>}
          <div className="mb-3 font-semibold"><Texte body={texteSansLien(mo.body ?? '', lien)} mine={mine} taille="text-corps" />{lien && <CarteLienFil key={lien.url} lien={lien} titre={metaLien?.titre} image={metaLien?.vignette ? mo.image_url : undefined} />}</div>
        </>
      )}
      <div className="space-y-2">
        {options.map((option, index) => {
          const nb = votes.filter((v) => reponsesDe(v).includes(index)).length
          const pct = total ? Math.round((nb / total) * 100) : 0
          const selected = mien.includes(index)
          return (
            <button
              key={index}
              disabled={envoi}
              aria-pressed={selected}
              onClick={() => void choisirVote(index)}
              className={`relative flex min-h-[46px] w-full items-center overflow-hidden rounded-[14px] border px-3 py-2 text-left text-sous transition-[transform,scale,background-color,border-color] duration-200 active:scale-[0.98] ${
                mine ? (selected ? 'border-white/70 bg-white/15 text-white' : 'border-white/30 bg-white/10 text-white') : selected ? 'border-teinte/50 bg-teinte-doux text-encre' : 'border-teinte/20 bg-carte text-encre'
              }`}
              aria-label={`${option}${vu ? `, ${pct} %` : ''}${qui[index].length ? ` : ${qui[index].map((m) => (m.id === moi ? 'toi' : m.display_name)).join(', ')}` : ''}`}
            >
              {/* la barre des résultats, toujours là, qui glisse jusqu'à sa largeur */}
              <span
                className={`absolute inset-y-0 left-0 ${mine ? 'bg-white/20' : 'bg-teinte/15'}`}
                style={{ width: `${vu ? pct : 0}%`, transition: 'width 0.45s cubic-bezier(0.22, 0.8, 0.24, 1)' }}
                aria-hidden="true"
              />
              <span className="relative flex w-full items-center gap-3">
                <span className="relative flex min-w-0 flex-1 items-center">
                  {/* un rond vide, puis coché : la même place avant et après, le texte ne bouge pas */}
                  <span key={selected ? `coche-${rebond}` : 'coche'} className={`mr-2 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-200 ${mine ? (selected ? 'border-white bg-white text-teinte-fonce' : 'border-white/55 text-transparent') : selected ? 'border-teinte bg-teinte text-white' : 'border-teinte/40 text-transparent'} ${selected && rebond ? 'anim-rebond' : ''}`} aria-hidden="true">
                    <Check size={11} strokeWidth={4} />
                  </span>
                  <span className="min-w-0 wrap-break-word">{option}</span>
                </span>
                {/* à côté, ceux qui l'ont choisie, puis le pourcentage. Leur place est gardée dès le départ : la réponse ne
                    grandit pas quand on vote, et son texte ne passe pas à la ligne (Elisa, 25 déc. : « que ça reste à l'état
                    initial et mettre l'icône à côté ») */}
                <Votants qui={qui[index]} mine={mine} max={pleine ? 3 : 2} />
                <span className="relative -ml-1.5 w-[46px] shrink-0 text-right font-bold tabular-nums transition-opacity duration-300" style={{ opacity: vu ? 1 : 0 }} aria-hidden="true">
                  <Nombre n={pct} /> %
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <p className={`mt-2 text-note ${mine ? 'text-white/80' : 'text-brume'}`}>
        {total} vote{total > 1 ? 's' : ''}
        {vu ? ' · Tu peux changer ton vote' : ' · Choisis une réponse'}
      </p>
    </div>
  )
}

/** « Qui a choisi quoi » (Elisa, 2 janv. : « l'idée c'est de voir qui a choisi quoi pour faire la préparation ») : chaque proche, tout ce
 *  qu'il veut, puis ceux qu'on attend encore. Dans le fil, un toucher l'ouvre. */
function QuiQuoi({ options, votes, mine, ouvert }: { options: Idee[]; votes: { member_id: string; option_index: number; choix?: number[] | null }[]; mine: boolean; ouvert: boolean }) {
  const { state } = useHome()
  const [deplie, deplier] = useState(ouvert)
  const lignes = votes.flatMap((v) => { const m = state.members.find((x) => x.id === v.member_id); return m ? [{ m, l: reponsesDe(v).flatMap((i) => options[i] ?? []) }] : [] })
  // (un enfant sans téléphone ne répond pas lui-même : on ne l'attend pas)
  const attendus = state.members.filter((m) => m.user_id && !votes.some((v) => v.member_id === m.id))
  const doux = mine ? 'text-white/80' : 'text-brume'
  return (
    <div className={`mt-2 border-t pt-1 ${mine ? 'border-white/25' : 'border-teinte/12'}`}>
      {ouvert ? <p className="py-1.5 text-sous font-bold">Qui a choisi quoi</p> : (
        <button type="button" aria-expanded={deplie} onClick={() => { tap(); deplier(!deplie) }} className="presse flex min-h-11 w-full items-center justify-between gap-2 text-left text-sous font-bold">
          <span>Qui a choisi quoi</span><ChevronDown size={18} aria-hidden="true" className={`shrink-0 transition-transform duration-200 motion-reduce:transition-none ${deplie ? 'rotate-180' : ''}`} />
        </button>
      )}
      {deplie && (
        <ul className="space-y-2.5 pb-1">
          {lignes.map(({ m, l }) => (
            <li key={m.id} className="flex items-start gap-2.5">
              <Avatar m={m} size={34} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sous font-semibold leading-tight">{m.id === state.me.id ? 'Toi' : m.display_name}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {l.map((idee) => (
                    <span key={idee.dit} className={`flex min-w-0 max-w-full items-center gap-1 rounded-full py-0.5 pl-1 pr-2.5 text-note font-semibold ${mine ? 'bg-white/15' : 'bg-remplissage text-encre'}`}>
                      <ImageIdee idee={idee} taille={24} /><span className="min-w-0 truncate">{idee.nom}</span>
                    </span>
                  ))}
                </div>
              </div>
            </li>
          ))}
          {attendus.length > 0 && (
            <li className="flex items-center gap-2.5">
              <span className="flex shrink-0 opacity-55" aria-hidden="true">{attendus.slice(0, 3).map((m, k) => <span key={m.id} className="rounded-full" style={{ marginLeft: k ? -10 : 0 }}><Avatar m={m} size={26} /></span>)}</span>
              <p className={`min-w-0 flex-1 text-note ${doux}`}><span className="font-semibold">Pas encore répondu</span><br />{attendus.map((m) => m.display_name).join(', ')}</p>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

/** Qui a choisi cette réponse : des têtes de la même taille, l'une sur l'autre, sur la ligne. Au-delà de `max`, la dernière
 *  devient « +3 » : il compte des personnes, comme les têtes. */
export function Votants({ qui, mine, max }: { qui: Member[]; mine: boolean; max: number }) {
  const reste = qui.length > max ? qui.length - max + 1 : 0
  const rond = { boxShadow: `0 0 0 1.5px ${mine ? 'var(--color-teinte)' : '#fff'}` }
  return (
    <span className="relative flex h-6 shrink-0 items-center justify-end" style={{ width: 24 + (max - 1) * 16 }} aria-hidden="true">
      {qui.slice(0, reste ? max - 1 : max).map((m, k) => (
        <span key={m.id} className="anim-pop flex h-6 w-6 shrink-0 rounded-full" style={{ marginLeft: k ? -8 : 0, zIndex: max - k, ...rond }}>
          <Avatar m={m} size={24} />
        </span>
      ))}
      {reste > 0 && <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-white px-1 text-[11.5px] font-extrabold tabular-nums text-teinte-fonce" style={{ marginLeft: -8, position: 'relative', zIndex: max + 1, ...rond }}>+{reste}</span>}
    </span>
  )
}

/** Garde l’aperçu visible jusqu’au décodage de la photo confirmée. */
export function PhotoDuFil({ src, alt, anim, onPhoto, releasePhoto }: { src: string; alt: string; anim: boolean; onPhoto: (url: string) => void; releasePhoto: (url: string) => void }) {
  const [visible, setVisible] = useState(src)
  useEffect(() => {
    if (src === visible) return
    let active = true
    const image = new Image()
    image.src = src
    void image.decode().then(() => {
      if (active) setVisible(src)
    }).catch(() => { /* L’aperçu reste visible si le téléchargement échoue. */ })
    return () => { active = false }
  }, [src, visible])
  const precedente = useRef(visible)
  useEffect(() => {
    const ancienne = precedente.current
    precedente.current = visible
    if (ancienne !== visible) releasePhoto(ancienne)
  }, [visible, releasePhoto])
  return <img
    src={visible}
    alt={alt}
    loading={anim ? 'eager' : 'lazy'}
    onClick={(e) => { e.stopPropagation(); onPhoto(visible) }}
    className="block max-h-[340px] w-full min-w-[180px] rounded-[18px] object-cover"
  />
}
const EXEMPLES_REPONSE = ['Ex. : Chez Mamie', 'Ex. : Au parc']
/** « Léa ? » ne se coupe pas avant le point d'interrogation. */
export const insecable = (t?: string | null) => (t ?? '').replace(/ ([?!:;»])/g, '\u00A0$1').replace(/« /g, '«\u00A0')

/** Nouveau sondage (refait le 28 nov.) : la question et les réponses comme elles apparaîtront dans le fil, une photo
 *  si on veut (« pouvoir mettre un sondage au sein d'une photo »), et tout tient dans la feuille. */
export function SondageCompose({ question0 = '', photo0, masque0, onClose, envoyer }: { question0?: string; photo0?: Blob; masque0?: string | null; onClose: (publie?: boolean) => void; envoyer: (m: NouvelEnvoi) => Promise<boolean> }) {
  const { toast, state } = useHome()
  // une vidéo dans le sondage (Elisa, 30 nov.), préparée pendant qu'on écrit la question (30 s au plus, comme le fil)
  const vid = useVideoAPreparer(VIDEO_FIL_MAX_S, (m) => toast(m, 'err'))
  const video = vid.video
  const videoInput = useRef<HTMLInputElement>(null)
  const filmerInput = useRef<HTMLInputElement>(null)
  const [question, setQuestion] = useState(question0.slice(0, 200))
  const [masque, setMasque] = useState(masque0 ?? null)
  const lien = apercuMedia(question, masque)
  const prochainLien = extraireLienMedia(question)
  useEffect(() => { setMasque(m => masqueLienActuel(prochainLien, m)) }, [prochainLien?.url])
  const [options, setOptions] = useState(['', ''])
  // chaque réponse a son nom à elle : quand on en retire une au milieu, c'est bien celle-là qui se replie
  const [cles, setCles] = useState([0, 1])
  const suite = useRef(2)
  const fin = useRef<HTMLDivElement>(null)
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(() => (photo0 ? { blob: photo0, url: URL.createObjectURL(photo0) } : null))
  const [ratio, setRatio] = useState(4 / 3)
  const [loading, setLoading] = useState(false)
  // publié : la feuille redescend, puis le sondage se déplie en haut du fil
  const [parti, setParti] = useState(false)
  const zone = useRef<HTMLTextAreaElement>(null)
  const liste = useRef<HTMLDivElement>(null)
  const fichier = useRef<HTMLInputElement>(null)
  const cadre = useHauteurQuiTient(!!photo, ratio, 64, [options.length], { x: 32 + 16, y: 16 })
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo])
  useEffect(() => {
    const z = zone.current
    if (!z) return
    z.style.height = 'auto'
    z.style.height = `${Math.min(z.scrollHeight, 120)}px`
  }, [question])
  useEffect(() => {
    if (!question0) window.setTimeout(() => zone.current?.focus(), 350)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const remplies = options.map((s) => s.trim())
  const cleaned = remplies.filter(Boolean)
  const doublon = new Set(cleaned.map((s) => s.toLowerCase())).size !== cleaned.length
  const vide = remplies.findIndex((s) => !s)
  const manque = !question.trim() ? 'ta question' : vide >= 0 ? (cleaned.length < 2 ? 'au moins deux réponses' : `la réponse ${vide + 1}`) : doublon ? 'des réponses différentes' : null
  const allerAuManque = () => {
    if (!question.trim()) return zone.current?.focus()
    const i = vide >= 0 ? vide : 0
    liste.current?.querySelectorAll<HTMLInputElement>('input')[i]?.focus()
  }
  const reponse = (i: number) => liste.current?.querySelectorAll<HTMLInputElement>('input')[i]
  // la zone qui défile de la feuille : après « Ajouter une réponse », on descend tout en bas pour voir la nouvelle ligne
  const enBas = () => {
    const boite = liste.current?.closest('.overflow-y-auto')
    boite?.scrollTo({ top: boite.scrollHeight, behavior: 'smooth' })
  }
  const ajouter = () => {
    if (options.length >= 6) return
    tap()
    const n = options.length
    // la nouvelle réponse est là tout de suite, dans le même geste : le curseur y passe (le clavier ne bouge pas) et la page
    // descend avec elle, au même rythme. (Avant : elle surgissait, puis la page défilait, en deux temps ; Elisa, 23 déc. :
    // « saut à ajouter une réponse »)
    flushSync(() => {
      setOptions((x) => [...x, ''])
      setCles((x) => [...x, suite.current++])
    })
    reponse(n)?.focus({ preventScroll: true })
    accompagnerDepli(fin.current)
  }
  const retirerReponse = (i: number) => {
    tap()
    // on écrivait dedans : le curseur passe à sa voisine, le clavier reste
    const champ = reponse(i)
    if (champ && champ === document.activeElement) reponse(i ? i - 1 : 1)?.focus({ preventScroll: true })
    setOptions((x) => x.filter((_, j) => j !== i))
    setCles((x) => x.filter((_, j) => j !== i))
  }
  // la photo passe en vignette quand la place manque (clavier ouvert, petit écran) ; un peu de marge avant de
  // repasser en grand, pour qu'elle ne saute pas d'une taille à l'autre à chaque réponse ajoutée
  const [vignette, setVignette] = useState(false)
  useEffect(() => {
    if (cadre.h == null) return
    if (cadre.h < 130) setVignette(true)
    else if (cadre.h >= 170) setVignette(false)
  }, [cadre.h])
  const poserPhoto = async (f?: File) => {
    if (!f) return
    try {
      const blob = await compressImage(f, 1600, 0.86)
      setPhoto({ blob, url: URL.createObjectURL(blob) })
    } catch {
      toast('Cette photo ne s’ouvre pas. Essaie une autre.', 'err')
    }
  }
  // comme dans une publication : le clavier se range d'abord (plus de flash), puis l'appareil ou la photothèque
  const ajouterPhoto = async () => {
    tap()
    await clavierRange()
    const i = await choisir({ title: 'Une photo', actions: [{ label: 'Prendre une photo' }, { label: 'Choisir dans la photothèque', fichier }] })
    if (i === 1) return fichier.current?.click()
    if (i !== 0) return
    const r = await prendrePhoto({ titre: 'Une photo pour le sondage', galerie: true })
    if (r instanceof File) void poserPhoto(r)
    else if (r === 'galerie') ouvrirChoixPhoto(fichier.current)
    else if (r === 'natif') fichier.current?.click()
  }
  const poserVideo = (f: File) => {
    setPhoto(null)
    void vid.lancer(f)
  }
  const ajouterVideo = async () => {
    tap()
    await clavierRange()
    const i = await choisir({ title: 'Une vidéo', message: `${dureeEnMots(VIDEO_FIL_MAX_S)} au plus : tu choisis le passage à garder.`, actions: [{ label: 'Filmer une vidéo' }, { label: 'Choisir dans la photothèque', fichier: videoInput }] })
    if (i === 1) return videoInput.current?.click()
    if (i !== 0) return
    const r = await filmerVideo({ titre: 'Une vidéo pour le sondage', galerie: true, maxS: VIDEO_FIL_MAX_S })
    if (r instanceof File) poserVideo(r)
    else if (r === 'galerie') videoInput.current?.click()
    else if (r === 'natif') filmerInput.current?.click()
  }
  const videoPrete = video?.etat === 'pret' && !!video.prep
  const publier = async () => {
    if (manque || loading || vid.enPreparation) return
    setLoading(true)
    try {
      const p = videoPrete ? video!.prep! : null
      if (await envoyer({ body: question.trim().slice(0, 200), apercuLienMasque: prochainLien?.url === masque ? masque : null, pollOptions: cleaned, blob: p ? undefined : photo?.blob, video: p ? { blob: p.blob, affiche: p.affiche, duree: p.duree } : undefined })) {
        await clavierRange()
        setParti(true)
        window.setTimeout(() => onClose(true), 340)
        return
      }
      setLoading(false)
    } catch {
      setLoading(false)
    }
  }
  return (
    <Sheet title="Nouveau sondage" onClose={() => onClose()} tall ferme={parti} footer={
      <Btn onClick={() => void publier()} disabled={loading || vid.enPreparation} manque={manque} onManque={allerAuManque}>
        {parti ? 'Publié' : loading ? (videoPrete ? 'Envoi de la vidéo…' : 'Publication…') : vid.enPreparation ? `Préparation de la vidéo… ${Math.round((video?.progres ?? 0) * 100)} %` : 'Publier le sondage'}
      </Btn>
    }>
      <input ref={fichier} type="file" accept="image/*" hidden onChange={(e) => void poserPhoto(e.target.files?.[0]).then(() => (e.target.value = ''))} />
      {[videoInput, filmerInput].map((ref, k) => (
        <input
          key={k}
          ref={ref}
          type="file"
          accept="video/*"
          {...(k ? { capture: 'environment' as const } : {})}
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) poserVideo(f)
          }}
        />
      ))}
      {/* la question, et la photo si on en met une */}
      <div className="rounded-groupe bg-carte p-4 shadow-carte">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-note font-bold text-teinte-fonce"><ChartNoAxesColumn size={15} strokeWidth={2.6} /> Ta question</p>
          {question.length > 150 && <p className="text-note tabular-nums text-brume">{question.length}/200</p>}
        </div>
        <textarea
          ref={zone}
          aria-label="Question du sondage"
          value={question}
          onChange={(e) => setQuestion(e.target.value.replace(/\n/g, ' ').slice(0, 200))}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); reponse(0)?.focus() } }}
          enterKeyHint="next"
          maxLength={200}
          rows={1}
          placeholder={insecable('Ex. : On mange où ?')}
          className="mt-1.5 block w-full resize-none bg-transparent text-titre3 font-semibold text-encre outline-hidden placeholder:font-medium placeholder:text-brume/80"
        />
        <ApercuLienCompose lien={lien} onRetirer={() => lien && setMasque(lien.url)} />
        {prochainLien && !lien && <button type="button" className="presse mt-2 min-h-10 text-note font-bold text-teinte-fonce" onClick={() => (tap(), setMasque(null))}>Afficher l’aperçu du lien</button>}
        {photo ? (
          // la place qui reste décide : grande photo, ou (petit écran) une vignette, pour que tout tienne
          <div ref={cadre.ref} className="mt-3">
            {cadre.h && !vignette ? (
              <div key={photo.url} className="tirage relative mx-auto" style={{ height: cadre.h, width: `min(100%, ${Math.round((cadre.h - 16) * ratio) + 16}px)` }}>
                <img src={photo.url} alt="La photo du sondage" onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth && i.naturalHeight) setRatio(i.naturalWidth / i.naturalHeight) }} className="tirage-image block h-full w-full rounded-[12px] object-cover" />
                <button onClick={() => { tap(); setPhoto(null) }} aria-label="Retirer la photo" className="presse verre absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full text-encre">
                  <X size={17} strokeWidth={2.6} />
                </button>
              </div>
            ) : (
              <div className="flex h-16 items-center gap-3">
                <span key={photo.url} className="tirage shrink-0 rounded-[12px]! p-1!"><img src={photo.url} alt="La photo du sondage" onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth && i.naturalHeight) setRatio(i.naturalWidth / i.naturalHeight) }} className="tirage-image block h-14 w-14 rounded-[9px] object-cover" /></span>
                <p className="min-w-0 flex-1 text-sous font-semibold text-encre">Ta photo</p>
                <button onClick={() => { tap(); setPhoto(null) }} className="presse min-h-11 shrink-0 px-2 text-sous font-semibold text-teinte-fonce">Retirer</button>
              </div>
            )}
          </div>
        ) : video ? (
          <ApercuVideo v={video} onRetirer={vid.retirer} onCouper={vid.recouper} onAffiche={vid.changerAffiche} />
        ) : (
          // une photo ou une vidéo (si la base sait garder les vidéos du fil)
          // (côte à côte : l'une sous l'autre, elles repoussaient les réponses)
          <div className="mt-3 flex gap-2">
            <button onPointerDown={(e) => e.preventDefault()} onClick={() => void ajouterPhoto()} aria-label="Ajouter une photo" className="presse flex min-h-11 items-center gap-2 rounded-full bg-teinte-doux py-2 pl-3 pr-4 text-sous font-semibold text-teinte-fonce">
              <ImagePlus size={18} strokeWidth={2.4} aria-hidden="true" /> Photo
            </button>
            {state.videos && (
              <button onPointerDown={(e) => e.preventDefault()} onClick={() => void ajouterVideo()} aria-label="Ajouter une vidéo" className="presse flex min-h-11 items-center gap-2 rounded-full bg-teinte-doux py-2 pl-3 pr-4 text-sous font-semibold text-teinte-fonce">
                <Video size={18} strokeWidth={2.4} aria-hidden="true" /> Vidéo
              </button>
            )}
          </div>
        )}
      </div>
      {vid.coupe && <CoupeVideo {...vid.coupe} />}

      {/* les réponses, comme on les verra dans le fil */}
      <div ref={liste} className="mt-3 space-y-2">
        {options.map((option, i) => (
          <div key={cles[i]} className="flex min-h-[50px] items-center gap-3 rounded-[16px] bg-carte pl-4 pr-1 shadow-carte focus-within:ring-2 focus-within:ring-teinte/40">
            <span className="h-[18px] w-[18px] shrink-0 rounded-full border-2 border-teinte/35" aria-hidden="true" />
            <input
              aria-label={`Réponse ${i + 1}`}
              value={option}
              maxLength={80}
              enterKeyHint={i === options.length - 1 && options.length >= 2 ? 'done' : 'next'}
              onChange={(e) => setOptions((x) => x.map((v, j) => (j === i ? e.target.value : v)))}
              // la dernière réponse : on descend tout en bas, pour voir aussi « Ajouter une réponse » juste dessous
              // (montrer seulement le champ arrêtait la descente lancée par « Ajouter », et le bouton restait caché)
              onFocus={(e) => { const el = e.currentTarget; window.setTimeout(() => { if (!defilePilote()) (i === options.length - 1 ? enBas() : montrerDans(el, 'nearest')) }, 320) }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return
                e.preventDefault()
                if (i < options.length - 1) reponse(i + 1)?.focus()
                else e.currentTarget.blur()
              }}
              placeholder={insecable(EXEMPLES_REPONSE[i]) || `Réponse ${i + 1}`}
              className="min-h-[50px] min-w-0 flex-1 bg-transparent text-corps text-encre outline-hidden placeholder:text-brume/80"
            />
            {options.length > 2 && (
              <button aria-label={`Retirer la réponse ${i + 1}`} onPointerDown={(e) => e.preventDefault()} onClick={() => retirerReponse(i)} className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brume">
                <X size={18} />
              </button>
            )}
          </div>
        ))}
        {options.length < 6 && (
          <button onPointerDown={(e) => e.preventDefault()} onClick={ajouter} className="presse flex min-h-[50px] w-full items-center gap-3 rounded-[16px] border-[1.5px] border-dashed border-teinte/30 pl-[15px] text-corps font-semibold text-teinte-fonce">
            <Plus size={19} strokeWidth={2.6} /> Ajouter une réponse
          </button>
        )}
      </div>
      {/* la petite aide s'efface quand la place manque (petit écran avec une photo) */}
      {(doublon || !photo || (!!cadre.h && !vignette)) && (
        <p className={`mt-3 text-center text-note ${doublon ? 'font-semibold text-teinte-fonce' : 'text-brume'}`}>
          {doublon ? 'Deux réponses sont identiques.' : 'Chacun vote une fois et peut changer d’avis.'}
        </p>
      )}
      <div ref={fin} className="h-px" aria-hidden="true" />
    </Sheet>
  )
}

/** Ce qu'on publie : du texte, un sticker, une photo (avec sa légende) ou un sondage. (Les vocaux ne s'enregistrent
 *  plus depuis le 27 novembre ; ceux déjà publiés s'écoutent toujours.) */
export type NouvelEnvoi = { body?: string; apercuLienMasque?: string | null; apercuLien?: import('../lib/lienMedia').ApercuLienPersonnalise | null; sticker?: string; blob?: Blob; photos?: Blob[]; widget?: boolean; pollOptions?: string[]; audio?: { blob: Blob; duree: number; ondes: number[] }; video?: { blob: Blob; affiche: Blob | null; duree: number } }
