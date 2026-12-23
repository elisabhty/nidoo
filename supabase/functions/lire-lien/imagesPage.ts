// NIDOO — l'image d'une page partagée dans le Fil (Elisa, 23 déc. : « il récupère pas une image du site ? »). D'abord ce
// que la page donne à montrer (og:image, twitter:image, image_src, ses données « Article » ou « Product »), puis sa
// première grande photo, enfin le logo du site : une page qui existe a presque toujours une image.
// Rien de réseau ici : des adresses, dans l'ordre où les essayer (tests/imagesPage.test.mjs).
import { decoder } from './pageRecette.ts'

const attribut = (balise: string, nom: string) => {
  const m = balise.match(new RegExp(`\\s${nom}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i'))
  return decoder(m?.[1] ?? m?.[2] ?? m?.[3] ?? '').trim()
}
const uniques = (l: string[]) => [...new Set(l.filter((s) => s && !/^data:/i.test(s)))]
const lisible = (src: string) => !/\.(svg|ico|avif)(\?|$)/i.test(src)

/** Les images que la page met en avant. `metas` : ses balises meta ; `deDonnees` : les images de ses données (JSON-LD). */
export function imagesDeLaPage(html: string, metas: Map<string, string>, deDonnees: string[] = []): string[] {
  const enAvant = ['og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image', 'twitter:image:src'].map((k) => metas.get(k) ?? '')
  const liens = (html.match(/<link\s[^>]*>/gi) ?? []).filter((b) => /^image_src$/i.test(attribut(b, 'rel'))).map((b) => attribut(b, 'href'))
  // la première photo qui se dit assez grande ; jamais un logo, un pixel de suivi ou un petit picto
  const photo = (html.match(/<img\s[^>]*>/gi) ?? []).find((b) =>
    parseInt(attribut(b, 'width')) >= 240 && parseInt(attribut(b, 'height')) >= 130 && !/logo|sprite|pixel|icon|avatar|badge|placeholder/i.test(b))
  return uniques([...enAvant, ...liens, ...deDonnees, photo ? attribut(photo, 'src') || attribut(photo, 'data-src') : '']).filter(lisible)
}

/** Le logo du site : l'icône faite pour l'écran d'accueil d'un iPhone (180 px), la plus grande d'abord ; une petite favicon
 *  de 16 ou 32 px serait floue, on s'en passe. */
export function logosDuSite(html: string): string[] {
  const icones = (html.match(/<link\s[^>]*>/gi) ?? []).flatMap((b) => {
    const rel = attribut(b, 'rel').toLowerCase()
    const apple = /apple-touch-icon/.test(rel)
    if (!apple && !/(^|\s)icon(\s|$)/.test(rel)) return []
    const taille = parseInt(attribut(b, 'sizes')) || (apple ? 180 : 0)
    return taille >= 96 ? [{ href: attribut(b, 'href'), taille: taille + (apple ? 1000 : 0) }] : []
  })
  return uniques([...icones.sort((a, b) => b.taille - a.taille).map((i) => i.href), '/apple-touch-icon.png']).filter(lisible)
}

/** L'adresse n'existe pas (aucun site à ce nom), d'après l'erreur du réseau : à distinguer d'un site qui refuse. */
export const siteInconnu = (erreur: string) => /dns error|failed to lookup|name or service not known|no such host|enotfound/i.test(erreur)
