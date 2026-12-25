// Dans « Mes widgets », ceux de l'écran verrouillé, dessinés comme le vrai (ios/App/NidooWidgets), avec la vraie famille.
// (Ceux de l'écran d'accueil sont montrés pour de vrai depuis le 25 déc. : voir demo.tsx.)
import { BicepsFlexed, CalendarDays, CircleMinus, CloudDrizzle, CloudLightning, CloudRain, Heart, HeartHandshake, Leaf, Mail, Moon, PartyPopper, Siren, Sparkles, Sun, Thermometer, Tornado, Zap, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useHome } from '../lib/store'
import type { Member, ThoughtKind } from '../lib/types'
import { isToday } from '../lib/util'
import { upcoming } from '../screens/Home'
import { GESTE_DIT, useGeste } from './scenesGestes'
import { Avatar } from './ui'

/** Les humeurs du widget « Mon humeur » (Mots.humeurs), dans son ordre. */
const HUMEURS = [
  ['heureux', 'Au top', '#F5B700'], ['serein', 'Zen', '#12A594'], ['motive', 'À fond', '#F76B15'], ['fete', 'En fête', '#D6409F'],
  ['fatigue', 'Fatigue', '#8E8AA6'], ['stresse', 'Stress', '#E5484D'], ['nostalgique', 'Nostalgie', '#6E56CF'], ['triste', 'Coup de mou', '#3E9BE9'],
] as const

const VOILE = 'rgba(255,255,255,0.16)'
/** Les humeurs en symboles, comme le widget (VueFamille.symbole). */
const SYMBOLE_HUMEUR: Record<string, LucideIcon> = { heureux: Sun, serein: Leaf, motive: Zap, fete: PartyPopper, nostalgique: Sparkles, bof: CircleMinus, fatigue: Moon, malade: Thermometer, stresse: Tornado, agace: CloudLightning, triste: CloudRain, chagrin: CloudDrizzle }
/** Un geste en symbole (Geste.symbole, Gestes.swift). */
const SYMBOLE_GESTE: Record<ThoughtKind, LucideIcon> = { calin: HeartHandshake, bisou: Heart, coeur: Heart, courage: BicepsFlexed, mot: Mail }
const Rond = ({ children, label }: { children: ReactNode; label?: string }) => (
  <span aria-label={label} className="grid h-[68px] w-[68px] shrink-0 place-items-center rounded-full text-white" style={{ background: VOILE }}>{children}</span>
)
const Rect = ({ children }: { children: ReactNode }) => (
  <span className="flex h-[68px] min-w-0 flex-1 flex-col justify-center rounded-[18px] px-2.5 text-left text-white" style={{ background: 'rgba(255,255,255,0.1)' }}>{children}</span>
)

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

/** Le geste, fait par les figurines, comme l'écran verrouillé le dessine : sans couleurs. */
function PoseVerrou({ k, de, a }: { k: ThoughtKind; de: Member; a: Member }) {
  const deux = k === 'calin' || k === 'bisou'
  const u = useGeste(deux ? k : k === 'coeur' ? 'pense' : 'joie', de, deux ? a : undefined)
  return <span className={`block h-[52px] shrink-0 ${deux ? 'w-[74px]' : 'w-[52px]'}`}>{u && <img src={u} alt="" draggable={false} className="anim-fondu h-full w-full object-contain opacity-95 [filter:grayscale(1)_brightness(1.3)]" />}</span>
}

/** Les versions d'écran verrouillé d'un widget (null : il n'en a pas). */
export function ApercuVerrouille({ kind }: { kind: string }) {
  const { state } = useHome()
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
  if (kind === 'NidooGestes') {
    const t = state.thoughts.filter((x) => x.to_member === state.me.id).sort((x, y) => y.created_at.localeCompare(x.created_at))[0]
    const de = t && state.members.find((m) => m.id === t.from_member)
    const Sym = de ? SYMBOLE_GESTE[t.kind] : Heart
    return (
      <Verrouille>
        <Rond label={de ? `${de.display_name} ${GESTE_DIT[t.kind].fait}` : 'Câlins et bisous'}>
          <span className="flex flex-col items-center gap-0.5 leading-none"><Sym size={de ? 21 : 26} strokeWidth={2.3} fill={Sym === Heart ? 'currentColor' : 'none'} />{de && <span className="max-w-[56px] truncate text-[10px] font-extrabold">{de.display_name}</span>}</span>
        </Rond>
        <Rect>
          {de ? (
            <span className="flex items-center gap-2">
              <PoseVerrou k={t.kind} de={de} a={state.me} />
              <span className="min-w-0"><span className="block truncate text-[15px] font-bold leading-tight">{de.display_name}</span><span className="line-clamp-2 text-[12px] font-semibold leading-tight opacity-85">{t.kind === 'mot' && t.message ? t.message : GESTE_DIT[t.kind].fait}</span></span>
            </span>
          ) : <span className="text-[13px] font-bold leading-tight">Fais un câlin à quelqu’un</span>}
        </Rect>
      </Verrouille>
    )
  }
  if (kind === 'NidooUrgences') return <Verrouille><Rond label="Urgences : qui appeler ?"><Siren size={26} strokeWidth={2.2} /></Rond></Verrouille>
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
