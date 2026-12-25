// « Mes widgets » (Elisa, 3 déc.) : plus d'aperçus en long dans l'onglet Famille ; un catalogue à part, filtré par
// taille. Un widget touché : son aperçu (la vraie maison, la vraie liste, quand on sait la dessiner ici), ses tailles,
// et « Comment l'ajouter ».
import { Check, ChevronRight, Lock } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { CATALOGUE, NOM_PLACE, placesDe, taillesTexte, widgetsDe, type Place, type Taille, type WidgetNidoo } from '../lib/catalogueWidgets'
import { dateDe, recetteDe, useMenus } from '../lib/menus'
import { select, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import { tachesAFaire } from '../lib/tachesRepetees'
import { dayLabel, isToday, timeLabel } from '../lib/util'
import { upcoming } from '../screens/Home'
import { ApercuCompagnon, ApercuFamille, ApercuHumeur, ApercuPhoto, ApercuSondage, ApercuUrgences, ApercuVerrouille } from './apercusWidgets'
import House from './House'
import { PoserUnWidget } from './monPersonnage'
import { EventIcon } from './sheets'
import { Art, Btn, Nombre, Sheet } from './ui'

const N = '\u00A0'

/** Une tuile à la taille d'un widget de l'iPhone (petit 158, moyen 338 × 158, grand 338 × 354). */
function Cadre({ taille, children }: { taille: Taille; children: ReactNode }) {
  return (
    <div className={`${taille === 'petit' ? 'w-[158px]' : 'w-full max-w-[338px]'} ${taille === 'grand' ? 'h-[354px]' : 'h-[158px]'} relative mx-auto overflow-hidden rounded-[26px] bg-carte shadow-carte`}>
      {children}
    </div>
  )
}

/** La taille que l'appli sait dessiner avec la vraie maison ; les autres montrent le widget pris sur un iPhone, avec une
 *  famille d'exemple (ci/galerie). */
const EN_VRAI: Record<string, Taille> = { NidooMaison: 'moyen', NidooFamille: 'moyen', NidooPhoto: 'petit', NidooHumeur: 'moyen', NidooUrgences: 'moyen', NidooSondage: 'moyen', NidooCompagnon: 'petit', NidooRepas: 'moyen', NidooDates: 'petit', NidooAFaire: 'moyen' }

/** L'aperçu d'un widget : dessiné ici quand on sait le faire, sinon sa grande image. */
function Apercu({ w }: { w: WidgetNidoo }) {
  const { state } = useHome()
  const { family, members, me } = state
  const people = members.map((m) => ({ m, mood: isToday(m.mood_at) ? m.mood : null, label: m.display_name, me: m.id === me.id }))
  const maison = (ratio?: number) => (
    <House type={family.house_type} items={state.houseItems} people={people} cares={state.cares} since={state.houseSince} pet={state.pet} gold={state.owned.includes('gamelle:or')} ratio={ratio} className="h-full" />
  )
  if (w.kind === 'NidooMaison') return <Cadre taille="moyen">{maison(338 / 158)}</Cadre>
  // les neuf qui n'avaient qu'une icône (Elisa, 20 déc.) : dessinés comme sur l'iPhone, à leur taille la plus parlante
  if (w.kind === 'NidooFamille') return <Cadre taille="moyen"><ApercuFamille /></Cadre>
  // (20 déc. : Notre photo n'a plus de moyen) le petit, comme sur l'écran d'accueil
  if (w.kind === 'NidooPhoto') return <Cadre taille="petit"><ApercuPhoto petit /></Cadre>
  if (w.kind === 'NidooHumeur') return <Cadre taille="moyen"><ApercuHumeur /></Cadre>
  if (w.kind === 'NidooUrgences') return <Cadre taille="moyen"><ApercuUrgences /></Cadre>
  if (w.kind === 'NidooSondage') return <Cadre taille="moyen"><ApercuSondage /></Cadre>
  if (w.kind === 'NidooCompagnon') return <Cadre taille="petit"><ApercuCompagnon /></Cadre>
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
    const todo = tachesAFaire(state.items).slice(0, 4)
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
      <ArtWidget w={w} size={84} />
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

/** Le choix d'une taille, ou d'un filtre : pâle et cerné quand il est pris, avec une coche (pas seulement une couleur). */
function Pastille({ pris, onClick, children }: { pris: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={pris} onClick={() => (select(), onClick())}
      className={`presse flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sous font-semibold transition-[background-color,box-shadow] duration-200 ${pris ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_1.8px_#b7a0ee]' : 'bg-carte text-encre shadow-carte'}`}>
      {pris && <Check size={14} strokeWidth={3.2} className="-ml-0.5 shrink-0" aria-hidden="true" />}{children}
    </button>
  )
}

/** La fiche d'un widget : l'aperçu à la taille choisie, et ce qu'il fait. */
function Fiche({ w, place, setPlace }: { w: WidgetNidoo; place: Place; setPlace: (p: Place) => void }) {
  const vrai = place === EN_VRAI[w.kind]
  return (
    <>
      <div key={place} className="anim-fondu" role="img" aria-label={`${w.nom}, ${NOM_PLACE[place].toLowerCase()}`}>
        {place === 'verrouille' ? <ApercuVerrouille kind={w.kind} /> : vrai ? <Apercu w={w} /> : (
          // (sur un petit iPhone, il rapetisse en entier : jamais rogné)
          <img src={`./art/widgets/${w.kind}-${place}.webp`} alt="" draggable={false} className={`mx-auto block rounded-[26px] shadow-carte ${place === 'petit' ? 'w-[158px]' : 'w-full max-w-[338px]'}`} style={{ aspectRatio: place === 'petit' ? '1' : place === 'moyen' ? '364 / 170' : '364 / 382' }} />
        )}
        <p className="mt-2 h-5 text-center text-note text-brume">{place === 'verrouille' || vrai ? '' : 'Avec une famille d’exemple'}</p>
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-2" role="group" aria-label="Taille">
        {placesDe(w).map((p) => <Pastille key={p} pris={place === p} onClick={() => setPlace(p)}>{p === 'verrouille' && <Lock size={13} strokeWidth={2.6} aria-hidden="true" />}{NOM_PLACE[p]}</Pastille>)}
      </div>
      <p className="mt-5 px-1 text-corps text-encre">{w.long}</p>
    </>
  )
}

/** « Notre compagnon » : le vôtre, pas un autre (Elisa, 24 déc. : le panda s'affichait dans une maison qui a un chaton). */
function ArtWidget({ w, size }: { w: { kind: string; art: string }; size: number }) {
  const { state } = useHome()
  return <Art name={w.kind === 'NidooCompagnon' && state.pet ? `pet-${state.pet.species}` : w.art} size={size} />
}

/** Le catalogue : les widgets de NIDOO, filtrés par taille. Une seule fenêtre (audit du 25 déc.) : la liste, la fiche, puis
 *  comment l'ajouter ; la flèche revient d'un pas, la croix ferme tout. Avant, trois feuilles s'empilaient, avec trois croix. */
export function CatalogueWidgets({ onClose }: { onClose: () => void }) {
  const [filtre, setFiltre] = useState<Place | 'tous'>('tous')
  const [choisi, setChoisi] = useState<WidgetNidoo | null>(null)
  const [place, setPlace] = useState<Place>('moyen')
  const [comment, setComment] = useState(false)
  const liste = widgetsDe(filtre)
  // la fiche s'ouvre à la taille qu'on cherchait, sinon à celle qu'on sait montrer avec sa vraie famille
  // chaque étape commence en haut ; en revenant à la liste, on retrouve la ligne qu'on avait touchée
  const corps = useRef<HTMLDivElement>(null), ligne = useRef(0)
  const boite = () => corps.current?.closest<HTMLElement>('.nidoo-sheet-scroll')
  useLayoutEffect(() => { const b = boite(); if (b) b.scrollTop = choisi || comment ? 0 : ligne.current }, [choisi, comment])
  const ouvrir = (w: WidgetNidoo) => { tap(); ligne.current = boite()?.scrollTop ?? 0; setPlace(filtre !== 'tous' ? filtre : EN_VRAI[w.kind] ?? w.tailles[0]); setChoisi(w) }
  const titre = comment ? 'Comment l’ajouter' : choisi ? choisi.nom : 'Mes widgets'
  return (
    <Sheet title={titre} onClose={onClose} tall retour={comment ? () => setComment(false) : choisi ? () => setChoisi(null) : undefined}
      footer={comment ? <Btn onClick={onClose}>Compris</Btn> : choisi ? <Btn onClick={() => (tap(), setComment(true))}>Comment l’ajouter</Btn> : undefined}>
      <div ref={corps}>
      {comment ? <div key="comment" className="anim-fondu"><PoserUnWidget verrouille={!!choisi && place === 'verrouille'} nom={choisi?.nom} taille={choisi && place !== 'verrouille' ? NOM_PLACE[place] : undefined} /></div>
      : choisi ? <div key={choisi.kind} className="anim-fondu">
        <Fiche w={choisi} place={place} setPlace={setPlace} />
        <button type="button" onClick={() => (tap(), setChoisi(null))} className="presse mx-auto mt-4 flex min-h-11 items-center px-3 text-sous font-semibold text-teinte-fonce">Retour aux widgets</button>
      </div> : <div key="liste" className="anim-fondu">
      <p className="px-1 text-sous text-brume">Ta famille, directement sur ton écran d’accueil.</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filtrer les widgets">
        {(['tous', 'petit', 'moyen', 'grand', 'verrouille'] as const).map((f) => <Pastille key={f} pris={filtre === f} onClick={() => setFiltre(f)}>{f === 'verrouille' && <Lock size={13} strokeWidth={2.6} aria-hidden="true" />}{f === 'tous' ? 'Tous' : NOM_PLACE[f]}</Pastille>)}
      </div>
      {/* un autre filtre : les lignes arrivent l'une après l'autre (la relecture du 6 déc.) ; le nombre se compte */}
      <p className="mt-2.5 px-1 text-note text-brume" aria-live="polite"><Nombre n={liste.length} /> widget{liste.length > 1 ? 's' : ''}{filtre === 'tous' ? '' : filtre === 'petit' ? ' en petit format' : filtre === 'moyen' ? ' en format moyen' : filtre === 'grand' ? ' en grand format' : ' pour l’écran verrouillé'}</p>
      <div key={filtre} className="cascade groupe mt-1.5 shadow-carte" role="list" aria-label={`${liste.length} widgets`}>
        {liste.map((w, i) => (
          <button
            key={w.kind}
            type="button"
            role="listitem"
            onClick={() => ouvrir(w)}
            className="presse-ligne ligne-glisse flex w-full items-center gap-3 pl-3.5 text-left"
          >
            <span className="vignette grid h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-[#F4F1FA]" aria-hidden="true">
              <ArtWidget w={w} size={36} />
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
      </div>}
      </div>
    </Sheet>
  )
}

export const NOMBRE_WIDGETS = CATALOGUE.length
