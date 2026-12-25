// « Aussi sur les widgets » : la photo qu'on publie passe sur « Photos et dessins », le widget de la famille. Un seul choix,
// pour le défi photo comme pour une photo du fil (Elisa, 25 déc. : « qu'il y ait les photos spontanées et tout ») : oui, tant
// qu'on n'a pas dit non ; le dernier choix est gardé sur ce téléphone.
const CLE = 'nidoo.photo.widget'

export function surWidgets(): boolean {
  try {
    return localStorage.getItem(CLE) !== '0'
  } catch {
    return true
  }
}

export function choisirSurWidgets(oui: boolean) {
  try {
    localStorage.setItem(CLE, oui ? '1' : '0')
  } catch {
    /* le choix reviendra à « oui » la prochaine fois */
  }
}
