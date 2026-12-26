// Ce que ce téléphone garde de moi seule, hors de la maison : mon anniversaire et mes contacts d'urgence. Un autre compte ouvert
// sur cet iPhone les trouvait en arrivant, et mon anniversaire montait même dans le sien (26 déc.). Ils sont maintenant à un
// compte : mis de côté quand un autre arrive, rendus quand je reviens, effacés avec mon compte.
const CLES = ['nidoo.naissance', 'nidoo.naissance.profil', 'nidoo.urgences.contacts']
const A_QUI = 'nidoo.perso.compte', COFFRE = 'nidoo.perso.coffre.'

/** Le compte ouvert sur ce téléphone. Vrai s'il a changé (le widget « Urgences » montre alors le bon contact). */
export function persoDe(compte: string): boolean {
  try {
    const avant = localStorage.getItem(A_QUI)
    if (avant === compte) return false
    // (la première fois : ce qui est là est à lui)
    if (avant) {
      const mien: Record<string, string> = {}
      for (const k of CLES) {
        const v = localStorage.getItem(k)
        if (v !== null) mien[k] = v
        localStorage.removeItem(k)
      }
      if (Object.keys(mien).length) localStorage.setItem(COFFRE + avant, JSON.stringify(mien))
      const rendu = JSON.parse(localStorage.getItem(COFFRE + compte) ?? '{}') as Record<string, unknown>
      for (const k of CLES) if (typeof rendu?.[k] === 'string') localStorage.setItem(k, rendu[k])
      localStorage.removeItem(COFFRE + compte)
    }
    localStorage.setItem(A_QUI, compte)
    return !!avant
  } catch {
    return false
  }
}

/** Mon compte est supprimé : rien de moi ne reste ici. */
export function oublierPerso() {
  try {
    for (const k of [...CLES, A_QUI]) localStorage.removeItem(k)
  } catch {
    /* pas de stockage */
  }
}
