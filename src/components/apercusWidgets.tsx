// Dans « Mes widgets », ceux de l'écran verrouillé, dessinés comme le vrai (ios/App/NidooWidgets), avec la vraie famille.
// (Ceux de l'écran d'accueil sont montrés pour de vrai depuis le 25 déc. : voir demo.tsx.)
import { BicepsFlexed, CalendarDays, CheckCheck, ListChecks, Utensils, CircleMinus, CloudDrizzle, CloudLightning, CloudRain, Heart, HeartHandshake, Leaf, Mail, Moon, PartyPopper, Siren, Sparkles, Sun, Thermometer, Tornado, Zap, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { euro, totalDuMois } from '../lib/budget'
import { depenseDans } from '../lib/enveloppes'
import { useHome } from '../lib/store'
import { useBudget } from '../lib/useBudget'
import type { Member, ThoughtKind } from '../lib/types'
import { moodOf } from '../lib/data'
import { isToday, todayKey } from '../lib/util'
import { upcoming } from '../screens/Home'
import { GESTE_DIT, useGeste } from './scenesGestes'
import { Art, Avatar } from './ui'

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

/** « Budget » : le premier qu'on voit, comme le widget (VuesBudget.swift) ; rien encore : un exemple. */
function BudgetVerrou() {
  const { state, api } = useHome(), { etat } = useBudget(api, state.family.id, state.me.id), mois = todayKey().slice(0, 7)
  const autre = etat?.autres?.find((x) => !x.range), l = etat?.depenses ?? []
  const [nom, montant, depense] = etat?.budget ? ['La maison', etat.budget.repere, totalDuMois(l.filter((d) => !d.enveloppe), mois)] : autre ? [autre.nom, autre.montant, depenseDans(l, autre, mois)] : ['La maison', 60000, 31200]
  const reste = (montant ?? 0) - depense, part = montant ? Math.min(1, Math.max(0, depense / montant)) : 0, prix = euro(montant ? Math.abs(reste) : depense, true)
  return (
    <Verrouille>
      <Rond>
        <span className="relative grid h-full w-full place-items-center">
          {!!montant && <svg viewBox="0 0 68 68" className="absolute inset-0 -rotate-90" fill="none" stroke="#fff" strokeWidth="6" aria-hidden="true"><circle cx="34" cy="34" r="30" opacity=".28" /><circle cx="34" cy="34" r="30" strokeLinecap="round" strokeDasharray={`${part * 188.5} 188.5`} /></svg>}
          <span className="flex flex-col items-center leading-none"><span className={`font-extrabold ${prix.length > 6 ? 'text-[10.5px]' : 'text-[15px]'}`}>{prix}</span><span className="mt-0.5 text-[9px] font-semibold opacity-85">{!montant ? 'dépensé' : reste < 0 ? 'de plus' : 'reste'}</span></span>
        </span>
      </Rond>
      <Rect>
        <span className="truncate text-[13px] font-bold leading-tight">{nom}</span>
        <span className="truncate leading-tight"><span className="text-[19px] font-extrabold">{prix}</span> <span className="text-[12px] font-semibold opacity-85">{!montant ? 'dépensés' : reste < 0 ? 'de plus' : 'restants'}</span></span>
        {!!montant && <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/25"><span className="block h-full rounded-full bg-white" style={{ width: `${part * 100}%` }} /></span>}
      </Rect>
    </Verrouille>
  )
}

/** Les versions d'écran verrouillé d'un widget (null : il n'en a pas). */
export function ApercuVerrouille({ kind }: { kind: string }) {
  const { state } = useHome()
  if (kind === 'NidooNuits') return <Verrouille><Rond label="Nos nuits"><Moon size={26} fill="currentColor" /></Rond></Verrouille>
  if (kind === 'NidooCompagnon') return <Verrouille><Rond label="Notre compagnon"><span className="opacity-95 [filter:grayscale(1)_brightness(1.3)]"><Art name={state.pet ? 'pet-' + state.pet.species : 'pet-panda'} size={52} /></span></Rond></Verrouille>
  if (kind === 'NidooAFaire') {
    const n = state.items.filter((item) => item.kind === 'tache' && !item.done).length
    const Icone = n ? ListChecks : CheckCheck
    return <Verrouille><Rect><span className="flex items-center gap-2 font-bold"><Icone size={21} />À faire<span className="ms-auto text-[24px]">{n}</span></span></Rect></Verrouille>
  }
  if (kind === 'NidooRepas') {
    // Une démonstration, comme sur l’écran d’accueil, sans lire les menus de la maison.
    return <Verrouille><Rect><span className="flex items-center gap-1 text-[13px] font-semibold"><Utensils size={13} />Ce soir</span><span className="truncate text-[16px] font-bold">Pâtes bolognaise</span></Rect></Verrouille>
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
  if (kind === 'NidooBudget') return <BudgetVerrou />
  if (kind === 'NidooUrgences') return <Verrouille><Rond label="Urgences : qui appeler ?"><Siren size={26} strokeWidth={2.2} /></Rond></Verrouille>
  if (kind === 'NidooHumeur') {
    const mienne = isToday(state.me.mood_at) ? state.me.mood : null
    const Sym = SYMBOLE_HUMEUR[mienne ?? ''] ?? Sun
    const nom = HUMEURS.find(([k]) => k === mienne)?.[1] ?? moodOf(mienne)?.label ?? 'Humeur ?'
    return <Verrouille><Rond label={`Mon humeur : ${nom}`}><span className="flex flex-col items-center gap-0.5 leading-none"><Sym size={19} strokeWidth={2.4} /><span className="max-w-[47px] truncate text-center font-extrabold" style={{ fontSize: nom.length > 9 ? 7 : 9 }}>{nom}</span></span></Rond></Verrouille>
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
