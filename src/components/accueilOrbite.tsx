// L'accueil (Elisa, 1ᵉʳ déc. : « dans l'onboarding, quelque chose comme ça : il y a un haptique et les lettres
// s'écrivent petit à petit ») : la famille et ce qu'elle partage tournent doucement autour de Panda, et la promesse
// s'écrit lettre après lettre, avec un petit tic dans la main à chaque lettre (le premier tour seulement).
import { useEffect, useState, type ReactNode } from 'react'
import { select } from '../lib/haptic'

type Satellite = { tete: string; fond: string } | { picto: string }

/** Trois anneaux : des têtes de la famille (enfants, parents, grands-parents) et ce qu'on fait ensemble. */
const ANNEAUX: { r: number; duree: number; sens: 1 | -1; decale: number; items: Satellite[] }[] = [
  { r: 0.28, duree: 70, sens: 1, decale: 20, items: [{ tete: 'f03', fond: '#FFE1D2' }, { picto: 'gateau' }, { tete: 'gi1', fond: '#DCEBFF' }] },
  { r: 0.44, duree: 96, sens: -1, decale: -35, items: [{ picto: 'photo' }, { tete: 'gf1', fond: '#E9DEFB' }, { picto: 'agenda' }, { tete: 'fi1', fond: '#FFF0C2' }] },
  { r: 0.61, duree: 128, sens: 1, decale: 8, items: [{ tete: 'h02', fond: '#DDF2E4' }, { picto: 'bulle' }, { tete: 'gm1', fond: '#ECE7F2' }, { picto: 'lieu' }, { picto: 'repas' }] },
]

export function Orbite({ children }: { children: ReactNode }) {
  let rang = 0
  return (
    <div className="ob-orbite">
      <div className="ob-orbite-scene" aria-hidden="true">
        {ANNEAUX.map((a, k) => (
          <div
            key={k}
            className="ob-anneau"
            style={{ ['--r' as string]: a.r, animationDuration: `${a.duree}s`, animationDirection: a.sens > 0 ? 'normal' : 'reverse' }}
          >
            {a.items.map((it, j) => {
              const angle = (360 / a.items.length) * j + a.decale
              const delai = 0.25 + rang++ * 0.07
              return (
                <span
                  key={j}
                  className={`ob-satellite ${'tete' in it ? 'ob-satellite-tete' : ''}`}
                  style={{ transform: `rotate(${angle}deg) translateY(calc(var(--S) * ${-a.r})) rotate(${-angle}deg)` }}
                >
                  {/* tourne à l'envers de l'anneau : la tête reste droite */}
                  <span className="ob-satellite-droit" style={{ animationDuration: `${a.duree}s`, animationDirection: a.sens > 0 ? 'reverse' : 'normal' }}>
                    <span className="ob-satellite-pop" style={{ animationDelay: `${delai}s` }}>
                      {'tete' in it ? (
                        <span className="ob-tete" style={{ background: it.fond }}>
                          <img src={`./art/persos/${it.tete}.webp`} alt="" draggable={false} />
                        </span>
                      ) : (
                        <img className="ob-picto" src={`./art/picto-${it.picto}.webp`} alt="" draggable={false} />
                      )}
                    </span>
                  </span>
                </span>
              )
            })}
          </div>
        ))}
      </div>
      {/* Panda au milieu, qu'on peut toujours caresser */}
      <div className="ob-orbite-centre">{children}</div>
    </div>
  )
}

/** La promesse, en deux temps (la fin en violet). Courtes : deux lignes, même sur un petit iPhone. */
const PHRASES: [string, string][] = [
  ['Plus proches,', 'même à distance.'],
  ['Vos souvenirs,', 'au même endroit.'],
  ['Les anniversaires,', 'jamais oubliés.'],
  ['On joue ensemble,', 'même de loin.'],
  ['Bien arrivé ?', 'Tu le sais déjà.'],
]
const texte = (p: number) => `${PHRASES[p][0]} ${PHRASES[p][1]}`

function calme() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/** Le titre qui s'écrit, s'efface et passe à la suivante. Avec Réduire les animations : la première, posée. */
export function TitreEcrit() {
  const [vue, setVue] = useState({ p: 0, k: calme() ? texte(0).length : 0, fini: calme() })

  useEffect(() => {
    if (calme()) return
    let vivant = true
    let t = 0
    let p = 0
    let k = 0
    let tour = 0
    const ecrire = () => {
      if (!vivant) return
      k++
      const c = texte(p)[k - 1]
      // un tic par lettre, le premier tour seulement : ensuite le titre continue, sans vibrer
      if (tour === 0 && c !== ' ') select()
      const fini = k >= texte(p).length
      setVue({ p, k, fini })
      if (!fini) t = window.setTimeout(ecrire, 42 + Math.random() * 46 + (/[,?]/.test(c) ? 190 : 0))
      else t = window.setTimeout(effacer, 2600)
    }
    const effacer = () => {
      if (!vivant) return
      k--
      setVue({ p, k, fini: false })
      if (k > 0) t = window.setTimeout(effacer, 20)
      else {
        p = (p + 1) % PHRASES.length
        if (p === 0) tour++
        t = window.setTimeout(ecrire, 360)
      }
    }
    t = window.setTimeout(ecrire, 700)
    return () => {
      vivant = false
      window.clearTimeout(t)
    }
  }, [])

  const [debut, accent] = PHRASES[vue.p]
  const l1 = debut.slice(0, vue.k)
  const l2 = vue.k > debut.length + 1 ? accent.slice(0, vue.k - debut.length - 1) : ''
  const surL2 = vue.k > debut.length
  const curseur = <i className={`ob-curseur ${vue.fini ? 'clignote' : ''}`} />
  return (
    <h1 className="ob-titre ob-accueil-titre ob-titre-ecrit outline-none" aria-label={`${PHRASES[0][0]} ${PHRASES[0][1]}`}>
      <span aria-hidden="true" className="ob-ligne">
        {l1}
        {!surL2 && curseur}
      </span>
      <span aria-hidden="true" className="ob-ligne ob-ligne-accent">
        {l2}
        {surL2 && curseur}
      </span>
    </h1>
  )
}
