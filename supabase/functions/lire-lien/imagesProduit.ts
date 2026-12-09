// Ne retenir que des images provenant réellement de la page, et préférer le coloris demandé.
type Objet = Record<string, unknown>
export type IndiceVariante = { valeur: string; poids: number }
export type ImageCandidate = { url: string; score: number; correspond: boolean }

export function indicesVariante(...urls: URL[]): IndiceVariante[] {
  const indices = new Map<string, IndiceVariante>()
  for (const url of urls) for (const [cle, valeur] of url.searchParams) {
    const v = valeur.trim()
    if (!v || v.length > 100) continue
    const style = /(?:^|_)(?:style|sku|variant|variantid|variation|mpn)$/i.test(cle)
    const couleur = /(?:^|_)(?:color|colour|colorway|colourway|coloris)$/i.test(cle)
    if (!style && !couleur) continue
    const poids = style ? 100 : 75
    const k = v.toLowerCase()
    if (!indices.has(k) || indices.get(k)!.poids < poids) indices.set(k, { valeur: v, poids })
  }
  return [...indices.values()].sort((a, b) => b.poids - a.poids).slice(0, 5)
}

const sansAccent = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const mots = (s: string) => sansAccent(s).replace(/[^a-z0-9]+/g, ' ').trim()
function correspondance(s: string, indices: IndiceVariante[]): number {
  let total = 0
  const t = mots(s)
  for (const i of indices) {
    const v = mots(i.valeur)
    if (v && (' ' + t + ' ').includes(' ' + v + ' ')) total += i.poids
    // Codes alphanumériques (MR530ASM) parfois joints au nom du fichier.
    else if (/^(?=.*[a-z])(?=.*\d)[a-z0-9]{5,}$/.test(v) && t.replace(/ /g, '').includes(v)) total += i.poids
  }
  return total
}

function texteVariante(o: Objet): string {
  return ['sku','mpn','productID','color','colour','name','model','identifier'].map(k => typeof o[k] === 'string' ? o[k] : '').join(' ')
}
export function preuveProduit(produit: Objet, indices: IndiceVariante[]): number {
  const contexte = texteVariante(produit)
  const styles = indices.filter(i => i.poids === 100)
  if (styles.length && !correspondance(contexte, styles)) return 0
  return correspondance(contexte, indices)
}
export function choisirProduit(produits: Objet[], indices: IndiceVariante[]): Objet | undefined {
  return [...produits].sort((a, b) => preuveProduit(b, indices) - preuveProduit(a, indices))[0]
}

