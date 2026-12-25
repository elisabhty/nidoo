// Le fond de carte et MapLibre, chargés à la demande : l'aperçu d'un de nos lieux dans sa fiche.

/** Le fond de carte (Elisa, 26 novembre : « il y a pas une autre carte ? j'aime pas celle-là », puis « rétro ») :
 *  « Bright » d'OpenFreeMap, rangé avec l'appli (scripts/carte/style_nidoo.py) ; les tuiles, les noms et les icônes
 *  viennent toujours d'OpenFreeMap. */
export const STYLE_CARTE = 'carte/nidoo.json'
export const urlStyleCarte = () => new URL(STYLE_CARTE, window.location.href).href

/** MapLibre, sa feuille de style et son travailleur (rangé à côté par Vite : sinon MapLibre le cherche là où il n'est pas). */
export async function chargerMapLibre() {
  const [maplibre, travailleur] = await Promise.all([
    import('maplibre-gl'),
    import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
    import('./maplibre.css'),
  ])
  maplibre.setWorkerUrl(new URL(travailleur.default, window.location.href).href)
  return maplibre
}

/** Le zoom où un cercle de ce rayon (en mètres) occupe à peu près `part` de la hauteur de la carte. */
export function zoomPourRayon(rayon: number, lat: number, hauteur: number, part = 0.56): number {
  const metresParPixelAuZoom0 = 78271.517 * Math.max(0.05, Math.cos((lat * Math.PI) / 180))
  return Math.min(18, Math.max(3, Math.log2((metresParPixelAuZoom0 * part * hauteur) / (2 * rayon))))
}

/**
 * Les crédits de la carte (OpenFreeMap, OpenStreetMap) restent repliés sous leur petit « i » (Elisa, 12 déc. : « je
 * veux qu'elle se ferme tout le temps, et qu'elle s'ouvre que quand on appuie »). MapLibre les déplie de lui-même au
 * chargement et à chaque nouveau style : on les replie aussitôt, sauf quand c'est le « i » qu'on vient de toucher.
 * Toucher la carte les replie aussi.
 */
export function creditsReplies(carte: { getContainer: () => HTMLElement; on: (t: string, f: () => void) => unknown; once: (t: string, f: () => void) => unknown }) {
  const boite = carte.getContainer()
  let voulu = false
  const replier = () => boite.querySelector('.maplibregl-ctrl-attrib.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show')
  const regarder = () => {
    const credits = boite.querySelector<HTMLElement>('.maplibregl-ctrl-attrib')
    if (credits && !credits.dataset.replie) {
      credits.dataset.replie = '1'
      credits.addEventListener('click', () => {
        voulu = true
        window.setTimeout(() => (voulu = false), 0)
      }, true)
    }
    if (!voulu) replier()
  }
  const veille = new MutationObserver(regarder)
  veille.observe(boite, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
  regarder()
  carte.on('click', replier)
  carte.once('remove', () => veille.disconnect())
}
