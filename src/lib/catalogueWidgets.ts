// Le catalogue des widgets (Elisa, 3 déc. : « une page dédiée aux widgets, avec des filtres par taille ») : les vrais
// widgets de l'appli iPhone (ios/App/NidooWidgets), leurs tailles, et ce qu'ils font (leur description dans iOS).
// Les trois jeux (Morpion, Puissance 4, Memory) sont partis le 17 déc., à sa demande : moins de widgets dans la galerie.

export type Taille = 'petit' | 'moyen' | 'grand'

export type WidgetNidoo = {
  kind: string
  nom: string
  /** une ligne, dans la liste */
  court: string
  /** ce que sa démonstration ne montre pas */
  long: string
  /** l'image de sa tuile (public/art) */
  art: string
  tailles: Taille[]
  /** aussi sur l'écran verrouillé */
  verrouille?: boolean
}

export const CATALOGUE: readonly WidgetNidoo[] = [
  // (Bisou express et Attentions sont partis le 20 déc., à la demande d'Elisa)
  { kind: 'NidooMaison', nom: 'Notre maison', court: 'La maison et l’humeur de chacun', long: 'Toute la famille devant la maison, avec l’humeur de chacun.', art: 'maison-maison', tailles: ['petit', 'moyen'] },
  { kind: 'NidooFamille', nom: 'Ma famille', court: 'Tout le monde et son humeur', long: 'L’humeur du jour de chacun. Sur l’écran verrouillé, les humeurs d’un coup d’œil.', art: 'humeur-heureux', tailles: ['moyen'], verrouille: true },
  // (Elisa, 25 déc. : « un widget qui retranscrit les gestes, câlin etc., pour celui qui reçoit, et la possibilité de le rendre »)
  { kind: 'NidooGestes', nom: 'Câlins et bisous', court: 'Le geste d’un proche, à lui rendre', long: 'Un câlin, un bisou, un petit mot : vos figurines le font. Rien de nouveau ? Choisis à qui en envoyer un.', art: 'geste-calin', tailles: ['petit', 'moyen'], verrouille: true },
  { kind: 'NidooPhoto', nom: 'Photos et dessins', court: 'Le défi du jour, vos photos, vos dessins', long: 'Tout au même endroit : le défi du jour, les photos du fil, et les photos et dessins qu’on t’envoie. Touche la photo pour répondre, la flèche pour voir la suivante.', art: 'picto-photo', tailles: ['petit', 'grand'] },
  { kind: 'NidooHumeur', nom: 'Mon humeur', court: 'Dis comment tu te sens', long: 'Sur l’écran verrouillé, ton humeur du jour.', art: 'humeur-serein', tailles: ['petit', 'moyen'], verrouille: true },
  // (Où sont mes proches ? est parti le 25 déc., avec la page)
  // (Elisa, 25 déc. : « un ou deux widgets, genre en petit, en moyen, et une Dynamic Island »)
  { kind: 'NidooNuits', nom: 'Nos nuits', court: 'Qui veille sur bébé, et ses réveils', long: 'Pour les parents de bébé, à deux ou seul. Quand tu veilles, le temps depuis la dernière tétée s’affiche aussi dans l’île dynamique et sur l’écran verrouillé. Quand l’autre prend le relais : « Dors bien ».', art: 'nuits-bebe', tailles: ['petit', 'moyen'], verrouille: true },
  // (Elisa, 25 déc. : « pareil, tester la garde alternée pour construire les widgets qui vont parfaitement »)
  { kind: 'NidooDeux', nom: 'Ses deux maisons', court: 'Où ton enfant dort ce soir', long: 'Pour un enfant qui vit entre deux maisons : chez qui il dort ce soir, et le jour où il change. En moyen, toute sa semaine. Le planning reste privé : personne d’autre ne le voit dans ta maison, sauf si tu le partages.', art: 'deux-maisons', tailles: ['petit', 'moyen'] },
  { kind: 'NidooUrgences', nom: 'Urgences', court: 'Appeler ou prévenir, d’un toucher', long: 'En moyen, « Prévenir » prépare un message à ton contact principal, avec ta position.', art: 'picto-cloche', tailles: ['petit', 'moyen'], verrouille: true },
  { kind: 'NidooDates', nom: 'Prochaines dates', court: 'Le compte à rebours', long: 'Avant, il compte les jours : anniversaire, repas, vacances… « Y aller » ouvre l’itinéraire.', art: 'picto-agenda', tailles: ['petit', 'moyen'], verrouille: true },
  { kind: 'NidooAFaire', nom: 'À faire', court: 'Les tâches ou les courses à cocher', long: 'Les tâches ou les courses de la maison. Quand il y en a beaucoup, les flèches tournent la page.', art: 'picto-missions', tailles: ['moyen'], verrouille: true },
  // (Elisa, 27 déc. : « les widgets les plus lisibles, plusieurs budgets, avec des flèches s'il y en a beaucoup »)
  { kind: 'NidooBudget', nom: 'Budget', court: 'Ce qu’il reste dans chaque budget', long: 'Seulement les budgets que tu vois, jamais tes dépenses « moi uniquement ». Pour n’en garder qu’un, reste appuyé sur le widget, puis « Modifier le widget ».', art: 'budget/tirelire', tailles: ['petit', 'moyen', 'grand'], verrouille: true },
  // (Elisa, 27 déc. : « Création de widget pour budget ? Propose 4 », puis « Parfait les 4 »)
  { kind: 'NidooBudgetMois', nom: 'Budget du mois', court: 'Ce qu’il reste, et où va l’argent', long: 'En petit, le niveau descend au fil du mois. En moyen, où va l’argent. Seuls ceux qui voient déjà le budget y lisent les montants. Plusieurs budgets ? Reste appuyé sur le widget, puis « Modifier le widget », pour choisir le sien.', art: 'courses/sac-courses', tailles: ['petit', 'moyen'] },
  { kind: 'NidooBudgetMochi', nom: 'Mochi et le budget', court: 'Comment va le mois, sans chiffres', long: 'Mochi te dit si tout va bien ou s’il faut y aller doucement. Aucun montant : personne ne lit rien par-dessus ton épaule. Plusieurs budgets ? Reste appuyé sur le widget, puis « Modifier le widget », pour choisir le sien.', art: 'stickers/panda-serein', tailles: ['petit'] },
  { kind: 'NidooBudgetNoter', nom: 'Noter une dépense', court: 'Un ticket, ou une habitude', long: 'Scanne un ticket, ou touche + pour noter ce que tu achètes souvent. Une dépense notée deux fois vient ici toute seule.', art: 'mochi-photo', tailles: ['moyen'] },
  // (Elisa, 20 déc. : « un widget aussi courses / semaine des menus »)
  { kind: 'NidooRepas', nom: 'Repas de la semaine', court: 'Les menus et les courses', long: 'Les menus des sept jours, et combien d’articles il reste à acheter.', art: 'picto-repas', tailles: ['petit', 'moyen'], verrouille: true },
  { kind: 'NidooSondage', nom: 'Sondage', court: 'Vote d’un toucher', long: 'Le sondage du moment. S’il y a plus de quatre choix, les flèches montrent les autres.', art: 'picto-bulle', tailles: ['moyen'] },
  { kind: 'NidooCompagnon', nom: 'Notre compagnon', court: 'Caresse-le, nourris-le, joue avec lui', long: 'Il réagit à chaque geste. En moyen, on voit aussi comment il grandit.', art: 'pet-panda', tailles: ['petit', 'moyen'], verrouille: true },
]

