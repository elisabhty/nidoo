// « Découvrir mon nid » (Elisa, 17 déc.) : le film où Panda ouvre la porte, juste avant d'entrer dans la maison. Une seule
// fois : après les questions de départ d'une maison qu'on vient de créer ou de rejoindre ; et une fois, à l'ouverture de
// l'appli, pour ceux qui étaient déjà là.
const VU = 'nidoo.nid-vu'
const cle = (fid: string) => `nidoo.nid.${fid}`

/** La maison vient d'être créée ou rejointe : Panda nous y attend. */
export function attendreAuNid(fid: string) {
  try {
    localStorage.setItem(cle(fid), 'voir')
  } catch {
    /* on entrera sans le film */
  }
}
export function nidADecouvrir(fid: string): boolean {
  try {
    return localStorage.getItem(cle(fid)) === 'voir' || !localStorage.getItem(VU)
  } catch {
    return false
  }
}
export function nidDecouvert(fid: string) {
  try {
    localStorage.removeItem(cle(fid))
    localStorage.setItem(VU, '1')
  } catch {
    /* il se remontrera, sans gravité */
  }
}
