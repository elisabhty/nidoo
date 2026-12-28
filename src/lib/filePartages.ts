// Les liens partagés vers Nidoo, l'un après l'autre (audit du 28 déc.). Il n'y avait qu'une place : un deuxième lien partagé pendant que
// le premier était ouvert le remplaçait, et tout était perdu si l'iPhone fermait l'appli. Ils attendent maintenant leur tour, sur ce
// téléphone, et chacun ne s'en va qu'une fois sa feuille refermée (rangé, ou laissé). Sans React : tests/filePartages.test.mjs.

export type PartageRecu = { id: string; url: string; le: number; /** combien de fois sa feuille s'est ouverte sans se refermer */ vu: number }
/** Au-delà d'un jour, un lien oublié ne surgit plus tout seul. */
const UN_JOUR = 24 * 3600e3
const PLACES = 20
/** Un lien qui fait tomber l'appli à chaque ouverture ne doit pas l'empêcher de s'ouvrir. */
const ESSAIS = 3

const estRecu = (x: unknown): x is PartageRecu => {
  const p = x as PartageRecu | null
  return !!p && typeof p === 'object' && typeof p.id === 'string' && typeof p.url === 'string' && /^https?:\/\//i.test(p.url) && Number.isFinite(p.le) && Number.isFinite(p.vu)
}
/** Ce qui était gardé, sans ce qui est trop vieux, abîmé, ou qui n'a jamais réussi à s'ouvrir. */
export function relire(garde: string | null, maintenant: number): PartageRecu[] {
  try {
    const l: unknown = JSON.parse(garde ?? '[]')
    return Array.isArray(l) ? l.filter(estRecu).filter((p) => maintenant - p.le < UN_JOUR && p.le - maintenant < UN_JOUR && p.vu < ESSAIS).slice(0, PLACES) : []
  } catch {
    return []
  }
}
/** Le même lien, annoncé deux fois (à l'ouverture et au retour) ou partagé deux fois : une seule feuille. */
export function ajouter(l: readonly PartageRecu[], url: string, maintenant: number, id = `${maintenant.toString(36)}${Math.random().toString(36).slice(2, 8)}`): PartageRecu[] {
  if (l.some((p) => p.url === url) || l.length >= PLACES) return l as PartageRecu[]
  return [...l, { id, url, le: maintenant, vu: 0 }]
}
export const retirer = (l: readonly PartageRecu[], id: string): PartageRecu[] => l.filter((p) => p.id !== id)
export const ouvert = (l: readonly PartageRecu[], id: string): PartageRecu[] => l.map((p) => (p.id === id ? { ...p, vu: p.vu + 1 } : p))
