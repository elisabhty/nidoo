// Le retardateur repose sur une échéance, pas sur le nombre de ticks du navigateur.
export type Retardateur = 0 | 3 | 10
export function prochainRetardateur(v: Retardateur): Retardateur {
  return v === 0 ? 3 : v === 3 ? 10 : 0
}
export function secondesRestantes(echeance: number, maintenant: number): number {
  return Math.max(0, Math.ceil((echeance - maintenant) / 1000))
}

/** WebKit peut refuser decode() alors que l'image est déjà chargée.
 * Ne jamais bloquer le viseur sur une promesse de décodage. */
export function attendrePhoto(image: HTMLImageElement): Promise<void> {
  return new Promise((resolve, reject) => {
    const fin = () => {
      clearTimeout(timer)
      image.removeEventListener('load', fin)
      image.removeEventListener('error', fin)
      if (image.complete && image.naturalWidth && image.naturalHeight) resolve()
      else reject(new Error('IMAGE_ILLISIBLE'))
    }
    const timer = setTimeout(fin, 8000)
    image.addEventListener('load', fin)
    image.addEventListener('error', fin)
    if (image.complete) fin()
  })
}

export function attendreAffichagePhoto(): Promise<void> {
  return new Promise((ok) => {
    const t = window.setTimeout(ok, 250)
    requestAnimationFrame(() => requestAnimationFrame(() => { window.clearTimeout(t); ok() }))
  })
}
