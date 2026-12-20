// Le catalogue des widgets (Elisa, 3 déc. : « une page dédiée aux widgets, avec des filtres par taille ») : les vrais
// widgets de l'appli iPhone (ios/App/NidooWidgets), leurs tailles, et ce qu'ils font (leur description dans iOS).
// Les trois jeux (Morpion, Puissance 4, Memory) sont partis le 17 déc., à sa demande : moins de widgets dans la galerie.

export type Taille = 'petit' | 'moyen' | 'grand'

export type WidgetNidoo = {
  kind: string
  nom: string
  /** une ligne, dans la liste */
  court: string
  /** ce qu'iOS en dit, quand on le choisit */
  long: string
  /** l'image de sa tuile (public/art) */
  art: string
  tailles: Taille[]
  /** aussi sur l'écran verrouillé */
  verrouille?: boolean
}

export const CATALOGUE: readonly WidgetNidoo[] = [
  { kind: 'NidooMaison', nom: 'Notre maison', court: 'La maison et l’humeur de chacun', long: 'La maison de la famille et tout le monde devant, avec son humeur. Touche un proche : « je pense à toi ».', art: 'maison-maison', tailles: ['petit', 'moyen', 'grand'] },
  { kind: 'NidooAttentions', nom: 'Attentions', court: 'La dernière attention reçue', long: 'La dernière attention reçue, et quatre gestes pour répondre. En petit, « Moi aussi » d’un toucher ; sur l’écran verrouillé, qui a pensé à toi.', art: 'geste-coeur', tailles: ['petit', 'moyen'], verrouille: true },
  { kind: 'NidooBisou', nom: 'Bisou express', court: 'Un bisou d’un seul toucher', long: 'Un bisou à ton proche préféré, d’un seul toucher. Marche aussi sur l’écran verrouillé, en rond ou en rectangle.', art: 'geste-bisou', tailles: ['petit'], verrouille: true },
  { kind: 'NidooFamille', nom: 'Ma famille', court: 'Tout le monde et son humeur', long: 'Tout le monde et son humeur du jour. Touche un proche : « je pense à toi ». Sur l’écran verrouillé, les humeurs de la famille d’un coup d’œil.', art: 'humeur-heureux', tailles: ['moyen', 'grand'], verrouille: true },
  { kind: 'NidooPhoto', nom: 'Notre photo', court: 'La dernière photo de la famille', long: 'La dernière photo que la famille a mise sur les widgets, depuis le défi photo ou une photo surprise.', art: 'picto-photo', tailles: ['petit', 'moyen', 'grand'] },
  { kind: 'NidooHumeur', nom: 'Mon humeur', court: 'Dis comment tu te sens', long: 'Dis à ta famille comment tu te sens, d’un toucher. Sur l’écran verrouillé, ton humeur du jour.', art: 'humeur-serein', tailles: ['petit', 'moyen'], verrouille: true },
  { kind: 'NidooOuEst', nom: 'Où sont mes proches ?', court: 'Tes proches sur la carte', long: 'Tes proches sur la carte, là où chacun a choisi de partager sa position. Et « Je suis en route » d’un toucher.', art: 'picto-lieu', tailles: ['petit', 'moyen', 'grand'] },
  { kind: 'NidooUrgences', nom: 'Urgences', court: 'Appeler ou prévenir, d’un toucher', long: 'Appeler : choisis qui appeler, tes proches ou les secours. Prévenir : un message à ton contact principal, avec ta position.', art: 'picto-cloche', tailles: ['petit', 'moyen'], verrouille: true },
  { kind: 'NidooDates', nom: 'Prochaines dates', court: 'Le compte à rebours', long: 'Le compte à rebours avant l’anniversaire, le repas, les vacances… Le jour venu, « Rejoindre » ouvre la visio et « Y aller », l’itinéraire.', art: 'picto-agenda', tailles: ['petit', 'moyen'], verrouille: true },
  { kind: 'NidooAFaire', nom: 'À faire', court: 'Les tâches ou les courses à cocher', long: 'Les tâches ou les courses de la maison, à cocher sans ouvrir l’appli.', art: 'picto-missions', tailles: ['petit', 'moyen', 'grand'] },
  { kind: 'NidooSondage', nom: 'Sondage', court: 'Vote d’un toucher', long: 'Le sondage du moment : vote d’un toucher. En grand, jusqu’à six choix.', art: 'picto-bulle', tailles: ['moyen', 'grand'] },
  { kind: 'NidooMur', nom: 'Le mur de la famille', court: 'Toute la maison d’un coup d’œil', long: 'Toute la maison d’un coup d’œil : les proches, la dernière attention, la prochaine date, ce qu’il reste à faire.', art: 'picto-photo', tailles: ['grand'] },
  { kind: 'NidooCompagnon', nom: 'Notre compagnon', court: 'Une friandise d’un toucher', long: 'Une friandise pour le compagnon de la famille. En moyen, il prend toute la place.', art: 'pet-panda', tailles: ['petit', 'moyen'] },
  // (Elisa, 18 déc. : « un widget plante pour cet écran, comme celui du chien »)
  { kind: 'NidooPotager', nom: 'Notre potager', court: 'Arroser et récolter d’un toucher', long: 'Les trois carrés de la famille. Arrose d’un toucher, et récolte quand c’est mûr, même depuis l’écran verrouillé.', art: 'plant-pousse', tailles: ['petit', 'moyen'], verrouille: true },
  // (Elisa, 20 déc. : des petits widgets pour l'écran verrouillé) : rien que là
  { kind: 'NidooSerie', nom: 'Notre série', court: 'Tes jours de suite, sur l’écran verrouillé', long: 'Tes jours de suite et les étoiles de la maison, sur l’écran verrouillé : en rond, en rectangle, ou sur la ligne au-dessus de l’heure.', art: 'picto-etoile', tailles: [], verrouille: true },
]

export const NOM_TAILLE: Record<Taille, string> = { petit: 'Petit', moyen: 'Moyen', grand: 'Grand' }

/** Les widgets d'une taille (« tous » : tous). */
export const widgetsDe = (filtre: Taille | 'tous') => (filtre === 'tous' ? CATALOGUE : CATALOGUE.filter((w) => w.tailles.includes(filtre)))

/** « Petit · Moyen · Grand », et l'écran verrouillé s'il y va aussi. */
export const taillesTexte = (w: WidgetNidoo) => [...w.tailles.map((t) => NOM_TAILLE[t]), ...(w.verrouille ? ['Écran verrouillé'] : [])].join(' · ')
