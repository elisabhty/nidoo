// La main qui caresse, de la couleur exacte de son personnage (Elisa, 27 déc. 2026 : « j'ai une main noire alors que je suis
// pas noire »). Il n'y avait que cinq mains en feutrine : une peau caramel recevait la brune. On part maintenant de la plus
// proche des cinq, et on la teint de la peau qu'on voit sur son visage, avec les outils des figurines (teinture.ts).
import { lookOf } from './look'
import { persoOf } from './persos'
import { skinLab } from './personnalise'
import { charger, toile } from './habille'
import { lab2rgb, nouvellePeau, rgb2lab, type Lab } from './teinture'
import { MAINS, TEINTES_MAINS } from './teintesMains'
import { VISAGES } from './visages'

/** La couleur de la peau telle qu'on la voit sur le visage de ce personnage (avec la peau qu'il s'est choisie). */
export function peauVue(avatar?: string | null): Lab {
  if (!avatar) return MAINS[1]
  const look = lookOf(avatar), p = persoOf(look)
  const vue = TEINTES_MAINS[p.id], de = VISAGES[p.id]?.sk as Lab | undefined, vers = skinLab(p, look)
  if (!vue || !de) return vers
  if (Math.abs(vers[0] - de[0]) + Math.abs(vers[1] - de[1]) + Math.abs(vers[2] - de[2]) < 0.5) return vue
  return rgb2lab(...nouvellePeau(de, vers)(...lab2rgb(...vue)))
}

/** Laquelle des cinq mains part du plus près (1 très claire … 5 foncée). */
export const mainProche = (peau: Lab) => MAINS.reduce((m, x, i) => (Math.abs(x[0] - peau[0]) < Math.abs(MAINS[m][0] - peau[0]) ? i : m), 0) + 1

/** Teindre la main (pixels RGBA) : la peau seulement, jamais la manche violette ni ses brins. */
export function teindreMain(d: Uint8ClampedArray, de: Lab, vers: Lab) {
  const peau = nouvellePeau(de, vers)
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    const [, a, b] = rgb2lab(d[i], d[i + 1], d[i + 2])
    // la manche tire vers le bleu, la peau vers le jaune : entre les deux, un mélange
    const f = Math.max(0, Math.min(1, (b + a * 0.25 + 1) / 7))
    if (!f) continue
    const q = peau(d[i], d[i + 1], d[i + 2])
    for (let k = 0; k < 3; k++) d[i + k] += (q[k] - d[i + k]) * f
  }
}

const COTE = 270
const pretes = new Map<string, string>(), enRoute = new Map<string, Promise<string>>()
const cleDe = (peau: Lab) => peau.map(Math.round).join('.')
/** L'image de sa main, si elle est déjà teinte. */
export const mainPrete = (avatar?: string | null) => pretes.get(cleDe(peauVue(avatar)))

/** L'image de sa main (une adresse à mettre dans une balise image) ; en cas de pépin, la plus proche des cinq. */
export function mainDe(avatar?: string | null): Promise<string> {
  const peau = peauVue(avatar), cle = cleDe(peau), n = mainProche(peau), src = `./art/main-${n}.webp`
  let j = enRoute.get(cle)
  if (!j) {
    j = charger(src).then((im) => {
      const w = COTE, h = Math.round((COTE * im.naturalHeight) / im.naturalWidth), { cv, ctx } = toile(w, h)
      ctx.drawImage(im, 0, 0, w, h)
      const px = ctx.getImageData(0, 0, w, h)
      teindreMain(px.data, MAINS[n - 1], peau)
      ctx.putImageData(px, 0, 0)
      return cv.toDataURL('image/png')
    }).then((u) => (pretes.set(cle, u), u), () => (enRoute.delete(cle), src))
    enRoute.set(cle, j)
  }
  return j
}
