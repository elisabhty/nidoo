// Les applis de cartes : leur lien, et leur page sur l'App Store (Elisa, 17 déc. : « pourquoi quand on veut switcher vers
// Waze, il nous amène vers le site web ? Pourquoi pas l'App Store ? »).
// Un lien « https://waze.com/… » ouvre Waze s'il est installé, sinon son site, dans Safari ; et iOS peut rester sur le site
// même avec l'appli, quand on l'a choisi une fois. Dans l'appli iPhone, on appelle donc l'appli par son nom (« waze:// ») :
// elle s'ouvre, ou il ne se passe rien, et c'est qu'elle n'est pas là : on montre sa page de l'App Store.

/** Le point exact d'une de nos adresses (« École ») : son nom seul ne dirait rien à une appli de cartes. */
export type Vers = { lat: number; lon: number }
const pt = (p: Vers) => `${p.lat},${p.lon}`
const dit = encodeURIComponent
const store = (id: string) => `https://apps.apple.com/app/id${id}`

export type AppliCartes = {
  cle: string
  label: string
  /** le lien du web : l'appli, sinon le site (sur un ordinateur, dans un navigateur) */
  url: (l: string, p?: Vers) => string
  /** l'appli par son nom, et où la télécharger ; rien pour Plans, déjà dans l'iPhone */
  native?: { url: (l: string, p?: Vers) => string; store: string }
}
const citymapper = (l: string, p?: Vers) => `directions?${p ? `endcoord=${pt(p)}` : `endaddress=${dit(l)}`}&endname=${dit(l)}`
const waze = (l: string, p?: Vers) => `?${p ? `ll=${pt(p)}` : `q=${dit(l)}`}&navigate=yes`
export const APPLIS: AppliCartes[] = [
  { cle: 'plans', label: 'Plans', url: (l, p) => `https://maps.apple.com/?daddr=${p ? pt(p) : dit(l)}` },
  { cle: 'google', label: 'Google Maps', url: (l, p) => `https://www.google.com/maps/dir/?api=1&destination=${p ? pt(p) : dit(l)}`, native: { url: (l, p) => `comgooglemaps://?daddr=${p ? pt(p) : dit(l)}`, store: store('585027354') } },
  { cle: 'citymapper', label: 'Citymapper', url: (l, p) => `https://citymapper.com/${citymapper(l, p)}`, native: { url: (l, p) => `citymapper://${citymapper(l, p)}`, store: store('469463298') } },
  { cle: 'waze', label: 'Waze', url: (l, p) => `https://waze.com/ul${waze(l, p)}`, native: { url: (l, p) => `waze://${waze(l, p)}`, store: store('323229106') } },
]

/** Le temps qu'on laisse à l'appli pour passer devant. */
const ATTENTE = 1400
/** Ouvre l'appli ; si Nidoo est toujours à l'écran peu après, elle n'est pas installée : sa page de l'App Store s'ouvre.
 *  Rend « true » quand l'appli s'est ouverte. (iOS ne dit pas au web si une appli est là : on le voit à ce qui se passe.) */
export function ouvrirOuTelecharger(appli: string, boutique: string, fen: Window = window): Promise<boolean> {
  return new Promise((fini) => {
    const doc = fen.document
    const depart = Date.now()
    let partie = false
    const voir = () => void (partie ||= doc.hidden)
    doc.addEventListener('visibilitychange', voir)
    fen.setTimeout(() => {
      doc.removeEventListener('visibilitychange', voir)
      // (en arrière-plan, l'horloge s'arrête : elle ne sonne qu'au retour, bien plus tard ; on ne renvoie pas à l'App Store
      // quelqu'un qui revient de son trajet)
      if (partie || doc.hidden || Date.now() - depart > ATTENTE * 2) return fini(true)
      // (sans « _blank » : passé un moment sans toucher, l'iPhone bloque une nouvelle fenêtre ; ce lien-là sort quand même
      // de l'appli, Nidoo reste où il est)
      fen.location.href = boutique
      fini(false)
    }, ATTENTE)
    fen.open(appli, '_blank')
  })
}
