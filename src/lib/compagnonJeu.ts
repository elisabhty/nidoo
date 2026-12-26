// Le partenaire des jeux quand on joue seul (Elisa, 21 déc. : « c'est pas Mochi mais l'animal de compagnie choisi, avec
// sa tête ») : le compagnon que la famille a adopté, avec son prénom et son espèce. Sans compagnon adopté, le panda
// noir et blanc, Bambou, le remplace (Mochi, lui, est le panda roux de Nidoo). Le store le retient à chaque changement de l'état (store.tsx) : les petits textes des jeux
// (« Au tour de Biscuit », « Biscuit réfléchit… ») le lisent sans qu'on doive le passer partout.
import { SPECIES } from './data'
import type { Pet } from './types'

export type CompagnonJeu = { nom: string; species: string; outfit: string | null }

const PAR_DEFAUT: CompagnonJeu = { nom: 'Bambou', species: 'panda', outfit: null }
let actuel: CompagnonJeu = PAR_DEFAUT

export function retenirCompagnon(pet: Pick<Pet, 'name' | 'species' | 'outfit'> | null | undefined) {
  if (!pet) {
    actuel = PAR_DEFAUT
    return
  }
  const prenom = pet.name?.trim() || SPECIES.find((s) => s.key === pet.species)?.prenom || PAR_DEFAUT.nom
  actuel = { nom: prenom, species: pet.species || PAR_DEFAUT.species, outfit: pet.outfit ?? null }
}

/** le compagnon qui joue avec moi */
export const compagnonJeu = (): CompagnonJeu => actuel
