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

// Un raccourci de saisie ne doit jamais retomber sur le budget de la maison
// lorsqu'une enveloppe privée a disparu, a été rangée ou n'est plus accessible.
export function cibleBudgetWidget(
  demande: { budget?: string | null; noter?: string },
  etat: { autres?: readonly { id: string; range?: unknown }[] } | null,
  actuel: string | null, verifie: boolean,
) {
  if (!etat) return 'attente'
  const id = demande.budget
  if (id === undefined) return demande.noter ? 'indisponible' : 'pret'
  if (id !== null) {
    const env = etat.autres?.find(x => x.id === id)
    if (!env || (env.range && demande.noter)) return verifie ? 'indisponible' : 'relire'
  }
  return actuel === id ? 'pret' : 'changer'
}

// Une rafale de changements partage une lecture. Si un autre arrive pendant
// la requête, il faut une dernière lecture, même si la première a échoué.
export function lecturesWidgets(lire: () => Promise<void>, delai = 350) {
  let attente: ReturnType<typeof setTimeout> | undefined
  let enCours = false, encore = false
  function demander() {
    if (enCours) { encore = true; return }
    if (attente !== undefined) return
    attente = setTimeout(async () => {
      attente = undefined
      enCours = true
      try { await lire() } catch { /* nouvel essai au retour du réseau */ }
      finally {
        enCours = false
        if (encore) { encore = false; demander() }
      }
    }, delai)
  }
  return demander
}
