// Les numéros d'urgence (Elisa, 3 déc. : « pouvoir également mettre les téléphones d'urgence, genre 17, 18 »), derrière
// le bouton « Urgences » de la Carte :
// ceux de service-public.fr, gratuits et joignables 24 h/24. Le 114 se joint par SMS (pour qui ne peut pas parler ou
// entendre). Le centre antipoison : celui de Paris, qu'on peut joindre de partout en France.
import { lienAppel, lienMessage } from './telephone'

export type Urgence = {
  numero: string
  nom: string
  /** pour quoi l'appeler, en quelques mots */
  pour: string
  /** le 114 : un SMS, pas un appel */
  sms?: boolean
  /** la pastille : le fond, puis le texte */
  fond: string
  encre: string
}

export const URGENCES: readonly Urgence[] = [
  { numero: '15', nom: 'SAMU', pour: 'Un malaise, une urgence médicale', fond: '#FDE8E8', encre: '#C9252C' },
  { numero: '17', nom: 'Police secours', pour: 'Une agression, un vol, un danger', fond: '#E3EEFB', encre: '#1F63B6' },
  { numero: '18', nom: 'Pompiers', pour: 'Un incendie, un accident, un blessé', fond: '#FFE9DC', encre: '#C2410C' },
  { numero: '112', nom: 'Urgence européenne', pour: 'Partout en Europe', fond: '#FFF4CC', encre: '#8A5B00' },
  { numero: '114', nom: 'Urgence par SMS', pour: 'Pour qui ne peut pas parler ou entendre', sms: true, fond: '#E6F4EA', encre: '#1E7A3C' },
  { numero: '0140054848', nom: 'Centre antipoison', pour: 'Produit, plante ou médicament avalé', fond: '#F1EFF6', encre: '#5B5670' },
]

/** Le lien : un appel, ou Messages pour le 114 (avec, si on la connaît, l'adresse déjà écrite : « sms:114&body= »,
 *  la forme que comprend l'iPhone). */
export const lienUrgence = (u: Urgence, texte?: string | null) =>
  u.sms ? `${lienMessage(u.numero)}${texte ? `&body=${encodeURIComponent(texte)}` : ''}` : lienAppel(u.numero)

/** Ce que VoiceOver lit : « Appeler le 15, SAMU : un malaise, une urgence médicale ». */
export function libelleUrgence(u: Urgence, affiche: string): string {
  const pour = u.pour.charAt(0).toLowerCase() + u.pour.slice(1)
  if (u.sms) return `Écrire un SMS au ${u.numero}, ${u.nom} : ${pour}`
  if (u.numero.length <= 3) return `Appeler le ${u.numero}, ${u.nom} : ${pour}`
  return `Appeler le ${u.nom.toLowerCase()}, ${affiche} : ${pour}`
}
