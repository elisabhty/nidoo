// Réinstaller Nidoo sans perdre sa maison (Elisa, 22 déc.). Le compte est invisible (pas d'e-mail, pas de mot de passe) et sa
// session vivait seulement dans l'appli : désinstallée puis réinstallée, elle ouvrait un compte neuf, et la maison était
// perdue. De quoi rouvrir la session reste maintenant dans le trousseau de l'iPhone, sur cet appareil seulement.
import { pont, pontSait } from './pont'

let garde = ''
/** À chaque session ouverte ou prolongée : le jeton change, on garde le dernier. */
export function garderCompte(jeton: string | undefined) {
  if (!jeton || jeton === garde || !pontSait('compteGarder')) return
  garde = jeton
  void pont!.compteGarder({ jeton }).catch(() => { garde = '' })
}
/** Déconnecté, ou compte supprimé : plus rien à retrouver. */
export function oublierCompte() {
  garde = ''
  if (pontSait('compteOublier')) void pont!.compteOublier().catch(() => undefined)
}
export async function compteGarde(): Promise<string | null> {
  if (!pontSait('compteLire')) return null
  try {
    return (await pont!.compteLire()).jeton || null
  } catch {
    return null
  }
}
