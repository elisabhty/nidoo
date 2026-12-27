// Ouvrir une photo choisie, tenue droite, sur n'importe quel iPhone. Essayé le 27 déc. sur un vrai iOS 16.2 : il ne connaît pas
// l'option « from-image » de createImageBitmap et refuse la photo (« Cette photo ne s'ouvre pas »). Une balise image, elle, sait
// tout lire et respecte le sens de la photo depuis iOS 13.4 : c'est elle qui prend le relais.
export type ImageOuverte = CanvasImageSource & { width: number; height: number; close: () => void }

export async function ouvrirImage(fichier: Blob): Promise<ImageOuverte> {
  try {
    return await createImageBitmap(fichier, { imageOrientation: 'from-image' } as ImageBitmapOptions)
  } catch {
    const adresse = URL.createObjectURL(fichier)
    const i = new Image()
    try {
      i.src = adresse
      await i.decode()
      // (posée sur une toile : la balise pourrait relâcher la photo dès qu'on rend son adresse)
      const k = Math.min(1, 4096 / Math.max(i.naturalWidth, i.naturalHeight, 1)), t = document.createElement('canvas')
      t.width = Math.max(1, Math.round(i.naturalWidth * k))
      t.height = Math.max(1, Math.round(i.naturalHeight * k))
      t.getContext('2d')!.drawImage(i, 0, 0, t.width, t.height)
      return Object.assign(t, { close: () => { t.width = t.height = 0 } })
    } finally {
      URL.revokeObjectURL(adresse)
    }
  }
}