export const NOM_TAILLE: Record<Taille, string> = { petit: 'Petit', moyen: 'Moyen', grand: 'Grand' }

/** Où un widget se pose : une taille de l'écran d'accueil, ou l'écran verrouillé. */
export type Place = Taille | 'verrouille'
export const NOM_PLACE: Record<Place, string> = { ...NOM_TAILLE, verrouille: 'Écran verrouillé' }
export const placesDe = (w: WidgetNidoo): Place[] => [...w.tailles, ...(w.verrouille ? ['verrouille' as const] : [])]
/** Les widgets d'une taille, ou de l'écran verrouillé (« tous » : tous). */
export const widgetsDe = (filtre: Place | 'tous') => (filtre === 'tous' ? CATALOGUE : CATALOGUE.filter((w) => placesDe(w).includes(filtre)))

/** « Petit · Moyen · Grand », et l'écran verrouillé s'il y va aussi. */
export const taillesTexte = (w: WidgetNidoo) => [...w.tailles.map((t) => NOM_TAILLE[t]), ...(w.verrouille ? ['Écran verrouillé'] : [])].join(' · ')

/** Une mise à jour web peut précéder l’installation de la nouvelle extension iOS. */
const NOUVEAUX_FORMATS = new Set(['NidooAFaire', 'NidooNuits', 'NidooCompagnon', 'NidooRepas'])
export function catalogueDe(filtre: Place | 'tous', formatsRecents: boolean, repasPetit = true): WidgetNidoo[] {
  return widgetsDe(filtre)
    .map((w) => !formatsRecents && NOUVEAUX_FORMATS.has(w.kind) ? { ...w, verrouille: false } : w)
    .map((w) => !repasPetit && w.kind === 'NidooRepas' ? { ...w, tailles: w.tailles.filter(t => t !== 'petit') } : w)
    .filter((w) => filtre === 'tous' || placesDe(w).includes(filtre))
}
