// Une puce à choisir dans une fiche. La règle d'Elisa (1ᵉʳ puis 22 déc. : « ça fait trop violet ici ») : choisie, elle est
// lilas pâle, cerclée de violet ; le violet plein reste au seul bouton qui valide. (Un onglet, un filtre au-dessus d'une
// liste ou le jour d'un calendrier peuvent rester pleins : il n'y en a qu'un à l'écran, et pas de bouton à côté.)
export const PUCE_CHOISIE = 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_1.5px_var(--color-teinte)]'

/** `surFond` : posée sur le fond de la feuille (blanche, à peine cerclée), et non dans une carte blanche. */
export const couleurPuce = (on: boolean, surFond = false): string =>
  on ? PUCE_CHOISIE : surFond ? 'bg-carte text-encre shadow-[inset_0_0_0_1px_var(--color-trait)]' : 'bg-doux text-encre'
