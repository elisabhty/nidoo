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

const paires = (x: string) => x.match(/.{1,2}/g)!.join(' ')
const FR_COMPLET = /^\+33[1-9]\d{8}$/

/** Le même numéro, écrit à la française ou à l'international (« 06… », « +33 6… ») : sa forme +33, pour comparer. */
export function numeroCanonique(s: string | null | undefined): string | null {
  const t = numeroPropre(s)
  if (!t) return null
  if (/^\+330[1-9]\d{8}$/.test(t)) return `+33${t.slice(4)}` // « +33 06… », une erreur fréquente
  return /^0[1-9]\d{8}$/.test(t) ? `+33${t.slice(1)}` : t
}

/** Deux numéros qui appellent la même personne (pour ne pas l'enregistrer deux fois). */
export function memeNumero(a: string | null | undefined, b: string | null | undefined): boolean {
  const x = numeroCanonique(a)
  return !!x && x === numeroCanonique(b)
}

// ───────── Les numéros en +, avec leur drapeau (Elisa, 3 déc.) ─────────
// Un numéro se tape après le drapeau et l'indicatif de son pays (la France d'office), et se garde en entier
// (« +33612345678 »). On le lit de même : « 🇫🇷 +33 6 12 34 56 78 ». Les numéros gardés à la française
// (« 0612345678 », d'avant) sont des numéros français : ils s'affichent pareil.

export type Pays = { code: string; nom: string; indicatif: string; drapeau: string }

/** La France d'abord, puis l'outre-mer, puis les autres pays, par ordre alphabétique. */
export const PAYS: readonly Pays[] = [
  { code: 'FR', nom: 'France', indicatif: '33', drapeau: '🇫🇷' },
  { code: 'GP', nom: 'Guadeloupe', indicatif: '590', drapeau: '🇬🇵' },
  { code: 'GF', nom: 'Guyane', indicatif: '594', drapeau: '🇬🇫' },
  { code: 'MQ', nom: 'Martinique', indicatif: '596', drapeau: '🇲🇶' },
  { code: 'NC', nom: 'Nouvelle-Calédonie', indicatif: '687', drapeau: '🇳🇨' },
  { code: 'PF', nom: 'Polynésie française', indicatif: '689', drapeau: '🇵🇫' },
  { code: 'RE', nom: 'La Réunion, Mayotte', indicatif: '262', drapeau: '🇷🇪' },
  { code: 'DE', nom: 'Allemagne', indicatif: '49', drapeau: '🇩🇪' },
  { code: 'DZ', nom: 'Algérie', indicatif: '213', drapeau: '🇩🇿' },
  { code: 'AT', nom: 'Autriche', indicatif: '43', drapeau: '🇦🇹' },
  { code: 'BE', nom: 'Belgique', indicatif: '32', drapeau: '🇧🇪' },
  { code: 'BR', nom: 'Brésil', indicatif: '55', drapeau: '🇧🇷' },
  { code: 'CM', nom: 'Cameroun', indicatif: '237', drapeau: '🇨🇲' },
  { code: 'CN', nom: 'Chine', indicatif: '86', drapeau: '🇨🇳' },
  { code: 'KM', nom: 'Comores', indicatif: '269', drapeau: '🇰🇲' },
  { code: 'CI', nom: 'Côte d’Ivoire', indicatif: '225', drapeau: '🇨🇮' },
  { code: 'DK', nom: 'Danemark', indicatif: '45', drapeau: '🇩🇰' },
  { code: 'EG', nom: 'Égypte', indicatif: '20', drapeau: '🇪🇬' },
  { code: 'ES', nom: 'Espagne', indicatif: '34', drapeau: '🇪🇸' },
  { code: 'US', nom: 'États-Unis, Canada', indicatif: '1', drapeau: '🇺🇸' },
  { code: 'GR', nom: 'Grèce', indicatif: '30', drapeau: '🇬🇷' },
  { code: 'HT', nom: 'Haïti', indicatif: '509', drapeau: '🇭🇹' },
  { code: 'IN', nom: 'Inde', indicatif: '91', drapeau: '🇮🇳' },
  { code: 'IE', nom: 'Irlande', indicatif: '353', drapeau: '🇮🇪' },
  { code: 'IL', nom: 'Israël', indicatif: '972', drapeau: '🇮🇱' },
  { code: 'IT', nom: 'Italie', indicatif: '39', drapeau: '🇮🇹' },
  { code: 'JP', nom: 'Japon', indicatif: '81', drapeau: '🇯🇵' },
  { code: 'LB', nom: 'Liban', indicatif: '961', drapeau: '🇱🇧' },
  { code: 'LU', nom: 'Luxembourg', indicatif: '352', drapeau: '🇱🇺' },
  { code: 'MG', nom: 'Madagascar', indicatif: '261', drapeau: '🇲🇬' },
  { code: 'ML', nom: 'Mali', indicatif: '223', drapeau: '🇲🇱' },
  { code: 'MA', nom: 'Maroc', indicatif: '212', drapeau: '🇲🇦' },
  { code: 'MC', nom: 'Monaco', indicatif: '377', drapeau: '🇲🇨' },
  { code: 'NO', nom: 'Norvège', indicatif: '47', drapeau: '🇳🇴' },
  { code: 'NL', nom: 'Pays-Bas', indicatif: '31', drapeau: '🇳🇱' },
  { code: 'PL', nom: 'Pologne', indicatif: '48', drapeau: '🇵🇱' },
  { code: 'PT', nom: 'Portugal', indicatif: '351', drapeau: '🇵🇹' },
  { code: 'RO', nom: 'Roumanie', indicatif: '40', drapeau: '🇷🇴' },
  { code: 'GB', nom: 'Royaume-Uni', indicatif: '44', drapeau: '🇬🇧' },
  { code: 'RU', nom: 'Russie', indicatif: '7', drapeau: '🇷🇺' },
  { code: 'SN', nom: 'Sénégal', indicatif: '221', drapeau: '🇸🇳' },
  { code: 'SE', nom: 'Suède', indicatif: '46', drapeau: '🇸🇪' },
  { code: 'CH', nom: 'Suisse', indicatif: '41', drapeau: '🇨🇭' },
  { code: 'TN', nom: 'Tunisie', indicatif: '216', drapeau: '🇹🇳' },
  { code: 'TR', nom: 'Turquie', indicatif: '90', drapeau: '🇹🇷' },
  { code: 'VN', nom: 'Viêt Nam', indicatif: '84', drapeau: '🇻🇳' },
]
export const FRANCE = PAYS[0]
// (le plus long indicatif d'abord : +262 avant +26, +352 avant +35)
const PAR_INDICATIF = [...PAYS].sort((a, b) => b.indicatif.length - a.indicatif.length)

