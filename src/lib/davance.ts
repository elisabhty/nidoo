// Ce qu'on montre tout de suite, avant que le serveur réponde, et comment on revient en arrière (l'essai des conflits du 1er janv.).
//
// Avant, une action ratée remettait l'écran tel qu'il était à son départ. Sans réseau, deux tâches cochées coup sur coup : la première
// ratait, la seconde remettait l'écran où la première était cochée, et elle avait l'air faite. Ici, on garde ce que le serveur a dit en
// dernier, et les changements montrés d'avance un par un : en retirer un ne touche pas aux autres, et ce qui a bougé entre-temps reste.

export type Changement<S> = (s: S) => S

export class Davance<S> {
  private base: S | null = null
  private cle: string | null = null
  private liste: { f: Changement<S>; ecrit: boolean }[] = []

  /** Ce que dit le serveur (ou la copie du téléphone) : tout ce qui était écrit y est. Ce qui attend encore sa réponse se remet dessus.
   *  `cle` : la maison ; dans une autre, rien de ce qu'on faisait dans celle d'avant ne compte. */
  relu(s: S | null, cle: string | null = null): S | null {
    this.liste = s === null || cle !== this.cle ? [] : this.liste.filter((x) => !x.ecrit)
    this.base = s
    this.cle = cle
    return this.vu()
  }
  /** Montré d'avance. Rend de quoi dire la suite : `ecrit`, le serveur l'a pris ; `retirer`, il l'a refusé (ou pas de réseau). */
  montrer(f: Changement<S>): { ecrit(): void; retirer(): S | null } {
    const x = { f, ecrit: false }
    this.liste.push(x)
    return {
      ecrit: () => { x.ecrit = true },
      retirer: () => { this.liste = this.liste.filter((y) => y !== x); return this.vu() },
    }
  }
  /** Ce qu'on doit voir : ce que dit le serveur, et ce qu'on vient de faire par-dessus. */
  vu(): S | null {
    return this.base === null ? null : this.liste.reduce<S>((s, x) => x.f(s), this.base)
  }
}
