// « Choisir dans la photothèque » (Elisa, 14 déc. : « ça fait bizarre qu'il y ait "choisir la photothèque" en plein
// milieu, sans panneau, sans rien »). Un champ de fichier ne sait qu'ouvrir le petit menu d'iOS (Photothèque / Prendre
// une photo / Choisir le fichier). Dans l'appli iPhone qui connaît `choisirPhotos` (ios/App/App/NidooPlugin.swift), on
// ouvre la photothèque d'Apple tout de suite, et les photos choisies sont déposées dans le champ comme si on les y
// avait choisies : rien ne change pour l'écran qui l'écoute (son `onChange`). Ailleurs (le site, une appli plus
// ancienne), le champ s'ouvre comme avant.
import { Capacitor } from '@capacitor/core'
import { pont, pontSait } from './pont'

/** Ce champ peut-il passer par la photothèque d'Apple ? (des images, pas l'appareil photo, et l'appli sait faire) */
export function photothequeDirecte(champ: HTMLInputElement | null | undefined): boolean {
  return !!champ && champ.type === 'file' && /image/.test(champ.accept) && !/video/.test(champ.accept) && !champ.hasAttribute('capture') && pontSait('choisirPhotos')
}

/** Dépose des fichiers dans un champ et le fait savoir, comme si on venait de les y choisir. */
export function deposerDansChamp(champ: HTMLInputElement, fichiers: File[]) {
  const sac = new DataTransfer()
  for (const f of fichiers) sac.items.add(f)
  champ.files = sac.files
  champ.dispatchEvent(new Event('change', { bubbles: true }))
}

/**
 * Ouvre le choix d'une photo pour ce champ : la photothèque d'Apple quand l'appli sait faire, sinon le champ lui-même.
 * Rend true si la photothèque d'Apple a été ouverte (les photos arriveront par le `change` du champ).
 * `data-max` sur le champ : combien de photos au plus quand il en accepte plusieurs (10 sinon).
 */
export function ouvrirChoixPhoto(champ: HTMLInputElement | null | undefined): boolean {
  if (!champ) return false
  if (!photothequeDirecte(champ) || !pont) {
    champ.click()
    return false
  }
  const max = champ.multiple ? Math.max(1, Number(champ.dataset.max) || 10) : 1
  void (async () => {
    try {
      const r = await pont.choisirPhotos({ max })
      if (r.annule || !r.fichiers.length) return
      const fichiers: File[] = []
      for (const f of r.fichiers) {
        const reponse = await fetch(Capacitor.convertFileSrc(f.chemin))
        if (!reponse.ok) continue
        fichiers.push(new File([await reponse.blob()], f.nom, { type: f.type }))
      }
      if (fichiers.length && champ.isConnected) deposerDansChamp(champ, fichiers)
    } catch {
      // la photothèque d'Apple n'a pas pu s'ouvrir : le champ, comme avant (le menu d'iOS)
      champ.click()
    }
  })()
  return true
}
