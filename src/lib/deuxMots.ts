// Les mots de « Deux maisons » (Elisa, 24 déc. : naturels et rassurants, moins enfantins ; « dodo » est gardé pour une vue
// d'enfant). On dit : le planning, l'invitation, les arrivées et les départs, changer de maison, encore 11 nuits.
import { lookOf } from './look'
import { persoOf } from './persos'
import { direHeure, direJour, ecart, type Passage } from './garde'

type Fiche = { prenom: string; avatar: string }
/** « il », « elle », d'après son personnage ; null pour un bébé : on répète alors son prénom. */
export function pronom(f: Fiche): 'il' | 'elle' | null {
  const g = persoOf(lookOf(f.avatar)).g
  return g === 'fille' || g === 'femme' ? 'elle' : g === 'garcon' || g === 'homme' ? 'il' : null
}
export const sujet = (f: Fiche) => pronom(f) ?? f.prenom
/** Le début de la phrase d'après : « Il », « Elle », « Lou », « Ils », « Elles ». */
export function Sujet(l: Fiche[]): string {
  if (l.length > 1) return l.every((f) => pronom(f) === 'elle') ? 'Elles' : 'Ils'
  const s = sujet(l[0])
  return s[0].toUpperCase() + s.slice(1)
}
/** « Noé partage-t-il », « Zoé t'appelle-t-elle » ; pour un bébé, sans inversion. */
export const inverse = (f: Fiche, verbe: string) => { const p = pronom(f); return p ? colle(`${verbe}-t-${p}`) : verbe }
/** Un mot à traits d'union qui ne se coupe pas en fin de ligne (« aimerais-tu »). */
export const colle = (s: string) => s.replace(/-/g, '\u2060-\u2060')

/** « demain à 18 h », « samedi 13 février à 10 h » */
export const direQuand = (p: Pick<Passage, 'jour' | 'heure'>, aujourdhui: string) => `${ecart(aujourdhui, p.jour) === 1 ? 'demain' : direJour(p.jour)} à\u00a0${direHeure(p.heure).replace(/ /g, '\u00a0')}`
/** « Encore 11 nuits chez toi », « Plus qu'une nuit avant son retour » */
export function direNuits(n: number, ici: boolean, plusieurs = false): string {
  if (n <= 0) return 'C’est aujourd’hui'
  return `${n === 1 ? 'Plus qu’une nuit' : `Encore ${n} nuits`} ${ici ? 'chez toi' : `avant ${plusieurs ? 'leur' : 'son'} retour`}`
}
/** Le message qui part avec l'invitation. */
export const messageInvitation = (noms: string, elide: (s: string) => string) => `Je t’invite à partager le planning ${elide(noms)}. Rien à installer, il suffit d’ouvrir ce lien :`
