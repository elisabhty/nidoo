import { useEffect, type CSSProperties } from 'react'
import { animationsCalmes } from '../lib/fete'
import { cran } from '../lib/haptic'
import { motDeSerie, type GenreSerie } from '../lib/series'

// Les victoires d'affilée (Elisa, 27 déc. : « mets des icônes, genre des flammes, des animations, en disant 2 fois de suite,
// 3 fois de suite, incroyable ») : une flamme s'allume sur la carte de fin dès la deuxième, et grandit à chaque fois. Elle
// reste, toute petite, à côté du prénom pendant la partie suivante : on sait ce qu'on défend, ou ce qu'il faut éteindre.

/** Une flamme dessinée dans le style BD des jeux ; elle danse (le contour, et le cœur un peu en décalé). */
export function Flamme({ taille = 28, n = 2 }: { taille?: number; n?: number }) {
  return (
    <svg className="flamme" data-n={Math.min(5, n)} width={taille * 0.9} height={taille} viewBox="0 0 32 36" aria-hidden="true">
      <path className="flamme-dehors" d="M16 2C17 8 25 11 27 19C29 28 23 34 16 34C9 34 3.5 28.5 5 20.5C5.8 16 9 14 9.5 9.5C12 11 13 13 13.2 15C15.5 12 16.5 7 16 2Z" strokeWidth="2.6" strokeLinejoin="round" />
      <path className="flamme-dedans" d="M16.2 17C17 21 21.5 22.5 21.5 27C21.5 30.5 19 32 16 32C13 32 10.5 30.2 10.5 27C10.5 24 12.5 23 13 20.5C14.2 21.3 14.8 22.2 15 23C16 21.5 16.4 19.5 16.2 17Z" />
    </svg>
  )
}

const BRAISES = [[8, 0, -9], [30, 0.5, 6], [54, 0.22, -5], [74, 0.78, 8], [92, 0.4, -7], [42, 1.05, 10]] as const

/** L'étiquette tamponnée, la flamme devant. Des braises s'envolent à partir de trois. Où : à cheval sur le haut d'une carte de fin,
 *  ou dans la page (`place`) ; `doux` : hors du style BD, sans contour noir. */
export function Serie({ n, genre = 'gagne', place = 'haut', doux = false }: { n: number; genre?: GenreSerie; place?: 'haut' | 'page'; doux?: boolean }) {
  useEffect(() => {
    if (animationsCalmes()) return
    // le coup de tampon, sous le doigt
    const t = window.setTimeout(cran, 720)
    return () => window.clearTimeout(t)
  }, [n])
  const force = Math.min(5, n)
  return (
    <div className="serie" data-n={force} data-place={place} data-doux={doux || undefined}>
      {n >= 3 && BRAISES.slice(0, force * 2 - 3).map(([x, d, dx]) => <i key={x} className="serie-braise" aria-hidden="true" style={{ left: `${x}%`, animationDelay: `${0.9 + d}s`, '--dx': `${dx}px` } as CSSProperties} />)}
      <Flamme taille={24 + force * 5} n={n} />
      <span>{motDeSerie(n, genre)}</span>
    </div>
  )
}

/** Pendant la partie ou la manche suivante : à côté du prénom de celui qui est sur sa lancée, ou en haut du jeu. */
export function SeriePetite({ n, doux = false }: { n: number; doux?: boolean }) {
  if (n < 2) return null
  return (
    <span className="serie-petite" data-doux={doux || undefined} role="img" aria-label={`${n} fois de suite`}>
      <Flamme taille={19} n={n} />
      <b aria-hidden="true">{n}</b>
    </span>
  )
}
