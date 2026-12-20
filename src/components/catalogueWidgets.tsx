// « Mes widgets » (Elisa, 3 déc.) : plus d'aperçus en long dans l'onglet Famille ; un catalogue à part, filtré par
// taille. Un widget touché : son aperçu (la vraie maison, la vraie liste, quand on sait la dessiner ici), ses tailles,
// et « Comment l'ajouter ».
import { Check, ChevronRight, Droplet, Lock, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { CATALOGUE, NOM_TAILLE, taillesTexte, widgetsDe, type Taille, type WidgetNidoo } from '../lib/catalogueWidgets'
import { DECOS, plantArt, plantOf, plantStage } from '../lib/data'
import { dateDe, recetteDe, useMenus } from '../lib/menus'
import { CARRES } from '../lib/potager'
import { tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { Drawing } from '../lib/types'
import { dayLabel, isToday, timeLabel } from '../lib/util'
import { upcoming } from '../screens/Home'
import { ApercuCompagnon, ApercuFamille, ApercuHumeur, ApercuMur, ApercuOuEst, ApercuPhoto, ApercuSondage, ApercuUrgences, ApercuVerrouille } from './apercusWidgets'
import House from './House'
import { WidgetsSheet } from './monPersonnage'
import { EventIcon } from './sheets'
import { Art, Btn, Nombre, Segments, Sheet } from './ui'

const N = '\u00A0'

/** Une tuile à la taille d'un widget de l'iPhone (petit 158, moyen 338 × 158, grand 338 × 354). */
function Cadre({ taille, children }: { taille: Taille; children: ReactNode }) {
  return (
    <div className={`${taille === 'petit' ? 'w-[158px]' : 'w-full max-w-[338px]'} ${taille === 'grand' ? 'h-[354px]' : 'h-[158px]'} relative mx-auto overflow-hidden rounded-[26px] bg-carte shadow-carte`}>
      {children}
    </div>
  )
}

/** L'aperçu d'un widget : dessiné ici quand on sait le faire, sinon sa grande image. */
function Apercu({ w, onDraw, onOpen }: { w: WidgetNidoo; onDraw: () => void; onOpen: (d: Drawing) => void }) {
  const { state } = useHome()
  const { family, members, me } = state
  const people = members.map((m) => ({ m, mood: isToday(m.mood_at) ? m.mood : null, label: m.display_name, me: m.id === me.id }))
  const maison = (ratio?: number) => (
    <House type={family.house_type} items={state.houseItems} people={people} cares={state.cares} since={state.houseSince} pet={state.pet} plots={state.plots} gold={state.owned.includes('gamelle:or')} ratio={ratio} className="h-full" />
  )
  if (w.kind === 'NidooMaison') return <Cadre taille="moyen">{maison(338 / 158)}</Cadre>
  if (w.kind === 'NidooPotager') return <Cadre taille="moyen"><ApercuPotager /></Cadre>
  // les neuf qui n'avaient qu'une icône (Elisa, 20 déc.) : dessinés comme sur l'iPhone, à leur taille la plus parlante
  if (w.kind === 'NidooFamille') return <Cadre taille="moyen"><ApercuFamille /></Cadre>
  // (20 déc. : Notre photo n'a plus de moyen) le petit, comme sur l'écran d'accueil
  if (w.kind === 'NidooPhoto') return <Cadre taille="petit"><ApercuPhoto petit /></Cadre>
  if (w.kind === 'NidooHumeur') return <Cadre taille="moyen"><ApercuHumeur /></Cadre>
  if (w.kind === 'NidooOuEst') return <Cadre taille="moyen"><ApercuOuEst /></Cadre>
  if (w.kind === 'NidooUrgences') return <Cadre taille="moyen"><ApercuUrgences /></Cadre>
  if (w.kind === 'NidooSondage') return <Cadre taille="moyen"><ApercuSondage /></Cadre>
  if (w.kind === 'NidooMur') return <Cadre taille="grand"><ApercuMur /></Cadre>
  if (w.kind === 'NidooCompagnon') return <Cadre taille="petit"><ApercuCompagnon /></Cadre>
  if (w.kind === 'NidooSerie') return <ApercuVerrouille kind={w.kind} />
  if (w.kind === 'NidooRepas') return <Cadre taille="moyen"><ApercuRepas /></Cadre>
  if (w.kind === 'NidooDates') {
    const next = upcoming(state.events, 2)
    return (
      <Cadre taille="petit">
        <div className="flex h-full flex-col justify-start gap-2 p-3.5">
          <p className="text-mini font-semibold uppercase tracking-wide text-rouge">À venir</p>
          {next.length ? next.map(({ e, at }) => (
            <div key={e.id} className="flex items-center gap-2">
              <EventIcon event={e} size={24} />
              <div className="min-w-0">
                <p className="truncate text-note font-semibold">{e.title}</p>
                <p className="text-mini text-brume">{dayLabel(at)}{e.all_day ? '' : ` · ${timeLabel(at)}`}</p>
              </div>
            </div>
          )) : <p className="text-note text-brume">Rien de prévu</p>}
        </div>
      </Cadre>
    )
  }
  if (w.kind === 'NidooAFaire') {
    const todo = state.items.filter((i) => i.kind === 'tache' && !i.done).slice(0, 4)
    return (
      <Cadre taille="moyen">
        <div className="flex h-full flex-col justify-start gap-2 p-4">
          <p className="text-mini font-semibold uppercase tracking-wide text-teinte">À faire</p>
          {todo.length ? todo.map((i) => (
            <div key={i.id} className="flex items-center gap-2">
              <span className="h-[15px] w-[15px] shrink-0 rounded-full border-[1.5px] border-pale" />
              <span className="truncate text-note font-medium">{i.title}</span>
            </div>
          )) : <p className="text-note text-brume">Tout est fait</p>}
        </div>
      </Cadre>
    )
  }
  return (
    <div className="mx-auto flex h-[158px] w-full max-w-[338px] flex-col items-center justify-center rounded-[26px] bg-linear-to-b from-teinte-doux to-peche-doux">
      <Art name={w.art} size={84} />
    </div>
  )
}

/** « Repas de la semaine », comme dans l'appli iPhone (VuesOrganisation.swift, VueRepas) : la bande des sept jours, les
 *  deux prochains repas prévus, et les courses qu'il reste. */
function ApercuRepas() {
  const { state, api } = useHome()
  const auj = new Date()
  const { jours, menus } = useMenus(api, state.family.id, auj)
  const prevus = new Set(menus.map((m) => m.jour))
  const courses = state.items.filter((i) => i.kind === 'course' && !i.done).length
  const midiPasse = auj.getHours() >= 14
  const prochains = menus
    .filter((m) => !(m.jour === jours[0] && m.repas === 'midi' && midiPasse))
    .sort((a, b) => (a.jour + (a.repas === 'midi' ? 0 : 1)).localeCompare(b.jour + (b.repas === 'midi' ? 0 : 1)))
  const groupes: { cle: string; jour: string; repas: string; noms: string[]; emoji?: string }[] = []
  for (const m of prochains) {
    const cle = `${m.jour}|${m.repas}`
    const r = recetteDe(m)
    const g = groupes.find((x) => x.cle === cle)
    if (g) g.noms.push(r?.nom ?? m.titre ?? 'Un plat')
    else groupes.push({ cle, jour: m.jour, repas: m.repas, noms: [r?.nom ?? m.titre ?? 'Un plat'], emoji: r?.emoji })
  }
  const moment = (jour: string, repas: string) => {
    const n = jours.indexOf(jour)
    if (n <= 0) return repas === 'midi' ? 'Ce midi' : 'Ce soir'
    if (n === 1) return `Demain ${repas}`
    const j = dateDe(jour).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')
    return `${j.charAt(0).toUpperCase()}${j.slice(1)} ${repas}`
  }
  return (
    <div className="flex h-full flex-col gap-2 p-4" style={{ background: 'linear-gradient(135deg, #FFF3EA, #FBD9E6)' }}>
      <p className="flex items-center gap-1.5 text-[13.5px] font-bold">
        <Art name="picto-repas" size={20} /> <span className="min-w-0 flex-1 truncate">Repas de la semaine</span>
        {courses > 0 && <span className="flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-[11.5px]"><Art name="picto-courses" size={14} />{courses}</span>}
      </p>
      <div className="flex gap-1">
        {jours.map((j, i) => (
          <span key={j} className={`flex flex-1 flex-col items-center rounded-[10px] py-0.5 ${i === 0 ? 'bg-teinte text-white' : 'bg-white/70'}`}>
            <span className={`text-[9px] font-semibold uppercase ${i === 0 ? 'text-white/85' : 'text-brume'}`}>{dateDe(j).toLocaleDateString('fr-FR', { weekday: 'narrow' })}</span>
            <span className="text-[12.5px] font-bold leading-tight">{dateDe(j).getDate()}</span>
            <span className={`mt-px h-1 w-1 rounded-full ${prevus.has(j) ? (i === 0 ? 'bg-white' : 'bg-teinte') : ''}`} />
          </span>
        ))}
      </div>
      {groupes.length ? groupes.slice(0, 2).map((g) => (
        <p key={g.cle} className="flex min-w-0 items-center gap-1.5 text-[12.5px]">
          <span className="w-[74px] shrink-0 font-semibold text-brume">{moment(g.jour, g.repas)}</span>
          {g.emoji && <span>{g.emoji}</span>}
          <span className="truncate font-semibold">{g.noms.join(' · ')}</span>
        </p>
      )) : <p className="m-auto text-center text-note font-semibold">Rien de prévu cette semaine</p>}
    </div>
  )
}

/** « Notre potager », comme dans l'appli iPhone (ios/App/NidooWidgets/VuesCompagnon.swift) : les mêmes mots, les mêmes
 *  images, le vrai potager de la maison. */
function ApercuPotager() {
  const { state } = useHome()
  const { family, plots, houseItems, members, me } = state
  const ouvert = houseItems.includes('potager')
  const palier = DECOS.find((d) => d.key === 'potager')!.cost
  const famille = members.filter((m) => m.user_id).length
  const arroseurs = state.arroseurs ?? []
  const arrose = arroseurs.includes(me.id) || (famille < 2 && arroseurs.length > 0)
  const tous = famille >= 2 && arroseurs.length >= famille
  const mur = plots.find((p) => plantStage(p.plant, p.growth) === 'mur')
  const geste = !ouvert ? 'ferme' : mur ? 'recolter' : !plots.length ? 'semer' : arrose ? 'arrose' : 'arroser'
  const info = mur && plantOf(mur.plant)
  const titre = geste === 'ferme' ? family.stars >= palier ? `Prêt à ouvrir${N}!` : 'Notre potager'
    : geste === 'recolter' ? `${info?.name} prêt${info?.key === 'tournesol' ? '' : info?.key === 'salade' || info?.key === 'citrouille' ? 'e' : 'es'}${N}!`
      : geste === 'semer' ? 'Rien de planté' : geste === 'arroser' ? `Elles ont soif${N}!` : tous ? `Pousse ×2${N}!` : `C’est arrosé${N}!`
  const detail = geste === 'ferme' ? family.stars >= palier ? 'Ouvre-le dans Nidoo.' : `Il s’ouvre à ${palier} étoiles.`
    : geste === 'recolter' ? `+${info?.reward} étoiles pour la maison.` : geste === 'semer' ? 'Touche pour choisir tes graines.'
      : geste === 'arroser' ? famille >= 2 ? `Tous ensemble${N}: ça pousse ×2.` : 'Un arrosage, et tout pousse.'
        : famille < 2 ? `Ça a poussé. À demain${N}!` : tous ? 'Toute la famille a arrosé.' : `Encore ${famille - arroseurs.length} pour la pousse ×2.`
  const pilule = 'mt-auto flex h-[31px] items-center justify-center gap-1 rounded-full text-[12.5px] font-bold shadow-[0_1.5px_3px_rgba(102,70,204,0.12)]'
  return (
    <div className="flex h-full gap-3.5 p-4" style={{ background: 'linear-gradient(135deg, #F5FBEF, #D3EBC5)' }}>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="flex items-center gap-1 text-[12px] font-bold text-vert-fonce"><Art name="plant-pousse" size={17} /> Notre potager</p>
        <p className="mt-0.5 truncate font-rond text-[17px] font-bold leading-tight">{titre}</p>
        <p className="mt-1 line-clamp-2 text-[11.5px] font-medium leading-snug text-brume">{detail}</p>
        {geste === 'ferme' ? (
          <span className={`${pilule} relative overflow-hidden bg-white text-vert-fonce`}>
            <span className="absolute inset-y-0 left-0 rounded-full bg-[#D3EDD8]" style={{ width: `${Math.max(12, Math.min(100, (family.stars / palier) * 100))}%` }} />
            <span className="relative flex items-center gap-1 tabular-nums">{Math.min(family.stars, palier)} / {palier} <Art name="picto-etoile" size={13} /></span>
          </span>
        ) : geste === 'recolter' ? (
          <span className={`${pilule} bg-[#F8C64A] text-[#3B2A06]`}>Récolter <span className="opacity-70">+{info?.reward}</span><Art name="picto-etoile" size={13} /></span>
        ) : geste === 'arroser' ? (
          <span className={`${pilule} bg-[#E4F3FF] text-[#17629C]`}><Droplet size={12} fill="#3B8FD9" strokeWidth={0} /> Arroser <span className="opacity-70">+1</span><Art name="picto-etoile" size={13} /></span>
        ) : geste === 'arrose' ? (
          <span className={`${pilule} bg-white/70 text-vert-fonce`}><Check size={13} strokeWidth={3} className="text-vert" /> {famille >= 2 && !tous ? `${arroseurs.length}/${famille} ont arrosé` : 'À demain'}</span>
        ) : (
          <span className={`${pilule} bg-white text-encre`}><Plus size={13} strokeWidth={3} className="text-vert-fonce" /> Semer</span>
        )}
      </div>
      <div className="flex w-[150px] shrink-0 flex-col justify-center gap-1.5">
        <div className="relative flex h-[62px] items-end">
          <span className="absolute inset-x-0 bottom-0 h-[33px] rounded-[12px] p-[4.5px]" style={{ background: 'linear-gradient(#B98256, #8A5A35)' }}><span className={`block h-full rounded-[8px] ${ouvert ? 'bg-[#6E4A2E]' : 'bg-[#5A3B22]'}`} /></span>
          {CARRES.map((c, n) => {
            const p = plots.find((x) => x.plot === n)
            return (
              <span key={n} className="relative flex flex-1 justify-center pb-[5px]">
                {!ouvert ? <img src={`./art/bac-${c.plante}.webp`} alt="" className="h-[52px] w-[52px] object-contain object-bottom opacity-70 saturate-[0.3]" />
                  : p ? <img src={`./art/bac-${plantArt(p.plant, p.growth)}.webp`} alt="" className="h-[52px] w-[52px] object-contain object-bottom" />
                    : <span className="mb-1 grid h-6 w-6 place-items-center rounded-full bg-white/20 text-white"><Plus size={13} strokeWidth={3.2} /></span>}
              </span>
            )
          })}
          {!ouvert && <span className="absolute -right-1 -top-1 grid h-[26px] w-[26px] place-items-center rounded-full bg-[#FFF3D0] text-[#8F5F06] ring-[1.5px] ring-[#F5B82E]"><Lock size={12} strokeWidth={3} /></span>}
        </div>
        {ouvert && <div className="flex">
          {CARRES.map((_, n) => {
            const p = plots.find((x) => x.plot === n)
            const i = p && plantOf(p.plant)
            const pret = !!p && !!i && p.growth >= i.ripe
            return (
              <span key={n} className="flex flex-1 justify-center">
                <span className={`rounded-full px-[7px] py-[2.5px] text-[10.5px] font-bold tabular-nums ${pret ? 'bg-[#F8C64A] text-[#3B2A06]' : 'bg-white/75 text-vert-fonce'}`}>
                  {!p || !i ? 'À semer' : pret ? `Prêt${N}!` : `${Math.min(p.growth, i.ripe)}/${i.ripe}`}
                </span>
              </span>
            )
          })}
        </div>}
      </div>
    </div>
  )
}

/** Un widget : l'aperçu, ce qu'il fait, ses tailles, et comment l'ajouter. */
function WidgetSheet({ w, onDraw, onOpen, onClose }: { w: WidgetNidoo; onDraw: () => void; onOpen: (d: Drawing) => void; onClose: () => void }) {
  const [comment, setComment] = useState(false)
  return (
    <Sheet title={w.nom} onClose={onClose}>
      <Apercu w={w} onDraw={onDraw} onOpen={onOpen} />
      {/* aussi sur l'écran verrouillé : à quoi il y ressemble, en blanc sur le fond d'écran */}
      {w.verrouille && w.tailles.length > 0 && (
        <>
          <h3 className="mb-2 mt-5 px-1 text-sous font-semibold text-brume">Sur l’écran verrouillé</h3>
          <ApercuVerrouille kind={w.kind} />
        </>
      )}
      <p className="mt-4 px-1 text-corps text-encre">{w.long}</p>
      <h3 className="mb-2 mt-5 px-1 text-sous font-semibold text-brume">Tailles disponibles</h3>
      <div className="flex flex-wrap gap-1.5 px-1">
        {w.tailles.map((t) => (
          <span key={t} className="rounded-full bg-carte px-3 py-1.5 text-sous font-semibold text-encre shadow-carte">{NOM_TAILLE[t]}</span>
        ))}
        {w.verrouille && (
          <span className="flex items-center gap-1 rounded-full bg-carte px-3 py-1.5 text-sous font-semibold text-encre shadow-carte">
            <Lock size={13} strokeWidth={2.6} aria-hidden="true" /> Écran verrouillé
          </span>
        )}
      </div>
      <Btn className="mt-6" onClick={() => setComment(true)}>Comment l’ajouter</Btn>
      {comment && <WidgetsSheet onClose={() => setComment(false)} />}
    </Sheet>
  )
}

/** Le catalogue : les widgets de NIDOO, filtrés par taille. */
export function CatalogueWidgets({ onDraw, onOpen, onClose }: { onDraw: () => void; onOpen: (d: Drawing) => void; onClose: () => void }) {
  const [filtre, setFiltre] = useState<Taille | 'tous'>('tous')
  const [choisi, setChoisi] = useState<WidgetNidoo | null>(null)
  const [comment, setComment] = useState(false)
  const liste = widgetsDe(filtre)
  return (
    <Sheet title="Mes widgets" onClose={onClose} tall>
      <p className="px-1 text-sous text-brume">Ta famille, directement sur ton écran d’accueil.</p>
      <div className="mt-3">
        <Segments passage value={filtre} onChange={(f) => setFiltre(f)} options={[{ key: 'tous', label: 'Tous' }, { key: 'petit', label: 'Petit' }, { key: 'moyen', label: 'Moyen' }, { key: 'grand', label: 'Grand' }]} />
      </div>
      {/* un autre filtre : les lignes arrivent l'une après l'autre (la relecture du 6 déc.) ; le nombre se compte */}
      <p className="mt-2.5 px-1 text-note text-brume" aria-live="polite"><Nombre n={liste.length} /> widget{liste.length > 1 ? 's' : ''}{filtre === 'tous' ? '' : filtre === 'petit' ? ' en petit format' : filtre === 'moyen' ? ' en format moyen' : ' en grand format'}</p>
      <div key={filtre} className="cascade groupe mt-1.5 shadow-carte" role="list" aria-label={`${liste.length} widgets`}>
        {liste.map((w, i) => (
          <button
            key={w.kind}
            type="button"
            role="listitem"
            onClick={() => (tap(), setChoisi(w))}
            className="presse-ligne ligne-glisse flex w-full items-center gap-3 pl-3.5 text-left"
          >
            <span className="vignette grid h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-[#F4F1FA]" aria-hidden="true">
              <Art name={w.art} size={36} />
            </span>
            <span className={`flex min-h-[66px] min-w-0 flex-1 items-center gap-2 py-2.5 pr-3.5 ${i < liste.length - 1 ? 'border-b border-trait' : ''}`}>
              <span className="min-w-0 flex-1">
                <span className="block wrap-break-word text-corps font-semibold">{w.nom}</span>
                <span className="block wrap-break-word text-note text-brume">{w.court}</span>
                <span className="mt-0.5 block text-mini font-semibold text-teinte-fonce">{taillesTexte(w)}</span>
              </span>
              <ChevronRight size={17} strokeWidth={2.5} className="fleche shrink-0 text-pale" aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>
      <button type="button" onClick={() => (tap(), setComment(true))} className="presse mx-auto mt-3 flex min-h-11 items-center gap-0.5 px-3 text-sous font-semibold text-teinte-fonce">
        Comment ajouter un widget <ChevronRight size={16} strokeWidth={2.4} aria-hidden="true" />
      </button>
      {choisi && <WidgetSheet w={choisi} onDraw={onDraw} onOpen={onOpen} onClose={() => setChoisi(null)} />}
      {comment && <WidgetsSheet onClose={() => setComment(false)} />}
    </Sheet>
  )
}

export const NOMBRE_WIDGETS = CATALOGUE.length
