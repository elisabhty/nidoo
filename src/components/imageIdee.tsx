import type { Idee } from '../lib/tournee'
/** L'image d'une proposition : le plat ou la tasse de Nidoo, la photo d'une recette de la maison, sinon son émoji, sinon sa première lettre. */
export function ImageIdee({ idee, taille, className = '' }: { idee: Idee; taille: number; className?: string }) {
  const boite = { width: taille, height: taille }
  if (idee.image) return <img src={idee.image} alt="" width={taille} height={taille} loading="lazy" decoding="async" draggable={false} style={boite} className={`shrink-0 select-none ${idee.image.startsWith('./art/') ? 'object-contain' : 'rounded-[30%] object-cover'} ${className}`} />
  return <span aria-hidden="true" style={{ ...boite, fontSize: taille * (idee.emoji ? 0.62 : 0.46) }} className={`grid shrink-0 place-items-center rounded-[32%] bg-teinte-doux font-rond font-bold leading-none text-teinte-fonce ${className}`}>{idee.emoji || [...idee.nom][0]?.toUpperCase()}</span>
}
