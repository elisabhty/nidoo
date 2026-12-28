// Les écritures partagent un même dossier iOS. Une purge doit passer après
// l'écriture déjà partie, et avant les images de la prochaine connexion.
export function fileWidgets() {
  let fin = Promise.resolve()
  return function deposer<T>(actif: () => boolean, action: () => Promise<T>): Promise<T | undefined> {
    const t = fin.then(() => actif() ? action() : undefined)
    fin = t.then(() => undefined, () => undefined)
    return t
  }
}

// Le pont peut annoncer une ouverture et la rendre aussi par depart().
// Une lecture lancée avant un nouveau toucher ne doit pas revenir par-dessus.
export function ouverturesWidgets(ouvrir: (chemin: string) => void, lire: () => Promise<{ chemin?: string }>, maintenant = Date.now) {
  let revision = 0
  let dernier = ''
  let le = -Infinity
  function recevoir(chemin: string) {
    revision++
    const t = maintenant()
    if (chemin === dernier && t >= le && t - le < 800) return
    dernier = chemin
    le = t
    ouvrir(chemin)
  }
  async function relire(secours?: string | null, annonce?: string) {
    const avant = revision
    const d = await lire().catch(() => null)
    if (avant !== revision) return
    const chemin = d?.chemin || (avant === 0 && secours)
    if (chemin && chemin !== annonce) recevoir(chemin)
  }
  return { recevoir, relire }
}

export function imagesManquantes(noms: ReadonlySet<string> | null, id: string, coucou = false) {
  if (!noms) return false
  return coucou ? !noms.has('coucou-' + id) || !noms.has('main-' + id)
    : !noms.has(id) || !noms.has('pied-' + id)
}

// C'est le jour du téléphone, même avant minuit UTC ou en voyage.
export const jourWidget = (d: Date, zone: string) => [zone, d.getFullYear(), d.getMonth() + 1, d.getDate()].join('|')

export function prochainJour(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 3).getTime() - d.getTime()
}
