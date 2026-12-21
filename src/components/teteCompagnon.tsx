import { CARACTERES } from '../lib/data'
import { compagnonJeu } from '../lib/compagnonJeu'
import { animal } from '../lib/habitsAnimaux'
import { PetFigure } from './pet'

// La tête du compagnon dans un rond, comme l'avatar d'un proche (Elisa, 21 déc. : « l'animal de compagnie choisi, avec
// sa tête »). Son dessin entier (public/art/pet-<espèce>.webp, avec ce qu'il porte) est agrandi et cadré sur sa tête
// d'après ses repères (lib/animaux.ts) : le milieu entre ses yeux, du haut du crâne au menton, et la largeur de ses joues.
export function TeteCompagnon({ taille = 40, className = '' }: { taille?: number; className?: string }) {
  const c = compagnonJeu()
  const a = animal(c.species)
  // sa tête (les joues) remplit 80 % du rond, ses oreilles dépassent à peine ; son centre : entre ses yeux, un peu
  // au-dessus du milieu entre le crâne et le menton
  const zoom = 0.8 / (a.joue * 2)
  const cx = a.ex
  const cy = (a.crane + a.menton) / 2 - 0.02
  const fond = CARACTERES[c.species]?.fond ?? '#FFEDE2'
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-full ${className}`} style={{ width: taille, height: taille, background: fond }} role="img" aria-label={c.nom}>
      <span className="absolute block" style={{ width: `${zoom * 100}%`, left: `${(0.5 - cx * zoom) * 100}%`, top: `${(0.5 - cy * zoom) * 100}%` }}>
        <PetFigure pet={{ species: c.species, outfit: c.outfit }} className="w-full" />
      </span>
    </span>
  )
}
