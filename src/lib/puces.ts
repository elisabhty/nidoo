// Les couleurs d'une puce à choisir. `doux` (Elisa, 22 déc. : « ça fait trop violet ici ») : dans les fiches qui
// alignent plusieurs questions, la puce choisie est lilas pâle, cerclée de violet, et le violet plein reste au bouton qui
// enregistre. Sans `doux` : pleine, comme ailleurs.
export const PUCE_DOUCE = 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_1.5px_var(--color-teinte)]'

export function couleurPuce(on: boolean, { grand = false, doux = false }: { grand?: boolean; doux?: boolean } = {}): string {
  if (doux) return on ? PUCE_DOUCE : 'bg-doux text-encre'
  return on ? 'bg-teinte text-white' : grand ? 'bg-carte text-encre' : 'bg-fond text-encre'
}
