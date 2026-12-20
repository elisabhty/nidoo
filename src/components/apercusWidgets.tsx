// Les aperçus des widgets dans « Mes widgets » (Elisa, 20 déc. : « 9 widgets sur 14 présentent uniquement une icône
// en guise d'aperçu ») : chacun dessiné comme le vrai widget de l'iPhone (ios/App/NidooWidgets), avec la vraie famille.
// Les mêmes mises en page, les mêmes fonds, les mêmes mots ; quand il n'y a rien à montrer, ce que le widget affiche.
import { CalendarDays, Check, ChevronRight, CircleMinus, CloudDrizzle, CloudLightning, CloudRain, Droplet, Flame, Heart, Leaf, Lock, MapPin, MessageCircle, Moon, PartyPopper, Phone, Plus, Siren, Sparkles, Star, Sun, Thermometer, Tornado, Zap, type LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { COLORS, PLANTS, plantStage } from '../lib/data'
import { lireContacts } from '../lib/contactsUrgence'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { ago, familyLabel, isToday } from '../lib/util'
import { upcoming } from '../screens/Home'
import { useSerie } from './serie'
import { Art, Avatar } from './ui'

const N = '\u00A0'
/** Les fonds des widgets (Theme.swift). */
const FOND = {
  lavande: 'linear-gradient(135deg, #FBF8FF, #E9DFFC)',
  aurore: 'linear-gradient(135deg, #FFF3EA, #FBD9E6)',
  azur: 'linear-gradient(135deg, #F1F8FF, #CFE4F8)',
  miel: 'linear-gradient(135deg, #FFF9E6, #FBE7B0)',
}
const ENCRE = '#1D1A2B'
const BRUME = '#6F6A85'
const VIOLET_FONCE = '#6646CC'
const ROSE = '#E77BA0'
/** Les humeurs du widget « Mon humeur » (Mots.humeurs), dans son ordre. */
const HUMEURS = [
  ['heureux', 'Au top', '#F5B700'], ['serein', 'Zen', '#12A594'], ['motive', 'À fond', '#F76B15'], ['fete', 'En fête', '#D6409F'],
  ['fatigue', 'Fatigue', '#8E8AA6'], ['stresse', 'Stress', '#E5484D'], ['nostalgique', 'Nostalgie', '#6E56CF'], ['triste', 'Coup de mou', '#3E9BE9'],
] as const
const DIT: Record<string, string> = { coeur: 'pense à toi', calin: 't’envoie un gros câlin', courage: 't’envoie du courage', bisou: 't’envoie des bisous', mot: 't’a écrit un petit mot' }

/** Le fond et la marge d'un widget (16, comme iOS). */
const Widget = ({ fond, children, className = '', style }: { fond: string; children: ReactNode; className?: string; style?: CSSProperties }) => (
  <div className={`h-full p-4 font-rond ${className}`} style={{ background: fond, color: ENCRE, ...style }}>{children}</div>
)

/** La pastille d'un proche : sa tête, son humeur du jour, un liseré blanc. */
const Pastille = ({ m, taille, humeur = true }: { m: Member | undefined; taille: number; humeur?: boolean }) =>
  m ? <span className="inline-block shrink-0 rounded-full" style={{ boxShadow: `0 0 0 ${taille >= 40 ? 2 : 1.2}px rgba(255,255,255,0.95)` }}><Avatar m={m} size={taille} mood={humeur} /></span> : null

/** Le bouton blanc arrondi des widgets. */
const Pilule = ({ children, fond = '#fff' }: { children: ReactNode; fond?: string }) => (
  <span className="flex w-full items-center justify-center gap-1.5 rounded-full py-[7px] shadow-[0_1.5px_3px_rgba(102,70,204,0.14)]" style={{ background: fond }}>{children}</span>
)

/** Bisou express (petit) : le proche préféré, un bouton. */
export function ApercuBisou() {
  const { state } = useHome()
  const p = state.members.find((m) => m.id !== state.me.id && m.user_id) ?? state.members.find((m) => m.id !== state.me.id)
  if (!p) return <Widget fond={FOND.aurore} className="grid place-items-center text-center text-[13px] font-bold">Invite un proche pour lui envoyer un bisou</Widget>
  const c = COLORS[p.color] ?? COLORS.lavande
  return (
    <Widget fond={`linear-gradient(180deg, ${c.bg}, ${c.deep})`} className="flex flex-col items-center justify-center gap-[5px]">
      <Pastille m={p} taille={60} />
      <p className="max-w-full truncate text-[15px] font-bold">{p.display_name}</p>
      <Pilule><Art name="geste-bisou" size={20} /><span className="text-[14px] font-bold">Bisou</span></Pilule>
    </Widget>
  )
}

/** Ma famille (moyen) : tout le monde, avec son humeur ; à six ou plus, les têtes rapetissent pour que chacun tienne. */
export function ApercuFamille() {
  const { state } = useHome()
  const gens = state.members.slice(0, 8)
  const taille = gens.length <= 5 ? 48 : gens.length === 6 ? 44 : gens.length === 7 ? 40 : 36
  return (
    <Widget fond={FOND.lavande} className="flex flex-col gap-[7px]">
      <Entete nom={familyLabel(state.family.name)} etoiles={state.family.stars} />
      <div className="flex flex-1 items-start gap-0.5">
        {gens.map((m) => (
          <span key={m.id} className="flex min-w-0 flex-1 flex-col items-center gap-[3px]">
            <Pastille m={m} taille={taille} />
            <span className="max-w-full truncate text-[11px] font-semibold">{m.id === state.me.id ? 'Moi' : m.display_name}</span>
          </span>
        ))}
      </div>
      <p className="truncate text-[11px] font-semibold" style={{ color: BRUME }}>Touche un proche{N}: «{N}je pense à toi{N}»</p>
    </Widget>
  )
}

const Entete = ({ nom, etoiles }: { nom: string; etoiles: number }) => (
  <p className="flex items-center gap-[5px]">
    <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{nom}</span>
    <Art name="picto-etoile" size={15} />
    <span className="text-[13px] font-bold" style={{ color: VIOLET_FONCE }}>{etoiles}</span>
  </p>
)

/** Notre photo (moyen) : la dernière photo de la famille jusqu'aux bords, et qui l'a prise. */
export function ApercuPhoto() {
  const { state } = useHome()
  const p = [...state.moments].filter((m) => m.image_url && !m.reply_to).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
  if (!p) {
    return (
      <Widget fond={FOND.lavande} className="flex flex-col items-center justify-center gap-[5px] text-center">
        <Art name="picto-photo" size={34} />
        <p className="text-[13.5px] font-bold">Pas encore de photo</p>
        <p className="text-[10.5px] font-medium" style={{ color: BRUME }}>Relève le défi photo et mets-la sur les widgets</p>
      </Widget>
    )
  }
  const qui = state.members.find((m) => m.id === p.member_id)
  return (
    <div className="relative h-full font-rond text-white">
      <img src={p.image_url ?? ''} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      <span className="absolute inset-0" style={{ background: 'linear-gradient(180deg, transparent 0%, transparent 45%, rgba(0,0,0,0.55) 100%)' }} />
      <div className="absolute inset-x-3.5 bottom-3 flex items-center gap-[7px] [text-shadow:0_1px_3px_rgba(0,0,0,0.35)]">
        <Pastille m={qui} taille={30} humeur={false} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-bold">{p.member_id === state.me.id ? 'Toi' : qui?.display_name ?? 'La famille'}</span>
          <span className="block truncate text-[11px] font-medium opacity-90">{p.body?.trim() || p.challenge || ago(p.created_at)}</span>
        </span>
        <span className="shrink-0 text-[10.5px] font-semibold opacity-85">{ago(p.created_at)}</span>
      </div>
    </div>
  )
}

/** Mon humeur (moyen) : huit humeurs, la mienne entourée. */
export function ApercuHumeur() {
  const { state } = useHome()
  const mienne = isToday(state.me.mood_at) ? state.me.mood : null
  return (
    <Widget fond={FOND.miel} className="flex flex-col gap-[5px] py-3.5">
      <p className="text-[14px] font-bold">Comment tu te sens{N}?</p>
      {[0, 1].map((l) => (
        <div key={l} className="flex gap-[5px]">
          {HUMEURS.slice(l * 4, l * 4 + 4).map(([cle, nom, couleur]) => {
            const active = mienne === cle
            return (
              <span key={cle} className="flex min-w-0 flex-1 flex-col items-center gap-px rounded-[13px] py-[3px]" style={{ background: active ? `${couleur}3D` : 'rgba(255,255,255,0.82)', boxShadow: active ? `inset 0 0 0 2px ${couleur}` : undefined }}>
                <Art name={`humeur-${cle}`} size={26} />
                <span className="max-w-full truncate px-0.5 text-[9.5px] font-bold">{nom}</span>
              </span>
            )
          })}
        </div>
      ))}
    </Widget>
  )
}

/** Où sont mes proches ? (moyen) : un plan, la tête de chacun là où il partage sa position, et la liste à côté. */
export function ApercuOuEst() {
  const { state } = useHome()
  const autres = state.positions
    .filter((p) => p.member_id !== state.me.id)
    .map((p) => ({ p, m: state.members.find((m) => m.id === p.member_id) }))
    .filter((x): x is { p: (typeof state.positions)[number]; m: Member } => !!x.m)
  // les têtes sur le plan : de vraies places relatives (nord en haut), ramenées dans le cadre
  const lats = autres.map((x) => x.p.lat), lons = autres.map((x) => x.p.lon)
  const [la0, la1, lo0, lo1] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)]
  const place = (lat: number, lon: number, i: number) => autres.length < 2 || (la1 === la0 && lo1 === lo0)
    ? { left: `${30 + (i % 3) * 20}%`, top: `${38 + (i % 2) * 22}%` }
    : { left: `${18 + ((lon - lo0) / Math.max(1e-9, lo1 - lo0)) * 64}%`, top: `${22 + (1 - (lat - la0) / Math.max(1e-9, la1 - la0)) * 56}%` }
  return (
    <div className="flex h-full font-rond" style={{ background: FOND.azur, color: ENCRE }}>
      <div className="relative h-full w-[150px] shrink-0 overflow-hidden" aria-hidden="true">
        <Plan />
        {autres.slice(0, 4).map(({ p, m }, i) => (
          <span key={m.id} className="absolute -translate-x-1/2 -translate-y-full" style={place(p.lat, p.lon, i)}>
            <span className="block rounded-full bg-white p-[2px] shadow-[0_3px_8px_rgba(29,26,43,0.25)]"><Avatar m={m} size={30} /></span>
            <span className="mx-auto -mt-[3px] block h-0 w-0 border-x-[5px] border-t-[7px] border-x-transparent border-t-white" />
          </span>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-4 pl-3 pr-4">
        <p className="flex items-center gap-[5px] text-[13px] font-bold"><MapPin size={12} strokeWidth={3} className="shrink-0 text-[#2F7FD0]" fill="#2F7FD0" stroke="#fff" /> Mes proches</p>
        {autres.length ? autres.slice(0, 3).map(({ p, m }) => (
          <span key={m.id} className="flex min-w-0 items-center gap-1.5">
            <Avatar m={m} size={22} />
            <span className="min-w-0">
              <span className="block truncate text-[12px] font-bold">{m.display_name}</span>
              <span className="block truncate text-[10.5px] font-medium" style={{ color: BRUME }}>{p.lieu || p.ville || 'Position partagée'} · {ago(p.updated_at)}</span>
            </span>
          </span>
        )) : <p className="text-[12px] font-medium leading-snug" style={{ color: BRUME }}>Personne d’autre ne partage sa position pour l’instant.</p>}
      </div>
    </div>
  )
}

/** Un petit plan dessiné : des rues, un parc, la rivière (les vrais widgets montrent le plan d'Apple). */
const Plan = () => (
  <svg viewBox="0 0 150 158" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
    <rect width="150" height="158" fill="#EEF0E6" />
    <path d="M-10 118C30 104 54 126 92 112S150 96 170 104" fill="none" stroke="#B9DDF4" strokeWidth="13" />
    <ellipse cx="38" cy="44" rx="30" ry="20" fill="#CFE8C1" />
    <ellipse cx="118" cy="140" rx="26" ry="14" fill="#CFE8C1" />
    <path d="M-5 72H160M70 -5V170M-5 20L160 92M112 -5L96 170" stroke="#fff" strokeWidth="6" fill="none" />
    <path d="M-5 72H160M70 -5V170" stroke="#F7D88A" strokeWidth="2" fill="none" opacity="0.8" />
  </svg>
)

/** Urgences (moyen) : « Appeler » et « Prévenir » (le contact principal, avec ma position). */
export function ApercuUrgences() {
  const principal = lireContacts()[0]?.nom ?? null
  const bouton = (icone: ReactNode, titre: string, sous: string, fond: string, texte: string, detail: string) => (
    <span className="flex min-w-0 flex-1 flex-col rounded-[17px] p-[11px]" style={{ background: fond, color: texte }}>
      {icone}
      <span className="mt-auto truncate text-[18px] font-extrabold">{titre}</span>
      <span className="truncate text-[11.5px] font-semibold" style={{ color: detail }}>{sous}</span>
    </span>
  )
  return (
    <Widget fond="#fff" className="flex flex-col gap-[9px]">
      <p className="flex items-center gap-[5px] text-[#C9252C]">
        <Siren size={14} strokeWidth={2.6} className="shrink-0" />
        <span className="text-[15px] font-extrabold">Urgences</span>
        <span className="ml-auto min-w-0 truncate text-[11.5px] font-semibold" style={{ color: BRUME }}>{principal ? `${principal} · contact principal` : 'Pas encore de contact d’urgence'}</span>
      </p>
      <div className="flex flex-1 gap-2">
        {bouton(<Phone size={19} fill="currentColor" strokeWidth={0} />, 'Appeler', 'Qui appeler ?', '#C9252C', '#fff', '#FFE5E6')}
        {principal
          ? bouton(<MessageCircle size={19} fill="currentColor" strokeWidth={0} />, 'Prévenir', `${principal} + ma position`, '#FDE8E8', '#A3161F', '#A3161F')
          : bouton(<Plus size={19} strokeWidth={3} />, 'Ajouter', 'Ton contact d’urgence', '#FDE8E8', '#A3161F', '#A3161F')}
      </div>
    </Widget>
  )
}

/** Sondage (moyen) : le sondage du moment, les choix et leurs voix. */
export function ApercuSondage() {
  const { state } = useHome()
  const s = [...state.moments].filter((m) => m.poll_options && m.poll_options.length >= 2 && !m.reply_to).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
  if (!s?.poll_options) {
    return (
      <Widget fond={FOND.lavande} className="flex flex-col items-center justify-center gap-[5px] text-center">
        <Art name="picto-bulle" size={46} />
        <p className="text-[14px] font-bold">Pas de sondage en ce moment</p>
        <p className="text-[11.5px] font-medium" style={{ color: BRUME }}>Lance-en un dans le fil de la famille</p>
      </Widget>
    )
  }
  const choix = s.poll_options
  const votes = state.pollVotes.filter((v) => v.moment_id === s.id)
  const voix = choix.map((_, i) => votes.filter((v) => v.option_index === i).length)
  const total = Math.max(1, voix.reduce((a, b) => a + b, 0))
  const moi = votes.find((v) => v.member_id === state.me.id)?.option_index
  const place = choix.length <= 4 ? choix.length : 3
  const serre = choix.length >= 4
  return (
    <Widget fond={FOND.lavande} className={`flex flex-col ${serre ? 'gap-[3.5px]' : 'gap-[5px]'}`}>
      <p className="flex items-center gap-[7px]">
        <Pastille m={state.members.find((m) => m.id === s.member_id)} taille={serre ? 20 : 24} humeur={false} />
        <span className="min-w-0 truncate text-[14px] font-bold">{s.body?.trim() || 'Sondage'}</span>
      </p>
      {choix.slice(0, place).map((c, i) => (
        <span key={i} className="relative flex items-center gap-[5px] overflow-hidden rounded-[11px] bg-white/85 px-[9px]" style={{ height: serre ? 22 : 26 }}>
          <span className="absolute inset-y-0 left-0 rounded-[11px]" style={{ width: voix[i] ? `max(22px, ${(voix[i] / total) * 100}%)` : 0, background: moi === i ? 'rgba(142,111,240,0.38)' : 'rgba(142,111,240,0.17)' }} />
          {moi === i && <Check size={13} strokeWidth={3.2} className="relative shrink-0" style={{ color: VIOLET_FONCE }} />}
          <span className="relative min-w-0 flex-1 truncate text-[12.5px] font-semibold">{c}</span>
          <span className="relative text-[12.5px] font-bold" style={{ color: VIOLET_FONCE }}>{voix[i]}</span>
        </span>
      ))}
      {choix.length > place && <p className="text-[10.5px] font-semibold" style={{ color: BRUME }}>+ {choix.length - place} autres choix dans NIDOO</p>}
    </Widget>
  )
}

/** Le mur de la famille (grand) : la maison, tout le monde, et ce qui compte en ce moment. */
export function ApercuMur() {
  const { state } = useHome()
  const gens = state.members.slice(0, 6)
  const taille = gens.length <= 3 ? 54 : gens.length <= 5 ? 46 : 40
  const cartes: { art: string; titre: string; sous: string }[] = []
  const recue = [...state.thoughts].filter((t) => t.to_member === state.me.id).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
  const de = recue && state.members.find((m) => m.id === recue.from_member)
  if (recue && de) cartes.push({ art: `geste-${recue.kind}`, titre: `${de.display_name} ${DIT[recue.kind] ?? DIT.mot}`, sous: ago(recue.created_at) })
  const date = upcoming(state.events, 1)[0]
  if (date) cartes.push({ art: date.e.kind === 'anniversaire' ? 'picto-gateau' : date.e.kind === 'rdv' ? 'picto-lieu' : 'picto-fete', titre: date.e.title, sous: date.at.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) })
  const taches = state.items.filter((i) => i.kind === 'tache' && !i.done)
  if (taches.length) cartes.push({ art: 'picto-missions', titre: taches.length === 1 ? '1 chose à faire' : `${taches.length} choses à faire`, sous: taches[0].title })
  const courses = state.items.filter((i) => i.kind === 'course' && !i.done)
  if (courses.length) cartes.push({ art: 'picto-courses', titre: courses.length === 1 ? '1 course à faire' : `${courses.length} courses à faire`, sous: courses[0].title })
  if (!cartes.length) cartes.push({ art: 'picto-etoile', titre: 'Tout est calme à la maison', sous: 'Envoie une attention à un proche' })
  const liste = cartes.slice(0, 4)
  const large = liste.length <= 3
  return (
    <Widget fond={FOND.lavande} className="flex flex-col gap-2">
      <div className="flex items-center gap-2.5">
        <Art name={`maison-${state.family.house_type}`} size={large ? 58 : 50} />
        <span className="min-w-0">
          <span className="block truncate text-[19px] font-bold">{familyLabel(state.family.name)}</span>
          <span className="flex items-center gap-1 text-[12.5px] font-semibold" style={{ color: VIOLET_FONCE }}><Art name="picto-etoile" size={15} /> {state.family.stars} étoiles</span>
        </span>
      </div>
      <div className="flex flex-1 items-center justify-center gap-0.5">
        {gens.map((m) => (
          <span key={m.id} className="flex min-w-0 flex-1 flex-col items-center gap-[3px]" style={{ maxWidth: gens.length <= 3 ? 96 : undefined }}>
            <Pastille m={m} taille={taille} />
            <span className={`max-w-full truncate font-semibold ${gens.length <= 3 ? 'text-[12px]' : 'text-[10.5px]'}`}>{m.id === state.me.id ? 'Moi' : m.display_name}</span>
          </span>
        ))}
      </div>
      <div className={`flex flex-col ${large ? 'gap-2' : 'gap-1.5'}`}>
        {liste.map((c) => (
          <span key={c.titre} className={`flex items-center bg-white/90 ${large ? 'min-h-[52px] gap-[11px] rounded-[18px] px-3 py-1.5' : 'min-h-[40px] gap-[9px] rounded-[15px] px-2.5 py-1'}`}>
            <Art name={c.art} size={large ? 34 : 28} />
            <span className="min-w-0 flex-1">
              <span className={`block truncate font-bold leading-tight ${large ? 'text-[14.5px]' : 'text-[13px]'}`}>{c.titre}</span>
              <span className={`block truncate font-medium leading-tight first-letter:uppercase ${large ? 'text-[12px]' : 'text-[11px]'}`} style={{ color: BRUME }}>{c.sous}</span>
            </span>
            <ChevronRight size={large ? 14 : 13} strokeWidth={3} style={{ color: `${BRUME}99` }} />
          </span>
        ))}
      </div>
    </Widget>
  )
}

/** Notre compagnon (petit) : lui, son amour, et une friandise d'un toucher. */
export function ApercuCompagnon() {
  const { state } = useHome()
  const c = state.pet
  if (!c) {
    return (
      <Widget fond={FOND.aurore} className="flex flex-col items-center justify-center gap-1 text-center">
        <span className="opacity-50"><Art name="pet-panda" size={56} /></span>
        <p className="text-[13px] font-bold">Pas encore de compagnon</p>
        <p className="text-[10.5px] font-medium" style={{ color: BRUME }}>Adoptez-en un dans NIDOO</p>
      </Widget>
    )
  }
  const friandises = state.stock.friandises ?? 0
  return (
    <Widget fond={FOND.aurore} className="flex flex-col items-center justify-center gap-[3px] text-center">
      <Art name={`pet-${c.species}`} size={60} />
      <p className="flex max-w-full items-center gap-[5px]">
        <span className="min-w-0 truncate text-[14.5px] font-bold">{c.name}</span>
        <span className="flex shrink-0 items-center gap-0.5 text-[12px] font-bold" style={{ color: ROSE }}>♥ {c.love}</span>
      </p>
      {friandises > 0
        ? <Pilule><Art name="shop-friandises" size={17} /><span className="text-[12.5px] font-bold">Friandise</span><span className="text-[11px] font-semibold" style={{ color: BRUME }}>×{friandises}</span></Pilule>
        : <p className="line-clamp-2 text-[10.5px] font-medium" style={{ color: BRUME }}>Plus de friandises{N}: passe à la boutique</p>}
    </Widget>
  )
}

// ───────── Sur l'écran verrouillé ─────────
// (Elisa, 20 déc. : « des petits widgets pour l'écran verrouillé ») L'iPhone y dessine les widgets en blanc
// translucide : des symboles et des chiffres. L'aperçu les montre sur un fond d'écran, sous l'heure.

const VOILE = 'rgba(255,255,255,0.16)'
/** Les humeurs en symboles, comme le widget (VueFamille.symbole). */
const SYMBOLE_HUMEUR: Record<string, LucideIcon> = { heureux: Sun, serein: Leaf, motive: Zap, fete: PartyPopper, nostalgique: Sparkles, bof: CircleMinus, fatigue: Moon, malade: Thermometer, stresse: Tornado, agace: CloudLightning, triste: CloudRain, chagrin: CloudDrizzle }
const Rond = ({ children, label }: { children: ReactNode; label?: string }) => (
  <span aria-label={label} className="grid h-[68px] w-[68px] shrink-0 place-items-center rounded-full text-white" style={{ background: VOILE }}>{children}</span>
)
const Rect = ({ children }: { children: ReactNode }) => (
  <span className="flex h-[68px] min-w-0 flex-1 flex-col justify-center rounded-[18px] px-2.5 text-left text-white" style={{ background: 'rgba(255,255,255,0.1)' }}>{children}</span>
)
/** Un anneau à moitié plein, comme les jauges de l'écran verrouillé. */
const Anneau = ({ v, children }: { v: number; children: ReactNode }) => (
  <span className="relative grid h-[54px] w-[54px] place-items-center">
    <svg viewBox="0 0 54 54" className="absolute inset-0"><circle cx="27" cy="27" r="23" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="5" />
      <circle cx="27" cy="27" r="23" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${Math.max(0.02, Math.min(1, v)) * 144.5} 144.5`} transform="rotate(-90 27 27)" /></svg>
    {children}
  </span>
)

/** Le fond d'écran, l'heure, et les widgets de l'écran verrouillé. */
function Verrouille({ children }: { children: ReactNode }) {
  const maintenant = new Date()
  return (
    <div data-verrouille className="mx-auto w-full max-w-[338px] overflow-hidden rounded-[26px] px-4 pb-5 pt-4 font-rond text-white" style={{ background: 'linear-gradient(165deg, #4B3C9E 0%, #7A5AE0 45%, #E68FB1 100%)' }}>
      <p className="text-center text-[13px] font-semibold opacity-85 first-letter:uppercase">{maintenant.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <p className="text-center text-[64px] font-bold leading-none tracking-tight [font-variant-numeric:tabular-nums]">{maintenant.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
      <div className="mt-4 flex items-center gap-2.5">{children}</div>
    </div>
  )
}

/** Les versions d'écran verrouillé d'un widget (null : il n'en a pas). */
export function ApercuVerrouille({ kind }: { kind: string }) {
  const { state } = useHome()
  const serie = useSerie()
  if (kind === 'NidooSerie') {
    const n = serie?.jours ?? 0
    const ajd = !!serie?.aujourdhui
    return (
      <Verrouille>
        <Rond label={`${n} jours de suite`}><span className="flex flex-col items-center leading-none"><Flame size={15} strokeWidth={2.6} fill={ajd ? '#fff' : 'none'} /><span className="text-[23px] font-extrabold">{n}</span></span></Rond>
        <Rect>
          <span className="flex items-center gap-1 truncate text-[15px] font-bold"><Flame size={13} strokeWidth={2.8} fill={ajd ? '#fff' : 'none'} /> {n > 0 ? `${n} jour${n > 1 ? 's' : ''} de suite` : 'Pas encore de série'}</span>
          <span className="flex items-center gap-1 text-[12px] font-semibold opacity-90"><Star size={10} fill="#fff" strokeWidth={0} /> {state.family.stars} étoiles</span>
          <span className="truncate text-[12px] opacity-80">{ajd ? 'Aujourd’hui, c’est fait' : n > 0 ? 'Passe aujourd’hui pour la garder' : 'Passe à la maison pour commencer'}</span>
        </Rect>
      </Verrouille>
    )
  }
  if (kind === 'NidooPotager') {
    const ouvert = state.houseItems.includes('potager')
    const arrose = (state.arroseurs ?? []).includes(state.me.id)
    const mur = state.plots.find((p) => plantStage(p.plant, p.growth) === 'mur')
    const avancee = (p: { plant: string; growth: number }) => Math.min(1, p.growth / (PLANTS.find((x) => x.key === p.plant)?.ripe ?? 1))
    const moyenne = state.plots.length ? state.plots.reduce((a, p) => a + avancee(p), 0) / state.plots.length : 0
    const Icone = !ouvert ? Lock : mur ? Star : !state.plots.length ? Plus : arrose ? Check : Droplet
    const titre = !ouvert ? 'Notre potager' : mur ? 'Prêt à récolter' : !state.plots.length ? 'Rien de planté' : arrose ? 'C’est arrosé' : `Elles ont soif${N}!`
    return (
      <Verrouille>
        <Rond label={titre}><Anneau v={ouvert ? moyenne : Math.min(1, state.family.stars / 50)}><Icone size={17} strokeWidth={2.8} fill={Icone === Droplet || Icone === Star ? '#fff' : 'none'} /></Anneau></Rond>
        <Rect>
          <span className="flex items-center gap-1 truncate text-[15px] font-bold"><Icone size={13} strokeWidth={2.8} fill={Icone === Droplet || Icone === Star ? '#fff' : 'none'} /> {titre}</span>
          {ouvert && state.plots.length ? (
            <span className="mt-1 flex gap-1.5">{state.plots.slice(0, 3).map((p) => <span key={p.plot} className="h-[5px] flex-1 overflow-hidden rounded-full bg-white/25"><span className="block h-full rounded-full bg-white" style={{ width: `${avancee(p) * 100}%` }} /></span>)}</span>
          ) : null}
          <span className="mt-0.5 truncate text-[12px] opacity-80">{!ouvert ? 'Il s’ouvre à 50 étoiles' : arrose || mur ? 'Touche pour le voir' : 'Touche pour arroser'}</span>
        </Rect>
      </Verrouille>
    )
  }
  if (kind === 'NidooFamille') {
    const autres = state.members.filter((m) => m.id !== state.me.id)
    const aujourdhui = (m: Member) => (isToday(m.mood_at) ? m.mood : null)
    const gens = [...autres.filter((m) => aujourdhui(m)), ...autres.filter((m) => !aujourdhui(m)), state.me].slice(0, 4)
    return (
      <Verrouille>
        <Rect>
          <span className="flex items-start justify-around gap-1">
            {gens.map((m) => (
              <span key={m.id} className="flex min-w-0 flex-1 flex-col items-center gap-px">
                <span className="relative">
                  <span className="block rounded-full opacity-90 [filter:grayscale(1)_brightness(1.25)]"><Avatar m={m} size={30} /></span>
                  {(() => {
                    const Sym = SYMBOLE_HUMEUR[aujourdhui(m) ?? '']
                    return Sym ? <span className="absolute -bottom-0.5 -right-1.5 grid h-4 w-4 place-items-center rounded-full bg-black/50"><Sym size={9} strokeWidth={3} /></span> : null
                  })()}
                </span>
                <span className="max-w-full truncate text-[10.5px] font-semibold">{m.id === state.me.id ? 'Moi' : m.display_name}</span>
              </span>
            ))}
          </span>
        </Rect>
      </Verrouille>
    )
  }
  if (kind === 'NidooBisou') {
    const p = state.members.find((m) => m.id !== state.me.id && m.user_id)
    return (
      <Verrouille>
        <Rond label="Bisou"><span className="flex flex-col items-center leading-tight"><Heart size={15} fill="#fff" strokeWidth={0} /><span className="text-[9px] font-extrabold uppercase">Bisou</span><span className="max-w-[56px] truncate text-[10px] font-semibold">{p?.display_name ?? ''}</span></span></Rond>
      </Verrouille>
    )
  }
  if (kind === 'NidooUrgences') return <Verrouille><Rond label="Urgences : qui appeler ?"><Siren size={26} strokeWidth={2.2} /></Rond></Verrouille>
  if (kind === 'NidooAttentions') {
    const r = [...state.thoughts].filter((t) => t.to_member === state.me.id).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
    const de = r && state.members.find((m) => m.id === r.from_member)
    return (
      <Verrouille>
        <Rect>
          <span className="flex items-center gap-1 truncate text-[15px] font-bold"><Heart size={13} fill="#fff" strokeWidth={0} /> {de?.display_name ?? 'Attentions'}</span>
          <span className="truncate text-[12px] opacity-90">{r ? DIT[r.kind] ?? DIT.mot : 'Pas encore d’attention'}</span>
          {r && <span className="truncate text-[11px] opacity-75">{ago(r.created_at)}</span>}
        </Rect>
      </Verrouille>
    )
  }
  if (kind === 'NidooHumeur') {
    const mienne = isToday(state.me.mood_at) ? state.me.mood : null
    const Sym = SYMBOLE_HUMEUR[mienne ?? ''] ?? Sun
    const nom = HUMEURS.find(([k]) => k === mienne)?.[1] ?? 'Humeur ?'
    return <Verrouille><Rond label={`Mon humeur : ${nom}`}><span className="flex flex-col items-center gap-0.5 leading-none"><Sym size={20} strokeWidth={2.4} /><span className="max-w-[58px] truncate text-[9px] font-extrabold">{nom}</span></span></Rond></Verrouille>
  }
  if (kind === 'NidooDates') {
    const d = upcoming(state.events, 1)[0]
    const jours = d ? Math.max(0, Math.round((new Date(d.at.getFullYear(), d.at.getMonth(), d.at.getDate()).getTime() - new Date(new Date().toDateString()).getTime()) / 864e5)) : null
    return (
      <Verrouille>
        <Rond label="Prochaine date"><span className="flex flex-col items-center leading-none"><CalendarDays size={14} strokeWidth={2.6} /><span className="text-[22px] font-extrabold">{jours ?? '–'}</span><span className="text-[9px] font-bold">{jours === 1 ? 'jour' : 'jours'}</span></span></Rond>
        <Rect>
          <span className="truncate text-[15px] font-bold">{d ? d.e.title : 'Rien de prévu'}</span>
          <span className="truncate text-[12px] opacity-80 first-letter:uppercase">{d ? d.at.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Ajoute une date dans NIDOO'}</span>
        </Rect>
      </Verrouille>
    )
  }
  return null
}