// Mot entier : « navy », « iconic » ou un nom de marque ne sont pas un logo.
export function imageParasite(url: URL): boolean {
  let chemin = url.pathname + '?' + url.searchParams.toString()
  try { chemin = decodeURIComponent(chemin) } catch { /* URL déjà valide */ }
  return /(?:^|[^a-z0-9])(?:logos?|brand[-_]?mark|sprites?|favicon|icons?|avatars?|placeholder|spacer|pixel|badges?|banners?|headers?|footers?|nav|navigation|toolbar|menu|payment|klarna|paypal|apple[-_]?pay|google[-_]?pay|social)(?:[^a-z0-9]|$)/i.test(chemin)
    || /(?:^|[^0-9])(?:1x1|[1-9]\d?x[1-9]\d?)(?:[^0-9]|$)/i.test(chemin)
    || /(?:^|[?&])(?:w|h|width|height)=(?:[1-9]\d?)(?:&|$)/i.test(url.search)
    || /\.(?:svg|ico)(?:$|[?#])/i.test(url.href)
}

function imagesDe(x: unknown): string[] {
  if (typeof x === 'string') return [x]
  if (Array.isArray(x)) return x.flatMap(imagesDe)
  if (x && typeof x === 'object') {
    const o = x as Objet
    return imagesDe(o.contentUrl ?? o.url ?? o['@id'])
  }
  return []
}

function decoder(s: string): string {
  return s.replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#(?:39|x27);/gi,"'").replace(/\\\//g,'/').replace(/\\u0026/gi,'&').trim()
}

export function imagesProduit(html: string, base: URL, produits: Objet[], ogImages: string[], indices: IndiceVariante[]): ImageCandidate[] {
  const candidates = new Map<string, ImageCandidate>()
  const styles = indices.filter(i => i.poids === 100)
  const ajouter = (brut: string, provenance: number, preuve = 0, contexte = '', preuveStyle = 0) => {
    if (!brut || brut.length > 3000) return
    let u: URL
    try { u = new URL(decoder(brut), base) } catch { return }
    if (!['http:','https:'].includes(u.protocol) || u.username || u.password || imageParasite(u)) return
    // Un indice donné par le produit structuré ou par le nom de fichier est plus fiable qu'une image générique.
    const variante = Math.max(preuve, correspondance(u.pathname + u.search, indices))
    if (indices.length && !variante) return
    if (styles.length && !preuveStyle && !correspondance(u.pathname + u.search, styles)) return
    if (!indices.length && provenance <= 20 && !/(?:product|pdp|zoom|large|hero|main|gallery|produit)/i.test(u.pathname + ' ' + contexte)) return
    let score = provenance + variante * 3
    if (/(?:product|pdp|zoom|large|hero|main|1200|1000|800|750|600|500)/i.test(u.pathname + u.search)) score += 12
    if (/(?:^|[^a-z0-9])(?:thumb(?:nail)?|small|tiny|xs)(?:[^a-z0-9]|$)/i.test(u.pathname + u.search)) score -= 35
    if (contexte && /(?:logo|sprite|favicon|placeholder|avatar|icon)(?:\b|[-_])/i.test(contexte)) return
    const item = { url: u.href, score, correspond: variante > 0 }
    const avant = candidates.get(u.href)
    if (!avant || avant.score < score) candidates.set(u.href,item)
  }
  for (const p of produits) {
    const preuve = correspondance(texteVariante(p), indices)
    for (const image of imagesDe(p.image)) ajouter(image, 75, preuve, '', correspondance(texteVariante(p), styles))
  }
  for (const image of ogImages) ajouter(image, 45)
  // Les balises d'image : src, lazy loading, srcset et zoom. Ne pas prendre les scripts src.
  for (const balise of html.matchAll(/<(?:img|source)\b[^>]*>/gi)) {
    const tag = balise[0]
    const contexte = [...tag.matchAll(/\b(?:alt|class|id)\s*=\s*["']([^"']*)["']/gi)].map(m=>m[1]).join(' ')
    const w = Number(tag.match(/\bwidth\s*=\s*["']?(\d+)/i)?.[1] ?? 0)
    const h = Number(tag.match(/\bheight\s*=\s*["']?(\d+)/i)?.[1] ?? 0)
    if ((w && w < 100) || (h && h < 100)) continue
    for (const a of tag.matchAll(/\b(?:src|data-src|data-zoom-image|data-large-src|srcset|data-srcset)\s*=\s*["']([^"']+)["']/gi)) {
      const valeurs = /srcset/i.test(a[0].split('=')[0]) ? a[1].split(/,\s*/).map(s=>s.trim().split(/\s+/)[0]) : [a[1]]
      for (const v of valeurs) ajouter(v, 20, 0, contexte)
    }
  }
  // URLs d'images dans le JSON embarqué, y compris les slashs échappés.
  for (const m of html.matchAll(/["']((?:https?:)?(?:\\?\/){2}[^"'\s<>]+?\.(?:jpe?g|png|webp|avif)(?:\?[^"'\s<>]*)?)["']/gi)) ajouter(m[1], 12)
  return [...candidates.values()].sort((a,b)=>b.score-a.score).slice(0,12)
}

/** Dimensions réelles des formats usuels, sans décoder une image potentiellement volumineuse. */
export function dimensionsImage(b: Uint8Array): { largeur: number; hauteur: number } | null {
  if (b.length < 24) return null
  const v = new DataView(b.buffer,b.byteOffset,b.byteLength)
  const ascii = (i: number, n: number) => String.fromCharCode(...b.subarray(i,i+n))
  if (b[0]===137 && ascii(1,3)==='PNG') return {largeur:v.getUint32(16),hauteur:v.getUint32(20)}
  if (ascii(0,3)==='GIF') return {largeur:v.getUint16(6,true),hauteur:v.getUint16(8,true)}
  if (ascii(0,4)==='RIFF' && ascii(8,4)==='WEBP') {
    if (ascii(12,4)==='VP8X' && b.length>=30) return {largeur:1+b[24]+(b[25]<<8)+(b[26]<<16),hauteur:1+b[27]+(b[28]<<8)+(b[29]<<16)}
    if (ascii(12,4)==='VP8L' && b.length>=25 && b[20]===0x2f) return {largeur:1+(b[21]|((b[22]&63)<<8)),hauteur:1+((b[22]>>6)|(b[23]<<2)|((b[24]&15)<<10))}
    if (ascii(12,4)==='VP8 ' && b.length>=30 && b[23]===0x9d && b[24]===1 && b[25]===0x2a) return {largeur:v.getUint16(26,true)&0x3fff,hauteur:v.getUint16(28,true)&0x3fff}
  }
  if (b[0]===255 && b[1]===216) {
    for(let i=2;i+8<b.length;) {
      if(b[i++]!==255) break
      while(b[i]===255) i++
      const marque=b[i++]
      if(marque===0xd9 || marque===0xda || i+2>b.length) break
      if(marque===0x01 || (marque>=0xd0 && marque<=0xd7)) continue
      const len=v.getUint16(i)
      if(len<2 || i+len>b.length) break
      if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marque) && len>=7) return {largeur:v.getUint16(i+5),hauteur:v.getUint16(i+3)}
      i+=len
    }
  }
  return null
}

export function photoProduitValide(b: Uint8Array): boolean {
  const d=dimensionsImage(b)
  return !!d && d.largeur>=140 && d.hauteur>=140 && d.largeur/d.hauteur<=5 && d.hauteur/d.largeur<=5
}

export function titreProduit(titre: string): string {
  return titre.replace(/\s*[-–—|:]\s*(?:chaussures?\s+unisexe|sneakers?\s+unisexe|unisex\s+shoes)(?=\s*(?:[-–—|]|$))/gi,'').replace(/\s*\|\s*[^|]+$/,'').replace(/\s+/g,' ').trim()
}
