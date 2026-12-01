// Le fond de carte et MapLibre, chargés à la demande : la carte de « Où sont mes proches ? » et l'aperçu d'un de nos
// lieux dans sa fiche partagent le même fond et le même travailleur.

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
    import('maplibre-gl/dist/maplibre-gl.css'),
  ])
  maplibre.setWorkerUrl(new URL(travailleur.default, window.location.href).href)
  return maplibre
}

/** Le zoom où un cercle de ce rayon (en mètres) occupe à peu près `part` de la hauteur de la carte. */
export function zoomPourRayon(rayon: number, lat: number, hauteur: number, part = 0.56): number {
  const metresParPixelAuZoom0 = 78271.517 * Math.max(0.05, Math.cos((lat * Math.PI) / 180))
  return Math.min(18, Math.max(3, Math.log2((metresParPixelAuZoom0 * part * hauteur) / (2 * rayon))))
}

/** La carte prête d'avance (Elisa, 1er déc. : « met du temps à se charger ») : quand l'appli est au calme, une seule
 *  fois, on charge MapLibre et son travailleur, et on demande le fond, ses icônes, ses polices et les tuiles autour de la
 *  dernière position connue. Le navigateur les garde : en ouvrant l'onglet Carte, presque tout est déjà là. */
let prechargee = false
export function prechargerCarte(centre?: { lat: number; lon: number } | null) {
  if (prechargee || typeof window === 'undefined') return
  prechargee = true
  const auCalme = (f: () => void) => {
    const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }
    if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 5000 })
    else window.setTimeout(f, 1500)
  }
  auCalme(() => {
    void (async () => {
      try {
        await chargerMapLibre()
        const style = (await (await fetch(urlStyleCarte())).json()) as { sprite?: string; glyphs?: string; sources?: Record<string, { url?: string }> }
        const adresses: string[] = []
        if (style.sprite) {
          const fin = window.devicePixelRatio > 1 ? '@2x' : ''
          adresses.push(`${style.sprite}${fin}.json`, `${style.sprite}${fin}.png`)
        }
        if (style.glyphs) for (const police of ['Noto Sans Regular', 'Noto Sans Bold', 'Noto Sans Italic']) adresses.push(style.glyphs.replace('{fontstack}', encodeURIComponent(police)).replace('{range}', '0-255'))
        const tilejson = style.sources?.openmaptiles?.url
        if (tilejson && centre) {
          const modele = ((await (await fetch(tilejson)).json()) as { tiles?: string[] }).tiles?.[0]
          if (modele) {
            // les tuiles du zoom 14 (le plus fin du fond, la carte les agrandit au-delà) : la case de la position et ses voisines
            const z = 14
            const n = 2 ** z
            const x0 = Math.floor(((centre.lon + 180) / 360) * n)
            const r = (centre.lat * Math.PI) / 180
            const y0 = Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) adresses.push(modele.replace('{z}', String(z)).replace('{x}', String(x0 + dx)).replace('{y}', String(y0 + dy)))
          }
        }
        // l'une après l'autre, sans se presser : l'appli reste fluide
        for (const a of adresses) await fetch(a).catch(() => undefined)
      } catch {
        // pas grave : la carte se chargera en l'ouvrant, comme avant
      }
    })()
  })
}
