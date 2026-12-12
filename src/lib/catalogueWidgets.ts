// Le catalogue des widgets (Elisa, 3 déc. : « une page dédiée aux widgets, avec des filtres par taille ») : les vrais
// widgets de l'appli iPhone (ios/App/NidooWidgets), leurs tailles, et ce qu'ils font (leur description dans iOS).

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
  { kind: 'NidooAttentions', nom: 'Attentions', court: 'La dernière attention reçue', long: 'La dernière attention reçue, et quatre gestes pour répondre.', art: 'geste-coeur', tailles: ['moyen'] },
  { kind: 'NidooBisou', nom: 'Bisou express', court: 'Un bisou d’un seul toucher', long: 'Un bisou à ton proche préféré, d’un seul toucher. Marche aussi sur l’écran verrouillé.', art: 'geste-bisou', tailles: ['petit'], verrouille: true },
  { kind: 'NidooFamille', nom: 'Ma famille', court: 'Tout le monde et son humeur', long: 'Tout le monde et son humeur du jour. Touche un proche : « je pense à toi ».', art: 'humeur-heureux', tailles: ['moyen', 'grand'] },
  { kind: 'NidooPhoto', nom: 'Notre photo', court: 'La dernière photo de la famille', long: 'La dernière photo que la famille a mise sur les widgets, depuis le défi photo ou une photo surprise.', art: 'picto-photo', tailles: ['petit', 'moyen', 'grand'] },
  { kind: 'NidooHumeur', nom: 'Mon humeur', court: 'Dis comment tu te sens', long: 'Dis à ta famille comment tu te sens, d’un toucher.', art: 'humeur-serein', tailles: ['moyen'] },
  { kind: 'NidooOuEst', nom: 'Où sont mes proches ?', court: 'Tes proches sur la carte', long: 'Tes proches sur la carte, là où chacun a choisi de partager sa position. Et « Je suis en route » d’un toucher.', art: 'picto-lieu', tailles: ['petit', 'moyen', 'grand'] },
  { kind: 'NidooUrgences', nom: 'Urgences', court: 'Appeler ou prévenir, d’un toucher', long: 'Appeler : choisis qui appeler, tes proches ou les secours. Prévenir : un message à ton contact principal, avec ta position.', art: 'picto-cloche', tailles: ['petit', 'moyen'], verrouille: true },
  { kind: 'NidooDates', nom: 'Prochaines dates', court: 'Le compte à rebours', long: 'Le compte à rebours avant l’anniversaire, le repas, les vacances…', art: 'picto-agenda', tailles: ['petit', 'moyen'], verrouille: true },
  { kind: 'NidooAFaire', nom: 'À faire', court: 'Les tâches ou les courses à cocher', long: 'Les tâches ou les courses de la maison, à cocher sans ouvrir l’appli.', art: 'picto-missions', tailles: ['moyen', 'grand'] },
  { kind: 'NidooSondage', nom: 'Sondage', court: 'Vote d’un toucher', long: 'Le sondage du moment : vote d’un toucher.', art: 'picto-bulle', tailles: ['moyen'] },
  { kind: 'NidooMur', nom: 'Le mur de la famille', court: 'Toute la maison d’un coup d’œil', long: 'Toute la maison d’un coup d’œil : les proches, la dernière attention, la prochaine date, ce qu’il reste à faire.', art: 'picto-photo', tailles: ['grand'] },
  { kind: 'NidooCompagnon', nom: 'Notre compagnon', court: 'Une friandise d’un toucher', long: 'Une friandise pour le compagnon de la famille.', art: 'pet-panda', tailles: ['petit'] },
  { kind: 'NidooMorpion', nom: 'Morpion', court: 'Une partie contre un proche', long: 'Une partie contre un proche, chacun son tour, depuis l’écran d’accueil.', art: 'jeu-morpion', tailles: ['moyen', 'grand'] },
  { kind: 'NidooPuissance4', nom: 'Puissance 4', court: 'Chacun son tour', long: 'Touche une colonne, le pion tombe. Contre un proche, chacun son tour.', art: 'jeu-puissance4', tailles: ['grand'] },
  { kind: 'NidooMemory', nom: 'Memory des animaux', court: 'Retrouve les paires', long: 'Retrouve les paires. Un petit jeu pour toi, même sans réseau.', art: 'jeu-memory', tailles: ['moyen', 'grand'] },
]

export const NOM_TAILLE: Record<Taille, string> = { petit: 'Petit', moyen: 'Moyen', grand: 'Grand' }

/** Les widgets d'une taille (« tous » : tous). */
export const widgetsDe = (filtre: Taille | 'tous') => (filtre === 'tous' ? CATALOGUE : CATALOGUE.filter((w) => w.tailles.includes(filtre)))

/** « Petit · Moyen · Grand », et l'écran verrouillé s'il y va aussi. */
export const taillesTexte = (w: WidgetNidoo) => [...w.tailles.map((t) => NOM_TAILLE[t]), ...(w.verrouille ? ['Écran verrouillé'] : [])].join(' · ')
