// Ce qu'on vient de toucher sur un widget, gardé jusqu'à ce que la page soit bien là.
//
// Quand la mémoire manque, l'iPhone arrête la page de Nidoo, parfois deux secondes après le toucher. Elle repart toute
// seule, mais l'endroit demandé avait disparu avec elle (Elisa, 31 déc. : « on clique une fois, on revient, puis on clique,
// ça marche plus », « j'ai rien du tout » : l'accueil, sans rien). La mémoire de l'onglet (sessionStorage) ne suffit pas :
// iOS peut l'arrêter avec la page. On écrit donc sur le téléphone.
const CLE = 'nidoo.widget.chemin'
/** Le temps qu'une page arrêtée reparte, même sur un iPhone lent. */
export const VALABLE_MS = 30000
/** La page est là depuis assez longtemps : la demande est servie. */
export const SERVIE_MS = 12000
/** Cette page en remplace-t-elle une autre, dans l'appli restée ouverte ? (Nidoo rouvert par son icône : non, c'est l'accueil.) */
export function pageRelancee() {
  try {
    return (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'reload'
  } catch {
    return false
  }
}
type Boite = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** `boites` : où écrire. `aLire` : où relire au démarrage, si c'est moins. */
export function demandeWidget(boites: () => Boite[], maintenant = Date.now, aLire = boites) {
  const chacune = (f: (b: Boite) => void, ou = boites) => {
    let toutes: Boite[] = []
    try { toutes = ou() } catch { /* interdit */ }
    for (const b of toutes) try { f(b) } catch { /* plein ou interdit : l'autre suffit */ }
  }
  function lire(): { chemin: string; t: number } | null {
    let trouvee: { chemin: string; t: number } | null = null
    chacune((b) => {
      const d = JSON.parse(b.getItem(CLE) ?? 'null') as { chemin?: string; t?: number } | null
      const age = maintenant() - (d?.t ?? NaN)
      if (d?.chemin && age >= 0 && age < VALABLE_MS && (!trouvee || d.t! > trouvee.t)) trouvee = { chemin: d.chemin, t: d.t! }
    }, aLire)
    return trouvee
  }
  // Reprise après un arrêt, une demande garde son âge : une page qui s'arrêterait sans cesse ne la rouvre pas sans fin.
  let reprise: { chemin: string; t: number } | null = null
  return {
    recente() {
      reprise = lire()
      return reprise?.chemin ?? null
    },
    garder(chemin: string) {
      const t = reprise?.chemin === chemin ? reprise.t : maintenant()
      reprise = null
      chacune((b) => b.setItem(CLE, JSON.stringify({ chemin, t })))
    },
    oublier() {
      reprise = null
      chacune((b) => b.removeItem(CLE))
    },
  }
}
