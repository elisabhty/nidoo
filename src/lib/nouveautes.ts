// Ce qui a changé sur une fiche confiée, depuis la dernière fois qu'on l'a lue sur ce téléphone (Elisa, 25 déc. : « afficher
// précisément ce qui a changé »). La page ne garde rien de la fiche : seulement une empreinte de chaque ligne, faite avec le
// secret de l'appareil. Une empreinte nouvelle : une ligne ajoutée ; la même ligne avec une autre valeur : modifiée.
import type { Lecture } from './partages'

/** cyrb53 : une empreinte courte, assez pour comparer. */
function empreinte(s: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}
/** Les noms des lignes, tels que la fiche les affiche (data-ligne). */
export const LIGNE = { statut: 'statut', allergie: (k: string) => `a:${k}`, savoir: 's:savoir', habitude: (k: string) => `h:${k}`, contact: (nom: string) => `c:${nom}` }
const lignesDe = (l: Lecture): { id: string; v: string }[] => [
  { id: LIGNE.statut, v: l.allergies?.statut ?? 'absent' },
  ...(l.allergies?.liste ?? []).map((x) => ({ id: LIGNE.allergie(x.k), v: x.gravite ?? '' })),
  ...(l.savoir ? [{ id: LIGNE.savoir, v: l.savoir }] : []),
  ...l.habitudes.map((h) => ({ id: LIGNE.habitude(h.k), v: h.t })),
  ...l.contacts.map((c) => ({ id: LIGNE.contact(c.nom), v: c.numero ?? '' })),
]
export type Traces = Record<string, string>
const cle = (id: string, sel: string) => `${id.charAt(0) === 's' ? (id === LIGNE.savoir ? 'b' : 's') : id.charAt(0)}:${empreinte(`${sel}|${id}`)}`
const valeur = (id: string, v: string, sel: string) => empreinte(`${sel}|${id}|${v}`)
export const tracesDe = (l: Lecture, sel: string): Traces => Object.fromEntries(lignesDe(l).map((x) => [cle(x.id, sel), valeur(x.id, x.v, sel)]))

const compte = (n: number, un: string, plusieurs: string) => (n === 1 ? un : `${n} ${plusieurs}`)
/** null : rien de neuf. `lignes` : celles à montrer (vide quand on a seulement retiré quelque chose). */
export function nouveautes(avant: Traces, l: Lecture, sel: string): { phrases: string[]; lignes: string[] } | null {
  const la = lignesDe(l), cles = new Set(la.map((x) => cle(x.id, sel)))
  const neuves = la.filter((x) => !(cle(x.id, sel) in avant)), changees = la.filter((x) => { const t = avant[cle(x.id, sel)]; return t !== undefined && t !== valeur(x.id, x.v, sel) })
  const parties = Object.keys(avant).filter((k) => !cles.has(k))
  const de = (t: string) => ({ plus: neuves.filter((x) => x.id.startsWith(t)).length, autre: changees.filter((x) => x.id.startsWith(t)).length })
  const statut = changees.some((x) => x.id === LIGNE.statut)
  const etait = (v: string) => avant[cle(LIGNE.statut, sel)] === valeur(LIGNE.statut, v, sel)
  const phrases: string[] = []
  const a = de('a:'), moinsA = parties.filter((k) => k.startsWith('a:')).length
  let muettes = false
  if (statut && !l.allergies) phrases.push('Ses allergies ne sont plus sur cette fiche.')
  else if (statut && etait('absent')) phrases.push('Ses allergies sont maintenant sur cette fiche.')
  else {
    if (a.plus) phrases.push(compte(a.plus, 'Une allergie a été ajoutée.', 'allergies ont été ajoutées.'))
    if (a.autre) phrases.push(a.autre === 1 ? 'La gravité d’une allergie a changé.' : `La gravité de ${a.autre} allergies a changé.`)
    if (moinsA) phrases.push(compte(moinsA, 'Une allergie a été retirée.', 'allergies ont été retirées.'))
    if (statut && !a.plus && !moinsA) phrases.push('Ses allergies ont été précisées.')
    // le statut suit la liste : c'est elle qu'on montre
    muettes = !!a.plus || !!moinsA
  }
  if (neuves.some((x) => x.id === LIGNE.savoir)) phrases.push('« Bon à savoir » a été ajouté.')
  else if (changees.some((x) => x.id === LIGNE.savoir)) phrases.push('« Bon à savoir » a été modifié.')
  else if (parties.some((k) => k.startsWith('b:'))) phrases.push('« Bon à savoir » a été retiré.')
  const h = de('h:'), moinsH = parties.filter((k) => k.startsWith('h:')).length
  if (h.plus + h.autre + moinsH) phrases.push(!h.autre && !moinsH ? compte(h.plus, 'Une habitude a été ajoutée.', 'habitudes ont été ajoutées.') : !h.plus && !moinsH ? compte(h.autre, 'Une habitude a été modifiée.', 'habitudes ont été modifiées.') : !h.plus && !h.autre ? compte(moinsH, 'Une habitude a été retirée.', 'habitudes ont été retirées.') : 'Ses habitudes ont été modifiées.')
  const c = de('c:'), moinsC = parties.filter((k) => k.startsWith('c:')).length
  if (c.plus) phrases.push(compte(c.plus, 'Un contact a été ajouté.', 'contacts ont été ajoutés.'))
  if (c.autre) phrases.push(compte(c.autre, 'Un numéro a changé.', 'numéros ont changé.'))
  if (moinsC) phrases.push(compte(moinsC, 'Un contact a été retiré.', 'contacts ont été retirés.'))
  if (!phrases.length) return null
  return { phrases, lignes: [...neuves, ...changees].map((x) => x.id).filter((id) => id !== LIGNE.statut || (!muettes && !!l.allergies)) }
}
