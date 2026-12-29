// « Mes widgets » (Elisa, 3 déc.) : plus d'aperçus en long dans l'onglet Famille ; un catalogue à part, filtré par
// taille. Un widget touché : le vrai, en mouvement (Elisa, 25 déc.), ses tailles, et « Comment l'ajouter ».
import { Check, ChevronRight, Lock } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { CATALOGUE, NOM_PLACE, placesDe, taillesTexte, catalogueDe, type Place, type WidgetNidoo } from '../lib/catalogueWidgets'
import { demoDuWidget } from '../lib/demos'
import { select, tap } from '../lib/haptic'
import { NATIF_IOS, pontSait } from '../lib/pont'
import { useHome, useStore } from '../lib/store'
import { ApercuVerrouille } from './apercusWidgets'
import { Demo } from './demo'
import { PoserUnWidget } from './monPersonnage'
import { Art, Btn, Nombre, Sheet } from './ui'

/** Une appli installée avant un widget reçoit cette page à distance, pas encore le widget : elle ne le propose pas. */
const ARRIVES = { NidooGestes: 'gestesRendus', NidooNuits: 'nuits', NidooDeux: 'deux', NidooBudget: 'budget', NidooBudgetMois: 'budgetMois', NidooBudgetMochi: 'budgetMois', NidooBudgetNoter: 'budgetMois' } as const
const posable = (w: WidgetNidoo) => !(w.kind in ARRIVES) || !NATIF_IOS || pontSait(ARRIVES[w.kind as keyof typeof ARRIVES])

/** La taille la plus parlante, montrée d'abord. */
const DABORD = (w: WidgetNidoo): Place => (w.tailles.includes('moyen') ? 'moyen' : w.tailles[0] ?? 'verrouille')

/** Le choix d'une taille, ou d'un filtre : pâle et cerné quand il est pris, avec une coche (pas seulement une couleur). */
function Pastille({ pris, onClick, children }: { pris: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={pris} onClick={() => (select(), onClick())}
      className={`presse flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sous font-semibold transition-[background-color,box-shadow] duration-200 ${pris ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_1.8px_#b7a0ee]' : 'bg-carte text-encre shadow-carte'}`}>
      {pris && <Check size={14} strokeWidth={3.2} className="-ml-0.5 shrink-0" aria-hidden="true" />}{children}
    </button>
  )
}

/** La fiche d'un widget : le vrai, pris sur un iPhone, avant et après le toucher (Elisa, 25 déc.), ses tailles, et ce que
 *  la démonstration ne dit pas. */
function Fiche({ w, place, setPlace }: { w: WidgetNidoo; place: Place; setPlace: (p: Place) => void }) {
  const demo = demoDuWidget(w.kind, place)
  return (
    <>
      <div key={place} className="anim-fondu pt-1">
        {demo ? <Demo nom={demo} /> : <div role="img" aria-label={`${w.nom}, ${NOM_PLACE[place].toLowerCase()}`}><ApercuVerrouille kind={w.kind} /></div>}
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Taille">
        {placesDe(w).map((p) => <Pastille key={p} pris={place === p} onClick={() => setPlace(p)}>{p === 'verrouille' && <Lock size={13} strokeWidth={2.6} aria-hidden="true" />}{NOM_PLACE[p]}</Pastille>)}
      </div>
      <p className="mx-auto mt-4 max-w-[330px] px-1 text-center text-sous text-brume [text-wrap:balance]">{w.long}</p>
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
  // (une coque d'avant le 28 déc. montre toujours la dernière maison ouverte : on ne promet rien)
  const plusieurs = useStore().circles.length > 1 && (!NATIF_IOS || pontSait('maisons'))
  const liste = catalogueDe(filtre, !NATIF_IOS || pontSait('widgetsVerrou'), !NATIF_IOS || pontSait('widgetRepasPetit')).filter(posable)
  // la fiche s'ouvre à la taille qu'on cherchait, sinon à la plus parlante
  // chaque étape commence en haut ; en revenant à la liste, on retrouve la ligne qu'on avait touchée
  const corps = useRef<HTMLDivElement>(null), ligne = useRef(0)
  const boite = () => corps.current?.closest<HTMLElement>('.nidoo-sheet-scroll')
  useLayoutEffect(() => { const b = boite(); if (b) b.scrollTop = choisi || comment ? 0 : ligne.current }, [choisi, comment])
  const ouvrir = (w: WidgetNidoo) => { tap(); ligne.current = boite()?.scrollTop ?? 0; setPlace(filtre !== 'tous' ? filtre : DABORD(w)); setChoisi(w) }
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
      {plusieurs && (
        <div className="mt-4 flex items-center gap-3 rounded-[20px] bg-white px-4 py-3.5 shadow-carte">
          <span className="flex shrink-0 -space-x-2" aria-hidden="true"><Art name="maison-maison" size={36} /><Art name="autre-maison" size={36} /></span>
          <p className="min-w-0 flex-1 text-note text-brume"><b className="block text-sous font-semibold text-encre">Un widget pour chaque maison</b>Appuie longtemps dessus, puis « Modifier le widget ».</p>
        </div>
      )}
      <button type="button" onClick={() => (tap(), setComment(true))} className="presse mx-auto mt-3 flex min-h-11 items-center gap-0.5 px-3 text-sous font-semibold text-teinte-fonce">
        Comment ajouter un widget <ChevronRight size={16} strokeWidth={2.4} aria-hidden="true" />
      </button>
      </div>}
      </div>
    </Sheet>
  )
}

export const NOMBRE_WIDGETS = CATALOGUE.filter(posable).length
