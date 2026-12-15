import { Plus, Sparkles } from 'lucide-react'
import { Btn } from './ui'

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
