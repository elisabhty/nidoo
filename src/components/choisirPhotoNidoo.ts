import { prendrePhoto, type OptionsAppareil } from './appareil'
import { choisir } from './ui'
import { deposerDansChamp, ouvrirChoixPhoto } from '../lib/phototheque'

type ChampPhoto = { current: HTMLInputElement | null }
/** Le choix reste dans Nidoo ; seul le choix d'une image existante passe par la photothèque.
 * Si la caméra n'est pas disponible, le champ système reste un secours. */
export async function choisirPhotoNidoo(champ: ChampPhoto, options: OptionsAppareil = {}) {
  const i = await choisir({ title: options.titre ?? 'Une photo', actions: [{ label: 'Prendre une photo' }, { label: 'Choisir dans la photothèque', fichier: champ }] })
  if (i === 1) return ouvrirChoixPhoto(champ.current)
  if (i !== 0 || !champ.current?.isConnected) return
  const r = await prendrePhoto({ ...options, galerie: true })
  const input = champ.current
  if (!input?.isConnected) return
  if (r instanceof File) deposerDansChamp(input, [r])
  else if (r === 'galerie') ouvrirChoixPhoto(input)
  else if (r === 'natif') input.click()
}
