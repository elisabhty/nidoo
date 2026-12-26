// Ce que Nidoo retient de l'autorisation, d'après ce que dit l'iPhone. Sans le téléphone : testé à part (lib/notifications.ts).
export type Retenu = 'oui' | 'non' | 'indisponible' | 'plus-tard' | null

/** Coupées ou rallumées dans les Réglages de l'iPhone : c'est lui qui a raison. S'il n'a jamais posé la question (Nidoo recopié sur
 *  un nouvel iPhone), un ancien « oui » ou « non » ne vaut plus rien ; un « Plus tard » reste. */
export const aRetenir = (retenu: Retenu, iphone: string): Retenu =>
  iphone === 'granted' ? 'oui' : iphone === 'denied' ? 'non' : retenu === 'oui' || retenu === 'non' ? null : retenu
