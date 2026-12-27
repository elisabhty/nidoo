// Ce qui est écrit sur les photos d'un diaporama TikTok (Elisa, 27 déc. : « on peut encore aller plus loin ? ») : la légende dit
// « mes endroits préférés », et les noms sont sur les images. Le téléphone les lit (lecteur.ts), ici on en fait des endroits.
// Trois façons d'écrire : une photo par endroit, une liste sous un titre, ou « nom : ce qu'on y fait ».
import './ancien'
import { endroitsDans, nomPropre, villeDans, type Endroit } from './endroits'
import { sansEmojis, sansHashtags } from './legende'
import { majuscule, plat } from './texte'

const MANGER = /\b(?:restos?|restaurants?|manger|diner|dejeuner|brunch\w*|cafes?|coffee\w*|matcha|the|boulangeries?|patisseries?|pastries|bakery|bakeries|breakfast|lunch|dinner|eat|food\w*|boire|verre|cocktails?|bars?|drinks?|martinis?|gouter|glaces?|pizzas?|burgers?|sushis?|tables?|bistrots?|brasseries?|bouillons?|trattoria)\b/
const SORTIR = /\b(?:musees?|museums?|visiter|voir|faire|sorties?|parcs?|jardins?|plages?|balades?|expos?|weekend\w*|week-end|activites?|activities|thrift\w*|thrifting|shop|shopping|friperies?|boutiques?|librairies?|villages?|chateaux?|randos?|randonnees?|spots?|endroits?|lieux|places?|adresses|hotels?|escape games?|enfants|famille|walk|see|do)\b/
/** Une photo de texte suivi (une histoire, un conseil) n'est pas une liste de noms. */
const PHRASE = /\b(?:je|j'ai|tu|il|elle|on|nous|vous|c'est|est|sont|a|ai|you|i|we|is|are|this|that|it|qui|que|avec|parce|because|parfois|toujours|jamais|always|never|with|my|mon|ma|mes)\b/
const REBUT = /^(?:tiktok|instagram|@|https?:|www\.|suite|suis|abonne|enregistre|save|follow|partie|part|swipe|link|lien|\d+[/.:]\d+|[\d\s€$.,:%-]+$)/i
const net = (l: string) => sansEmojis(sansHashtags(l)).replace(/^\W*(?:\d{1,2}\s?(?:[-–—.):/]|°)\s*|[-–—•*·>→]\s*)?/u, '').replace(/[\s.…,;:|*•·-]+$/u, '').replace(/\s+/g, ' ').trim()

/** « my favorite places in Oslo », « 5 cafés à Lisbonne » : la ville, même si l'appli ne la connaît pas. */
export function villeDites(t: string): string {
  const x = sansEmojis(sansHashtags(t))
  return villeDans(x) || villeDans(x.replace(/\p{L}+/gu, majuscule)) || (x.match(/(?:^|\s)(?:à|in|en|dans|around|vers)\s(\p{Lu}[\p{L}'-]{2,}(?:[\s-]\p{Lu}[\p{L}'-]+)?)(?=\s|$|[.,!?)])/u)?.[1] ?? '')
}

export type EndroitPhoto = Endroit & { genre: 'resto' | 'lieu' }
/** Les endroits écrits sur les photos, dans l'ordre. `dit` : le titre et la légende, qui disent de quoi il s'agit. */
export function endroitsDesPhotos(photos: readonly string[], dit: string): EndroitPhoto[] {
  const p0 = plat(`${dit} ${photos[0] ?? ''}`), sujet: 'resto' | 'lieu' | null = MANGER.test(p0) ? 'resto' : SORTIR.test(p0) ? 'lieu' : null
  const ville = villeDites(dit) || villeDites((photos[0] ?? '').replace(/\n/g, ' ')), r: EndroitPhoto[] = []
  const mettre = (nom: string, adresse: string, genre: 'resto' | 'lieu') => {
    const n = net(nom)
    if (!nomPropre(n) || REBUT.test(n) || r.some((x) => plat(x.titre).replace(/\s/g, '') === plat(n).replace(/\s/g, ''))) return
    r.push({ titre: majuscule(n), adresse: adresse || ville, ou: r.length, genre })
  }
  // une adresse complète sur la photo : la même lecture que pour une légende
  const parPhoto = photos.map((x) => x.split('\n').map((l) => l.trim()).filter((l) => /[\p{L}]{2}/u.test(l) || /\d/.test(l)))
  for (const [k, lignes] of parPhoto.entries()) {
    if (!lignes.length) continue
    const texte = lignes.join('\n'), ici = endroitsDans(texte).filter((e) => /\d/.test(e.adresse))
    if (ici.length) { for (const e of ici) mettre(e.titre || net(lignes.find((l) => nomPropre(net(l)) && !e.adresse.startsWith(net(l))) ?? ''), e.adresse, sujet ?? 'resto'); continue }
    const titre = plat(net(lignes[0])), genre = MANGER.test(titre) ? 'resto' as const : SORTIR.test(titre) ? 'lieu' as const : null
    // « lera: for matcha and coffee » : le nom est devant les deux-points
    const deux = lignes.map((l) => l.match(/^([^:]{2,32}):\s*\S/)?.[1]).filter((x): x is string => !!x && !PHRASE.test(plat(x)))
    if (deux.length > 1 && (genre ?? sujet)) { for (const x of deux) mettre(x, '', genre ?? sujet!); continue }
    // un titre (« go for coffee »), puis des noms, un par ligne
    const suite = lignes.slice(1).map(net).filter((l) => l && !REBUT.test(l)), noms = suite.filter((l) => l.length < 34 && l.split(' ').length < 6 && !PHRASE.test(plat(l)) && /^[\p{Lu}\d]/u.test(l))
    if (genre && suite.length > 1 && noms.length >= suite.length * 0.7) { for (const x of noms) mettre(x, '', genre); continue }
    // une photo par endroit : son nom, parfois son quartier ou son prix en dessous
    if (!k || !sujet || photos.length < 3 || lignes.length > 7) continue
    const n = net(lignes[0]), autres = lignes.slice(1).join(' ')
    if (n.length < 34 && n.split(' ').length < 6 && !PHRASE.test(plat(n)) && /^[\p{Lu}\d]/u.test(n) && !(genre && !/\p{Lu}/u.test(n.slice(1)))) mettre(n, villeDans(autres) || '', sujet)
  }
  // un seul nom au milieu d'une histoire ne fait pas une liste
  return r.length > 1 || (r.length === 1 && /\d/.test(r[0].adresse)) ? r.slice(0, 20) : []
}
