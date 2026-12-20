// Un seul lecteur pour la vidéo et sa commande AirPlay. L'ancien pont iOS activait
// le mode « longFormVideo », qui permet à iOS de suggérer une télé aux lectures suivantes.
export type VideoAirPlay = HTMLVideoElement & {
  webkitShowPlaybackTargetPicker?: () => void
  webkitCurrentPlaybackTargetIsWireless?: boolean
}

export function airPlayDisponible() {
  const v: VideoAirPlay = document.createElement('video')
  return typeof v.webkitShowPlaybackTargetPicker === 'function'
}

export type LienTele = { url: string; hls: boolean; retirer: () => Promise<void> }

/** Le transfert peut finir après Annuler. Chaque lien a un seul propriétaire, même si on recommence aussitôt. */
export async function reserverTele(signal: AbortSignal, obtenir: () => Promise<LienTele | null>) {
  if (signal.aborted) return null
  const lien = await obtenir()
  if (!lien) return null
  const retirer = () => { void lien.retirer().catch(() => undefined) }
  if (signal.aborted) {
    retirer()
    return null
  }
  signal.addEventListener('abort', retirer, { once: true })
  return lien.url
}

export function connecterTele(v: VideoAirPlay, url: string, actions: {
  connectee: () => void
  finir: () => void
  erreur: () => void
  lectureManuelle: () => void
}) {
  let ferme = false
  let demandee = false
  let diffuse = false
  let verrou = false
  let delai: ReturnType<typeof setTimeout> | undefined
  function detacher() {
    if (ferme) return
    ferme = true
    clearTimeout(delai)
    v.removeEventListener('webkitcurrentplaybacktargetiswirelesschanged', cible)
    v.removeEventListener('ended', fin)
    v.removeEventListener('error', erreur)
    window.removeEventListener('pagehide', fin)
    v.pause()
    v.disableRemotePlayback = true
    v.setAttribute('x-webkit-airplay', 'deny')
    v.removeAttribute('src')
    v.load()
  }
  function fin() {
    if (ferme) return
    detacher()
    actions.finir()
  }
  function erreur() {
    if (ferme) return
    detacher()
    actions.erreur()
  }
  function cible() {
    if (ferme || !demandee) return
    if (!v.webkitCurrentPlaybackTargetIsWireless) {
      if (diffuse) fin()
      return
    }
    if (diffuse) return
    diffuse = true
    actions.connectee()
    // La sélection peut arriver après la fin du geste. Laisser les commandes
    // du lecteur accessibles si Safari exige alors un toucher pour la lecture.
    void v.play().catch(() => { if (!ferme) actions.lectureManuelle() })
  }

  v.addEventListener('webkitcurrentplaybacktargetiswirelesschanged', cible)
  v.addEventListener('ended', fin)
  v.addEventListener('error', erreur)
  window.addEventListener('pagehide', fin)
  v.disableRemotePlayback = true
  v.setAttribute('x-webkit-airplay', 'deny')
  v.src = url

  return {
    choisir() {
      if (ferme || verrou || diffuse) return
      verrou = true
      delai = setTimeout(() => { verrou = false }, 900)
      demandee = true
      v.disableRemotePlayback = false
      v.setAttribute('x-webkit-airplay', 'allow')
      if (v.webkitCurrentPlaybackTargetIsWireless) return cible()
      // Uniquement dans le geste. Ni plein écran automatique, ni seconde fenêtre en cas d'échec.
      try {
        if (!v.webkitShowPlaybackTargetPicker) return erreur()
        v.webkitShowPlaybackTargetPicker()
      } catch {
        erreur()
      }
    },
    detacher,
  }
}
