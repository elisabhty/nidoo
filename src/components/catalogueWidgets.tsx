// « Mes widgets » (Elisa, 3 déc.) : plus d'aperçus en long dans l'onglet Famille ; un catalogue à part, filtré par
// taille. Un widget touché : son aperçu (la vraie maison, la vraie liste, quand on sait la dessiner ici), ses tailles,
// et « Comment l'ajouter ».
import { ChevronRight, Lock } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { CATALOGUE, NOM_TAILLE, taillesTexte, widgetsDe, type Taille, type WidgetNidoo } from '../lib/catalogueWidgets'
import { tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { Drawing } from '../lib/types'
import { dayLabel, isToday, timeLabel } from '../lib/util'
import { upcoming } from '../screens/Home'
import { DrawingWidget } from './drawing'
import House from './House'
import { WidgetsSheet } from './monPersonnage'
import { EventIcon } from './sheets'
import { Art, Btn, Nombre, Segments, Sheet } from './ui'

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
  if (w.kind === 'NidooAttentions') return <Cadre taille="moyen"><DrawingWidget compact onOpen={onOpen} onDraw={onDraw} /></Cadre>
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

/** Un widget : l'aperçu, ce qu'il fait, ses tailles, et comment l'ajouter. */
function WidgetSheet({ w, onDraw, onOpen, onClose }: { w: WidgetNidoo; onDraw: () => void; onOpen: (d: Drawing) => void; onClose: () => void }) {
  const [comment, setComment] = useState(false)
  return (
    <Sheet title={w.nom} onClose={onClose}>
      <Apercu w={w} onDraw={onDraw} onOpen={onOpen} />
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
