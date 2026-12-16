// Ce qu'on gagne, partout pareil : l'étoile dorée de la maison et le cœur rose de l'amour, en images, jamais en
// caractères gris dans le texte (Elisa, 16 déc. : « les +1 en noir comme ça, c'est pas UI/UX »).
import { Art } from './ui'

const PICTOS = { '★': { art: 'picto-etoile', un: 'étoile', des: 'étoiles', k: 1 }, '♥': { art: 'picto-coeur', un: 'cœur', des: 'cœurs', k: 0.86 } } as const
type Signe = keyof typeof PICTOS

/** L'étoile ou le cœur, à la taille du texte. */
function Picto({ s, taille, dit = '' }: { s: Signe; taille: number; dit?: string }) {
  return <Art name={PICTOS[s].art} size={Math.round(taille * PICTOS[s].k)} alt={dit} className="inline-block shrink-0" />
}

/** « +1 étoile », « +1 cœur » : une pastille chacun, à sa couleur. `fonce` : posée sur une carte violette. */
export function Gain({ etoiles = 0, amour = 0, fonce = false }: { etoiles?: number; amour?: number; fonce?: boolean }) {
  const une = (s: Signe, n: number, couleur: string) => n > 0 && (
    <span className={`inline-flex h-6 items-center gap-[3px] whitespace-nowrap rounded-full pl-2 pr-1.5 text-[13px] font-bold leading-none ${fonce ? 'bg-white/20 text-white' : couleur}`}>
      +{n} <Picto s={s} taille={16} dit={n > 1 ? PICTOS[s].des : PICTOS[s].un} />
    </span>
  )
  return <span className="inline-flex flex-wrap items-center gap-1.5">{une('★', etoiles, 'bg-[#FFF3D6] text-[#7A5200]')}{une('♥', amour, 'bg-[#FDE8EF] text-[#A93764]')}</span>
}

const MORCEAU = /([+−-]?\d*[\s  ]?[★♥])/
/** Une phrase où une étoile ou un cœur s'écrit « 50 ★ » : le signe devient son image, collée à son nombre. */
export function Pictos({ children, taille = 16 }: { children: string; taille?: number }) {
  return (
    <>
      {children.split(MORCEAU).map((x, i) => {
        const s = x.slice(-1) as Signe
        if (!(s in PICTOS)) return x
        const n = x.slice(0, -1).trim()
        return <span key={i} className="whitespace-nowrap">{n}{n && ' '}<Art name={PICTOS[s].art} size={Math.round(taille * PICTOS[s].k)} alt={/^[+−-]?1$/.test(n) ? PICTOS[s].un : PICTOS[s].des} className="picto-texte inline-block" /></span>
      })}
    </>
  )
}
/** La même phrase pour VoiceOver. */
export const lirePictos = (t: string) => t.replace(/([+−-]?\d*)[\s  ]?([★♥])/g, (_, n: string, s: Signe) => `${n} ${/^[+−-]?1$/.test(n) ? PICTOS[s].un : PICTOS[s].des}`.trim())
