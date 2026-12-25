// Les couleurs du document d'un planning de garde : les mêmes dans le PDF et sur la page qui le vérifie.
// Une pastille est un contour fin sur un fond presque blanc, un peu glacé, jamais un aplat (Elisa, 25 déc. : « les pastilles
// toutes vertes, je préfère juste le tracé, juste le contour, un peu plus clair, un peu glace »).
import type { Demande } from './deuxMaisons'
import type { Cote } from './garde'

export type Teinte = { fond: string; trait: string; encre: string }
/** Une couleur par parent, la même dans tout le document et chez les deux : celui qui a créé le lien en violet, l'autre en vert. */
export const TEINTES: Record<Cote | 'enfant', Teinte & { pale: string }> = {
  a: { fond: '#F6F2FF', trait: '#B7A0EE', encre: '#4B2BB0', pale: '#FAF8FF' }, b: { fond: '#F0FAF5', trait: '#8CCBA8', encre: '#1F5E40', pale: '#F6FCF9' }, enfant: { fond: '#FFF5EE', trait: '#F1B793', encre: '#8F4218', pale: '#FFFAF6' },
}
export const STATUTS: Record<Demande['etat'], Teinte & { t: string; plusieurs: string; icone: 'coche' | 'croix' | 'retour' | 'horloge' }> = {
  oui: { t: 'Acceptée', plusieurs: 'Acceptées', fond: '#F0FAF5', trait: '#8CCBA8', encre: '#1F6B4A', icone: 'coche' }, non: { t: 'Déclinée', plusieurs: 'Déclinées', fond: '#FFF6F2', trait: '#EDB39D', encre: '#9A3412', icone: 'croix' },
  annule: { t: 'Retirée', plusieurs: 'Retirées', fond: '#F8F7FB', trait: '#C9C3D7', encre: '#5B5669', icone: 'retour' }, attend: { t: 'Sans réponse', plusieurs: 'Sans réponse', fond: '#FFFAEE', trait: '#E9C67B', encre: '#6B4A0E', icone: 'horloge' },
}
/** Le même verre à l'écran : le contour, et un reflet clair en haut. */
export const verre = ({ fond, trait, encre }: Teinte) => ({ background: `linear-gradient(#fff, ${fond})`, color: encre, boxShadow: `inset 0 0 0 1.3px ${trait}, inset 0 2.5px 1px #fff` })
