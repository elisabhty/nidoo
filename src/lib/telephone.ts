// Les numéros de téléphone (Elisa, 1ᵉʳ déc. : « mettre le numéro là où il y aurait besoin ») : celui de chaque proche
// (il le donne lui-même, dans Famille › Réglages) et ceux de nos lieux (la crèche, l'école, la nounou). On les garde
// tels qu'on les compose (des chiffres, un + au début), on les montre groupés deux par deux, à la française, et on
// appelle ou on écrit d'un toucher (tel: et sms:, que l'iPhone ouvre dans Téléphone et Messages).

/** Ce qu'on garde : des chiffres, avec un + au début s'il y en a un (« 00 » devient « + »). null : vide. */
export function numeroPropre(s: string | null | undefined): string | null {
  if (!s) return null
  let t = s.trim().replace(/[\s.\-()/ ]/g, '')
  if (!t) return null
  if (t.startsWith('00')) t = `+${t.slice(2)}`
  return t
}

/** Un numéro qu'on peut composer : 10 chiffres en France (06…, 01…), +33 et 9 chiffres, un numéro étranger
 *  (+ et 8 à 15 chiffres), ou un numéro court (15, 112, 3624). */
export function numeroValable(s: string | null | undefined): boolean {
  const t = numeroPropre(s)
  if (!t || !/^\+?\d+$/.test(t)) return false
  if (t.startsWith('+33')) return /^\+33[1-9]\d{8}$/.test(t)
  if (t.startsWith('+')) return t.length >= 9 && t.length <= 16
  if (t.startsWith('0')) return /^0[1-9]\d{8}$/.test(t)
  return t.length >= 2 && t.length <= 6
}

/** Pour le lire : « 06 12 34 56 78 », « +33 6 12 34 56 78 » ; un numéro étranger ou court tel quel. */
export function afficherNumero(s: string | null | undefined): string {
  const t = numeroPropre(s)
  if (!t) return ''
  const paires = (x: string) => x.match(/.{1,2}/g)!.join(' ')
  if (/^0[1-9]\d{8}$/.test(t)) return paires(t)
  if (/^\+33[1-9]\d{8}$/.test(t)) return `+33 ${t[3]} ${paires(t.slice(4))}`
  return t
}

/** Le lien qui appelle (« tel:0612345678 ») ou qui ouvre Messages (« sms:… »). */
export const lienAppel = (s: string) => `tel:${numeroPropre(s) ?? ''}`
export const lienMessage = (s: string) => `sms:${numeroPropre(s) ?? ''}`
