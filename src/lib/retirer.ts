// Retirer quelque chose sans brusquer : ce qui attend (repentirs.ts) et ce qu'on voit (mouvement.ts), ensemble.
import { apresFeuille, replier, seVoit, surPlace } from './mouvement'
import { reprendre, retirerPlusTard } from './repentirs'

/** Retirer depuis une feuille (ou sur place) : l'écran revient d'abord, puis la carte se tasse autour de son nom, qui se
 *  barre (Elisa, 17 déc. : « c'est brutal après le retour à l'écran normal »). Pas sous les yeux : un bandeau, avec
 *  les autres messages. */
export async function retirerSurPlace({ nom, feuille = false, ...o }: { cle: string; nom: string; faire: () => unknown; annule?: () => void; duree?: number; /** une feuille est en train de redescendre */ feuille?: boolean }) {
  if (feuille) await apresFeuille()
  surPlace(o.cle, () => retirerPlusTard({ ...o, bandeau: seVoit(o.cle) ? undefined : nom }))
}
/** Ce qu'on vient de confirmer (une publication, un lieu, un souvenir…) : la feuille redescend, la carte se replie où elle
 *  est, et elle part pour de bon. `faire` rend false si ça n'a pas abouti : elle se rouvre. */
export async function retirerConfirme(cle: string, faire: () => Promise<unknown>) {
  await apresFeuille()
  const rouvrir = await replier(cle)
  try {
    const ok = await faire()
    if (ok === false) rouvrir()
    return ok !== false
  } catch (e) {
    rouvrir()
    throw e
  }
}
/** La clé d'un événement de l'agenda : la même sur la Maison, dans Organiser et dans la fiche. */
export const cleEvenement = (id: string) => `evt:${id}`
/** « Annuler » : la carte se rouvre, de la même façon. */
export const reprendreSurPlace = (cle: string) => surPlace(cle, () => void reprendre(cle))
