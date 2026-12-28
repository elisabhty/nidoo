import { Component, type ReactNode } from 'react'

/** Une page qui se trompe ne laisse plus un écran blanc (Elisa, 28 déc. : « ça devient blanc ») : l'appli se redessine toute seule ; si
 *  l'erreur revient aussitôt, elle le dit et propose de reprendre. */
export class Filet extends Component<{ children: ReactNode }, { tombe: boolean; tour: number }> {
  state = { tombe: false, tour: 0 }
  private derniere = 0
  static getDerivedStateFromError() { return { tombe: true } }
  componentDidCatch(e: unknown) {
    console.error(e)
    const avant = this.derniere
    this.derniere = Date.now()
    if (this.derniere - avant > 15_000) this.reprendre()
  }
  reprendre = () => this.setState((s) => ({ tombe: false, tour: s.tour + 1 }))
  render() {
    if (!this.state.tombe) return <div key={this.state.tour} className="contents">{this.props.children}</div>
    return (
      <div className="grid h-full place-items-center bg-fond px-8 text-center">
        <div>
          <img src="./art/mochi-photo.webp" alt="" width={112} height={112} className="mx-auto" draggable={false} />
          <h1 className="mt-3 font-rond text-titre2">Un petit souci d’affichage</h1>
          <p className="mt-1.5 text-corps text-brume">Ce que tu as enregistré est bien gardé.</p>
          <button type="button" onClick={this.reprendre} className="ios-primary presse mt-5 min-h-[52px] rounded-full px-8 text-appel font-bold text-white">Réessayer</button>
        </div>
      </div>
    )
  }
}
