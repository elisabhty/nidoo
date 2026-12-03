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

/** Le même numéro, écrit à la française ou à l'international (« 06… », « +33 6… ») : sa forme +33, pour comparer. */
export function numeroCanonique(s: string | null | undefined): string | null {
  const t = numeroPropre(s)
  if (!t) return null
  return /^0[1-9]\d{8}$/.test(t) ? `+33${t.slice(1)}` : t
}

/** Deux numéros qui appellent la même personne (pour ne pas l'enregistrer deux fois). */
export function memeNumero(a: string | null | undefined, b: string | null | undefined): boolean {
  const x = numeroCanonique(a)
  return !!x && x === numeroCanonique(b)
}

const FRANCE = /^\+33[1-9]\d{8}$/

/** Le champ « Téléphone » avec « +33 » devant (Elisa, 3 déc.) : ce qu'on tape après l'indicatif, en numéro complet.
 *  « 6 12 34 56 78 » ou « 06 12 34 56 78 » : +33612345678 (et « +33 06… », une erreur fréquente, aussi). Un numéro
 *  qui commence par + ou 00 : tel quel, l'indicatif ne compte plus. null : rien de tapé. */
export function depuisSaisieFrance(saisie: string | null | undefined): string | null {
  const t = numeroPropre(saisie)
  if (!t) return null
  if (/^\+330[1-9]\d{8}$/.test(t)) return `+33${t.slice(4)}`
  if (t.startsWith('+')) return t
  return `+33${t.startsWith('0') ? t.slice(1) : t}`
}

/** L'inverse, pour remplir ce champ : un numéro français sans son indicatif (« 6 12 34 56 78 »), un autre entier. */
export function versSaisieFrance(s: string | null | undefined): string {
  const t = numeroCanonique(s)
  if (!t) return ''
  return FRANCE.test(t) ? `${t[3]} ${t.slice(4).match(/.{1,2}/g)!.join(' ')}` : afficherNumero(t)
}

/** Ce qu'on garde : un numéro français à la française (« 0612345678 », comme ceux de la famille), un autre tel quel. */
export function numeroAGarder(s: string | null | undefined): string {
  const t = numeroCanonique(s)
  if (!t) return ''
  return FRANCE.test(t) ? `0${t.slice(3)}` : t
}

/** Le lien qui appelle (« tel:0612345678 ») ou qui ouvre Messages (« sms:… »). */
export const lienAppel = (s: string) => `tel:${numeroPropre(s) ?? ''}`
export const lienMessage = (s: string) => `sms:${numeroPropre(s) ?? ''}`
