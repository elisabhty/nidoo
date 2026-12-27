// L'arrivée, reprise là où on en était (Elisa, 22 déc.) : partir chercher son code dans un message, répondre à un appel,
// l'iPhone qui ferme l'appli… et tout était à refaire depuis le film. Les réponses restent sur l'appareil, le temps
// d'arriver, et s'effacent dès que la maison est créée ou la demande envoyée.
const CLE = 'nidoo.arrivee'
const DUREE = 5 * 86400e3

export function lireBrouillon<T extends object>(): Partial<T> | null {
  try {
    const b = JSON.parse(localStorage.getItem(CLE) ?? 'null') as { le: number; v: Partial<T> } | null
    if (!b || typeof b.le !== 'number' || Date.now() - b.le > DUREE || !b.v || typeof b.v !== 'object') {
      // trop vieux : il ne sert plus, il ne reste pas là
      effacerBrouillon()
      return null
    }
    return b.v
  } catch {
    return null
  }
}
export function garderBrouillon<T extends object>(v: T) {
  try { localStorage.setItem(CLE, JSON.stringify({ le: Date.now(), v })) } catch { /* sans gravité */ }
}
export function effacerBrouillon() {
  try { localStorage.removeItem(CLE) } catch { /* sans gravité */ }
}
