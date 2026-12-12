// L'accueil (Elisa, 1ᵉʳ déc. : « dans l'onboarding, quelque chose comme ça : il y a un haptique et les lettres
// s'écrivent petit à petit ») : la famille et ce qu'elle partage tournent doucement autour de Panda, et la promesse
// s'écrit lettre après lettre, avec un petit tic dans la main à chaque lettre (le premier tour seulement).
import { useEffect, useState, type ReactNode } from 'react'
import { select } from '../lib/haptic'

type Satellite = { visage: string } | { picto: string }

/** Trois anneaux : les visages de la famille (enfants, parents, grands-parents ; Elisa, 9 déc. : « remplacer les
 *  personnages par ceux en réf. 1 » : en photo, un point vert et une réaction chacun) et ce qu'on fait ensemble. */
const ANNEAUX: { r: number; duree: number; sens: 1 | -1; decale: number; items: Satellite[] }[] = [
  { r: 0.28, duree: 70, sens: 1, decale: 20, items: [{ visage: 'blonde' }, { picto: 'gateau' }, { visage: 'garcon' }, { visage: 'couple' }] },
  // les applaudissements, le petit mot et l'autocollant : en feutrine, générés avec ElevenLabs (Seedream 5.5, 9 déc.)
  { r: 0.44, duree: 96, sens: -1, decale: -35, items: [{ picto: 'photo' }, { visage: 'cafe' }, { picto: 'bravo' }, { visage: 'noel' }, { picto: 'agenda' }, { picto: 'sticker' }] },
  { r: 0.61, duree: 128, sens: 1, decale: 8, items: [{ visage: 'famille' }, { picto: 'message' }, { visage: 'selfie' }, { visage: 'maman-bebe' }, { picto: 'lieu' }, { visage: 'etudiante' }, { visage: 'grimaces' }, { picto: 'repas' }, { visage: 'teletravail' }] },
]
// « Mettre plus de photos » (Elisa, 9 déc.) : ses trois souvenirs aussi, en ronds, avec un autocollant en feutrine
// « Encore plus » : les photos de familles choisies le 6 déc. reviennent aussi, en ronds
export const VISAGES = ['blonde', 'garcon', 'famille', 'maman-bebe', 'couple', 'noel', 'grimaces', 'cafe', 'selfie', 'etudiante', 'teletravail']

/** Le monde connecté (Elisa, 9 déc.) : quelques étoiles qui scintillent autour (x %, y %, délai, couleur). */
const ETOILES: [number, number, number, string][] = [[9, 16, 0, '#B9A6F0'], [86, 11, 0.8, '#F3B98B'], [93, 47, 1.5, '#B9A6F0'], [6, 58, 2.2, '#F3B98B'], [82, 86, 0.4, '#C8B8F5'], [17, 88, 1.8, '#B9A6F0'], [57, 5, 1.1, '#F3B98B']]

// Deux cercles laissent de la place à la photo au centre sans couper les visages aux bords.
const CERCLES_PHOTOS: typeof ANNEAUX = [
  { ...ANNEAUX[1], r: 0.28, decale: -16 },
  { ...ANNEAUX[2], r: 0.425, items: [...ANNEAUX[0].items, ...ANNEAUX[2].items] },
]

export function Orbite({ children, photos = false }: { children: ReactNode; photos?: boolean }) {
  let rang = 0
  let fil = 0
  return (
    <div className="ob-orbite">
      <div className="ob-orbite-scene" aria-hidden="true">
        {ETOILES.map(([x, y, d, c], i) => (
          <span key={i} className="ob-etoile" style={{ left: `${x}%`, top: `${y}%`, color: c, animationDelay: `${d}s`, fontSize: i % 2 ? 11 : 15 }}>✦</span>
        ))}
        {(photos ? CERCLES_PHOTOS : ANNEAUX).map((a, k) => (
          <div
            key={k}
            className="ob-anneau"
            style={{ ['--r' as string]: a.r, animationDuration: `${a.duree}s`, animationDirection: a.sens > 0 ? 'normal' : 'reverse' }}
          >
            {/* les fils : chaque proche est relié à Panda, et de petits points de lumière y circulent (un message, une
                photo qui arrive) ; ils tournent avec l'anneau */}
            {a.items.map((it, j) => {
              if (!('visage' in it)) return null
              const angle = (360 / a.items.length) * j + a.decale
              const n = fil++
              return (
                <i key={`fil${j}`} className="ob-fil" style={{ transform: `rotate(${angle - 90}deg)` }}>
                  <b className="ob-fil-point" style={{ animationDelay: `${1.2 + n * 0.85}s`, background: n % 2 ? '#F3A36B' : '#7B5BE0' }} />
                </i>
              )
            })}
            {a.items.map((it, j) => {
              const angle = (360 / a.items.length) * j + a.decale
              const delai = photos ? rang++ * 0.035 : 0.25 + rang++ * 0.07
              return (
                <span
                  key={j}
                  className={`ob-satellite ${'visage' in it ? 'ob-satellite-tete' : ''}`}
                  style={{ transform: `rotate(${angle}deg) translateY(calc(var(--S) * ${-a.r})) rotate(${-angle}deg)` }}
                >
                  {/* tourne à l'envers de l'anneau : la tête reste droite */}
                  <span className="ob-satellite-droit" style={{ animationDuration: `${a.duree}s`, animationDirection: a.sens > 0 ? 'reverse' : 'normal' }}>
                    <span className="ob-satellite-pop" style={{ animationDelay: `${delai}s` }}>
                      {'visage' in it ? (
                        <img className="ob-visage" src={`./art/visages/${it.visage}.webp`} alt="" draggable={false} />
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
  ['Vos souvenirs,', 'au même endroit.'],
  ['Plus proches,', 'même à distance.'],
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
    <h1 className="ob-titre ob-accueil-titre ob-titre-ecrit outline-hidden" aria-label={`${PHRASES[0][0]} ${PHRASES[0][1]}`}>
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
