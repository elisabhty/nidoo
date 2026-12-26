// Le nom d'un événement tel qu'on l'écrit partout (calendriers, PDF, fiches). Rien d'autre ici : se lit aussi hors de l'appli.
import type { FamEvent } from './types'

/** Le prénom fêté, sans un « Anniversaire de » déjà tapé dans le nom. */
export const prenomFete = (titre: string) => titre.replace(/^\s*anniversaire\s+(de\s+|d['’]\s*)/i, '').trim() || titre
/** « Anniversaire de Léa », « Anniversaire d’Elisa » ; les autres événements gardent leur nom. */
export const titreCalendrier = (e: Pick<FamEvent, 'kind' | 'title'>) => {
  if (e.kind !== 'anniversaire') return e.title
  const p = prenomFete(e.title)
  return /^[aeiouyàâéèêëîïôûü]/i.test(p) ? `Anniversaire d’${p}` : `Anniversaire de ${p}`
}
