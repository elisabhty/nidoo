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

/** La carte prête d'avance (Elisa, 1er déc. : « met du temps à se charger ») : quand l'appli est au calme, une seule
 *  fois, on charge MapLibre et son travailleur, et on demande le fond, ses icônes, ses polices et les tuiles autour de la
 *  dernière position connue. Le navigateur les garde : en ouvrant l'onglet Carte, presque tout est déjà là. */
let prechargee = false
/** Les tuiles qui couvrent ces positions, au zoom où la carte les montrera toutes (au plus 16). */
export function tuilesPour(pts: { lat: number; lon: number }[], largeur = 360, hauteur = 300): { z: number; x: number; y: number }[] {
  if (!pts.length) return []
  const X = (lon: number, n: number) => ((lon + 180) / 360) * n
  const Y = (lat: number, n: number) => {
    const r = (Math.max(-85, Math.min(85, lat)) * Math.PI) / 180
    return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n
  }
  const lons = pts.map((p) => p.lon)
  const lats = pts.map((p) => p.lat)
  // le zoom où l'étendue (avec une marge) tient dans la carte, sans dépasser 14 (le plus fin du fond)
  let z = 14
  while (z > 3) {
    const n = 2 ** z
    const dx = (X(Math.max(...lons), n) - X(Math.min(...lons), n)) * 256 * 1.5
    const dy = (Y(Math.min(...lats), n) - Y(Math.max(...lats), n)) * 256 * 1.5
    if (dx <= largeur && dy <= hauteur) break
    z--
  }
  const n = 2 ** z
  const x0 = Math.floor(X(Math.min(...lons), n)) - 1
  const x1 = Math.floor(X(Math.max(...lons), n)) + 1
  const y0 = Math.floor(Y(Math.max(...lats), n)) - 1
  const y1 = Math.floor(Y(Math.min(...lats), n)) + 1
  const out: { z: number; x: number; y: number }[] = []
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (out.length < 16) out.push({ z, x: ((x % n) + n) % n, y: Math.max(0, Math.min(n - 1, y)) })
  return out
}

export function prechargerCarte(positions: { lat: number; lon: number }[] = []) {
  if (prechargee || typeof window === 'undefined') return
  prechargee = true
  const auCalme = (f: () => void) => {
    const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }
    if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 2000 })
    else window.setTimeout(f, 600)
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
        if (tilejson && positions.length) {
          const modele = ((await (await fetch(tilejson)).json()) as { tiles?: string[] }).tiles?.[0]
          // les tuiles là où la carte s'ouvrira : toute la famille dans le cadre (comme elle la cadre)
          if (modele) for (const t of tuilesPour(positions)) adresses.push(modele.replace('{z}', String(t.z)).replace('{x}', String(t.x)).replace('{y}', String(t.y)))
        }
        // quatre à la fois : vite, sans tout bloquer
        let i = 0
        await Promise.all(
          Array.from({ length: 4 }, async () => {
            while (i < adresses.length) await fetch(adresses[i++]).catch(() => undefined)
          }),
        )
      } catch {
        // pas grave : la carte se chargera en l'ouvrant, comme avant
      }
    })()
  })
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
