import { memo, useEffect } from 'react'
import { emojiDe, iconeDe, iconeDuRayon, RAYONS, rayonDe } from '../lib/courses'

/** L'icône d'un article de courses : en feutrine quand on en a une (public/art/courses), sinon son emoji. */
/** `tout` : dessinée avec sa ligne, pas un instant après (une liste qui arrive toute prête). */
export const IconeArticle = memo(function IconeArticle({ nom, taille = 28, className = '', tout = false }: { nom: string; taille?: number; className?: string; tout?: boolean }) {
  const f = iconeDe(nom)
  if (f) return <img src={`./art/courses/${f}.webp`} alt="" width={taille} height={taille} draggable={false} decoding={tout ? 'sync' : 'async'} className={`pointer-events-none shrink-0 select-none object-contain ${className}`} style={{ width: taille, height: taille }} />
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center leading-none ${className}`} style={{ width: taille, height: taille, fontSize: Math.round(taille * 0.78) }}>
      {emojiDe(nom)}
    </span>
  )
})

const pretes = new Map<string, HTMLImageElement>()
/** Les images d'articles qu'on va montrer (et celles de leurs rayons), chargées d'avance : la liste de courses s'ouvre avec
 *  toutes les siennes (Elisa, 27 déc. : elles arrivaient une à une, sur des pastilles vides). */
export function useIconesPretes(noms: readonly string[], /** et celles de tous les rayons */ rayons = false) {
  const cle = noms.join('|')
  useEffect(() => {
    if (!cle && !rayons) return
    const t = window.setTimeout(() => {
      for (const f of new Set([...noms.flatMap((n) => [iconeDe(n), iconeDuRayon(rayonDe(n).key)]), ...(rayons ? RAYONS.map((r) => iconeDuRayon(r.key)) : [])])) {
        if (!f || pretes.has(f)) continue
        const im = new Image()
        im.src = `./art/courses/${f}.webp`
        pretes.set(f, im)
        im.decode?.().catch(() => undefined)
      }
    }, 120)
    return () => window.clearTimeout(t)
  }, [cle]) // eslint-disable-line react-hooks/exhaustive-deps
}
