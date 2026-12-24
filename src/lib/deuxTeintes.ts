// Les couleurs du document d'un planning de garde : les mêmes dans le PDF et sur la page qui le vérifie.
import type { Demande } from './deuxMaisons'
import type { Cote } from './garde'

/** Une couleur par parent, la même dans tout le document et chez les deux : celui qui a créé le lien en violet, l'autre en vert. */
export const TEINTES: Record<Cote | 'enfant', { fond: string; encre: string; pale: string }> = { a: { fond: '#E4DAFB', encre: '#4B2BB0', pale: '#F5F1FE' }, b: { fond: '#CFE9DA', encre: '#1F5E40', pale: '#EFF8F3' }, enfant: { fond: '#FFE3D2', encre: '#8F4218', pale: '#FFF6F0' } }
export const STATUTS: Record<Demande['etat'], { t: string; plusieurs: string; fond: string; encre: string; icone: 'coche' | 'croix' | 'retour' | 'horloge' }> = {
  oui: { t: 'Acceptée', plusieurs: 'Acceptées', fond: '#DCF0E4', encre: '#1F6B4A', icone: 'coche' }, non: { t: 'Déclinée', plusieurs: 'Déclinées', fond: '#FBE7DF', encre: '#9A3412', icone: 'croix' },
  annule: { t: 'Retirée', plusieurs: 'Retirées', fond: '#EDEAF2', encre: '#5B5669', icone: 'retour' }, attend: { t: 'Sans réponse', plusieurs: 'Sans réponse', fond: '#FFF0D2', encre: '#6B4A0E', icone: 'horloge' },
}
