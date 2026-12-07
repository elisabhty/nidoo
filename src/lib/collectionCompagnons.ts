import type { Pet, PetSnapshot } from './types'

export function prixCompagnon(species: string, pet: Pet | null, dejaAdopte: boolean, prix = 30) {
  return pet?.species === species || pet?.collection?.[species] || (!pet && !dejaAdopte) ? 0 : prix
}

/** Les soins, le prénom et les accessoires sont propres à chaque compagnon. */
export function activerCompagnon(pet: Pet | null, species: string, name: string, date: string): Pet {
  if (pet?.species === species) return pet
  const collection = { ...pet?.collection }
  const ancien = collection[species]
  delete collection[species]
  if (pet) {
    const { collection: _, ...snapshot } = pet
    collection[pet.species] = snapshot
  }
  const prochain: PetSnapshot = ancien ?? { species, name: name.trim().slice(0, 24), love: 0, outfit: null, bed: null, adopted_at: date }
  return { ...prochain, collection }
}
