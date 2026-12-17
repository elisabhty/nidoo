import { ChevronDown, ClipboardPaste, Plus, Sparkles } from 'lucide-react'
import { Btn, pousserVers } from './ui'

// Chaque illustration occupe un carré dans une planche commune aux onglets ou aux occasions.
const scenes = {
  noel:         { image: 'envies-occasions', position: 'left',   teinte: '#eaf6f2' },
  anniversaire: { image: 'envies-occasions', position: 'center', teinte: '#fff0e8' },
  cadeau:       { image: 'envies-occasions', position: 'right',  teinte: '#f1ebff' },
  resto:        { image: 'envies-lieux',     position: 'left',   teinte: '#ffede1' },
  lieu:         { image: 'envies-lieux',     position: 'right',  teinte: '#eeeaff' },
}

export type SceneEnvie = keyof typeof scenes

type Props = {
  scene: SceneEnvie
  titre: string
  description: string
  ajout?: { libelle: string; ouvrir: () => void }
  /** une seconde action, légère, sous la première : « Coller un lien TikTok / Insta » (Elisa, 15 déc.) */
  coller?: { libelle: string; onClick: () => void }
  /** l'image choisie pour une liste qu'on a créée (« picto-fete »), à la place de celle de la scène */
  art?: string | null
}

export function IllustrationEnvie({ scene, className }: Pick<Props, 'scene'> & { className: string }) {
  const { image, position } = scenes[scene]
  return <img className={className} style={{ objectPosition: position }} src={`./art/${image}.webp`} alt="" draggable={false} />
}

export function CarteEnvieVide({ scene, titre, description, ajout, coller, art }: Props) {
  const { teinte } = scenes[scene]
  return (
    <div className="groupe flex flex-col items-center px-5 py-6 text-center shadow-carte" style={{ backgroundImage: `radial-gradient(ellipse 75% 55% at 50% 20%, ${teinte}, transparent)` }}>
      <div aria-hidden="true" className="relative mb-4 aspect-square w-[clamp(124px,23svh,204px)] max-w-[65%]">
        <span className="absolute inset-x-[12%] bottom-0 h-[6%] rounded-[50%] bg-[#522a69]/15 blur-[5px]" />
        {art
          ? <img key={art} src={`./art/${art}.webp`} alt="" draggable={false} className="flotte-doux absolute inset-[10%] h-[80%] w-[80%] select-none object-contain" />
          : <IllustrationEnvie key={scene} scene={scene} className="flotte-doux absolute inset-0 h-full w-full select-none object-cover" />}
      </div>
      <h2 className="text-balance font-rond text-titre2 wrap-anywhere">{titre}</h2>
      <p className="mt-2 max-w-[34ch] text-balance text-sous text-brume">{description}</p>
      {ajout && <Btn className="mt-5 max-w-sm" onClick={ajout.ouvrir}><Plus className="shrink-0" size={18} aria-hidden="true" />{ajout.libelle}</Btn>}
      {coller && (
        <button type="button" onClick={coller.onClick} className="presse mt-3 flex min-h-10 items-center gap-1.5 rounded-full bg-teinte-doux px-4 text-note font-bold text-teinte-fonce">
          <Sparkles size={15} strokeWidth={2.4} aria-hidden="true" /> {coller.libelle}
        </button>
      )}
    </div>
  )
}

/** Plus rien dans la liste, tout est testé ou reçu : une carte qui le dit, et de quoi ajouter la suite sans remonter
 *  jusqu'au « + ». */
export function CarteListeFinie({ titre, description, ajout, coller }: {
  titre: string; description: string; ajout?: { libelle: string; ouvrir: () => void }; coller?: () => void
}) {
  return (
    <div className="anim-entre mt-3 flex flex-col items-center rounded-groupe border-[1.5px] border-dashed border-[#D8CDF5] bg-carte/70 px-5 py-5 text-center">
      <span className="grid size-10 place-items-center rounded-full bg-teinte-doux text-teinte" aria-hidden="true"><Sparkles size={20} strokeWidth={2.2} /></span>
      <p className="mt-2.5 text-sous font-bold wrap-anywhere">{titre}</p>
      <p className="mt-1 max-w-[32ch] text-balance text-note text-brume">{description}</p>
      {(ajout || coller) && <div className="mt-3.5 flex flex-wrap justify-center gap-2">
        {ajout && <button type="button" onClick={ajout.ouvrir} className="presse flex min-h-10 items-center gap-1.5 rounded-full bg-teinte px-4 text-note font-bold text-white">
          <Plus size={16} strokeWidth={2.6} aria-hidden="true" /> {ajout.libelle}
        </button>}
        {coller && <button type="button" onClick={coller} className="presse flex min-h-10 items-center gap-1.5 rounded-full bg-teinte-doux px-4 text-note font-bold text-teinte-fonce">
          <ClipboardPaste size={15} strokeWidth={2.4} aria-hidden="true" /> Coller un lien
        </button>}
      </div>}
    </div>
  )
}

/** Le titre de ce qui est fait (« Déjà testés », « Déjà reçus »), sous la liste : il se déplie. */
export function TitreDeja({ titre, nombre, ouvert, basculer }: { titre: string; nombre: number; ouvert: boolean; basculer: () => void }) {
  return (
    <button type="button" onClick={(e) => {
      // il s'ouvre sous le pli : la page descend pour le montrer (son bloc : le titre et sa liste)
      if (!ouvert) pousserVers(e.currentTarget.closest('[data-glisse]')?.parentElement)
      basculer()
    }} aria-expanded={ouvert} className="presse flex min-h-11 w-full items-center gap-2 px-1 text-left">
      <span className="flex-1 font-rond text-titre3 font-bold">{titre} <span className="font-sans text-legende font-medium tabular-nums text-brume">{nombre}</span></span>
      <ChevronDown size={18} className={`text-brume transition-transform motion-reduce:transition-none ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
  )
}
