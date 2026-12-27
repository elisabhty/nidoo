/** `apres`, en gardant les morceaux de `avant` qui n'ont pas changé : après chaque rechargement, la maison entière était faite d'objets
 *  neufs, et tout l'écran se recalculait pour une case cochée (Elisa, 27 déc. : « l'appli est lente en général »). Rend `avant` lui-même
 *  si rien n'a changé. Des données simples seulement (ce que le serveur envoie) ; une liste se suit par ses `id`. */
export function memesObjets<T>(avant: unknown, apres: T): T {
  if (Object.is(avant, apres)) return apres
  if (typeof avant !== 'object' || typeof apres !== 'object' || !avant || !apres) return apres
  if (Array.isArray(apres)) {
    if (!Array.isArray(avant)) return apres
    const cle = (x: unknown) => (x && typeof x === 'object' && 'id' in x ? (x as { id: unknown }).id : undefined)
    const connus = new Map<unknown, unknown>()
    for (const x of avant) { const k = cle(x); if (k !== undefined) connus.set(k, x) }
    const neuf = apres.map((x, i) => { const k = cle(x); return memesObjets(k === undefined ? avant[i] : connus.get(k), x) })
    return (neuf.length === avant.length && neuf.every((x, i) => Object.is(x, avant[i])) ? avant : neuf) as T
  }
  if (Array.isArray(avant) || Object.getPrototypeOf(apres) !== Object.prototype || Object.getPrototypeOf(avant) !== Object.prototype) return apres
  const a = avant as Record<string, unknown>, b = apres as Record<string, unknown>, o: Record<string, unknown> = {}
  const cles = Object.keys(b)
  let pareil = cles.length === Object.keys(a).length
  for (const k of cles) {
    o[k] = memesObjets(a[k], b[k])
    if (!Object.is(o[k], a[k]) || !(k in a)) pareil = false
  }
  return (pareil ? a : o) as T
}