/** Le pays d'un numéro écrit avec son indicatif (ou à la française : la France). null : un numéro court, ou inconnu. */
export function paysDe(s: string | null | undefined): Pays | null {
  const t = numeroCanonique(s)
  if (!t?.startsWith('+')) return null
  return PAR_INDICATIF.find((p) => t.startsWith(`+${p.indicatif}`)) ?? null
}

/** Le numéro complet, depuis le pays choisi et ce qu'on a tapé après son indicatif (« 6 12 34 56 78 » ou
 *  « 06 12 34 56 78 » : +33612345678). Tapé avec un + (ou 00) : il l'emporte sur le pays. Vide : ''. */
export function composerNumero(pays: Pays, saisie: string): string {
  const t = numeroPropre(saisie)
  if (!t) return ''
  if (t.startsWith('+')) return numeroCanonique(t) ?? t
  // le 0 du début (« 06… », « 07… » au Royaume-Uni) ne se compose pas après l'indicatif, sauf en Italie
  const national = pays.code === 'IT' ? t : t.replace(/^0/, '')
  return `+${pays.indicatif}${national}`
}

/** Ce qu'on voit dans le champ, après l'indicatif : « 6 12 34 56 78 » en France, les chiffres ailleurs. */
export function partieNationale(s: string | null | undefined, pays: Pays): string {
  const t = numeroCanonique(s)
  if (!t) return ''
  if (!t.startsWith(`+${pays.indicatif}`)) return t
  const reste = t.slice(pays.indicatif.length + 1)
  return pays.code === 'FR' && /^[1-9]\d{8}$/.test(reste) ? `${reste[0]} ${paires(reste.slice(1))}` : reste
}

/** Pour le lire, en + : « +33 6 12 34 56 78 », « +44 7911123456 » ; un numéro court (15, 3237) tel quel. */
export function afficherNumero(s: string | null | undefined): string {
  const t = numeroCanonique(s)
  if (!t) return ''
  if (FR_COMPLET.test(t)) return `+33 ${t[3]} ${paires(t.slice(4))}`
  const p = paysDe(t)
  return p ? `+${p.indicatif} ${t.slice(p.indicatif.length + 1)}` : t
}

/** Avec son drapeau devant : « 🇫🇷 +33 6 12 34 56 78 » (là où un numéro se lit : ma fiche, nos lieux, mes contacts). */
export function numeroAvecDrapeau(s: string | null | undefined): string {
  const p = paysDe(s)
  const n = afficherNumero(s)
  return p && n ? `${p.drapeau} ${n}` : n
}

/** Les numéros des services, à la française, comme on les compose en France : « 01 40 05 48 48 », « 3237 ». */
export function afficherNational(s: string | null | undefined): string {
  const t = numeroPropre(s)
  if (!t) return ''
  if (/^0[1-9]\d{8}$/.test(t)) return paires(t)
  return afficherNumero(t)
}

/** Le lien qui appelle (« tel:0612345678 ») ou qui ouvre Messages (« sms:… »). */
export const lienAppel = (s: string) => `tel:${numeroPropre(s) ?? ''}`
export const lienMessage = (s: string) => `sms:${numeroPropre(s) ?? ''}`
