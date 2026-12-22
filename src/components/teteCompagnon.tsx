import { CARACTERES } from '../lib/data'
import { compagnonJeu } from '../lib/compagnonJeu'
import { animal, boiteHabit, depasse } from '../lib/habitsAnimaux'
import { PetFigure } from './pet'

// La tête du compagnon dans un rond, comme l'avatar d'un proche (Elisa, 21 déc. : « l'animal de compagnie choisi, avec
// sa tête »). Son dessin entier (public/art/pet-<espèce>.webp, avec ce qu'il porte) est agrandi et cadré sur sa tête
// d'après ses repères (lib/animaux.ts) : le milieu entre ses yeux, du haut du crâne au menton, et la largeur de ses joues.
/** le cadre de sa tête, oreilles comprises, en fractions de son image (public/art/pet-<espèce>.webp) : cy, la hauteur
 *  du milieu entre le bout de ses oreilles et son menton ; r, le rayon qui contient ses oreilles, le haut de sa tête et
 *  ses joues depuis ce point (entre ses yeux). Mesuré sur la transparence de chaque dessin. */
const CADRE_TETE: Record<string, { cy: number; r: number }> = {
  chat: { cy: 0.318, r: 0.398 },
  chien: { cy: 0.305, r: 0.378 },
  lapin: { cy: 0.356, r: 0.404 },
  renard: { cy: 0.325, r: 0.409 },
  panda: { cy: 0.322, r: 0.421 },
  koala: { cy: 0.329, r: 0.466 },
  pingouin: { cy: 0.284, r: 0.307 },
  hibou: { cy: 0.304, r: 0.4 },
}

export function TeteCompagnon({ taille = 40, className = '' }: { taille?: number; className?: string }) {
  const c = compagnonJeu()
  const a = animal(c.species)
  // toute sa tête dans le rond, oreilles comprises (Elisa, 21 déc. : « intégrer les oreilles, celles du lapin, du
  // renard, du panda ») : le rond est centré entre ses yeux, à mi-hauteur entre le bout de ses oreilles et son menton,
  // et assez grand pour que ses oreilles et ses joues y tiennent (CADRE_TETE, mesuré sur chaque dessin) ; son corps,
  // sous le menton, peut être coupé par le bas du rond
  const k = CADRE_TETE[c.species] ?? CADRE_TETE.chat
  // avec son bonnet : du pompon au menton, dans l'image que PetFigure a rapetissée d'autant
  const bonnet = c.outfit === 'habit:bonnet' ? boiteHabit(c.outfit, c.species) : null
  const trop = 1 + depasse(c.outfit, c.species)
  const haut = bonnet ? Math.min(bonnet.t, k.cy - k.r * 0.9) : 0
  const r = (bonnet ? Math.max(k.r, (a.menton - haut) / 2 + 0.02) : k.r) / trop
  const zoom = 0.47 / r
  const cx = 0.5 + (a.ex - 0.5) / trop
  const cy = 1 - (1 - (bonnet ? (haut + a.menton) / 2 : k.cy)) / trop
  const fond = CARACTERES[c.species]?.fond ?? '#FFEDE2'
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-full ${className}`} style={{ width: taille, height: taille, background: fond }} role="img" aria-label={c.nom}>
      <span className="absolute block" style={{ width: `${zoom * 100}%`, left: `${(0.5 - cx * zoom) * 100}%`, top: `${(0.5 - cy * zoom) * 100}%` }}>
        <PetFigure pet={{ species: c.species, outfit: c.outfit }} className="w-full" />
      </span>
    </span>
  )
}
