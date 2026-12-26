// La page arrive d'un coup, déjà finie (Elisa, 26 déc., en ouvrant le lien sur son iPhone : « ça a mis une seconde à prendre sa
// vraie forme »). Le texte s'écrivait d'abord avec une police provisoire, puis Mochi arrivait, puis le titre changeait de largeur.
// Ici, le premier écran se prépare caché, sous les trois points qui patientent (les mêmes que dans partage.html et enfant.html,
// avant que la page soit chargée) ; il se montre quand ses deux polices et ses images sont là. Jamais plus de deux secondes et
// demie : sur un réseau lent, mieux vaut une page à peu près juste qu'une page qui n'arrive pas.
import { useEffect, useRef, useState, type ReactNode } from 'react'

const POLICES = ['800 27px "Bricolage Grotesque Variable"', '500 17px "Plus Jakarta Sans Variable"']
export function Pret({ ensuite = [], children }: { /** les images des écrans d'après, demandées une fois celui-ci montré */ ensuite?: string[]; children: ReactNode }) {
  const boite = useRef<HTMLDivElement>(null)
  const [pret, setPret] = useState(false)
  // le fondu ne sert qu'à la première apparition : ensuite, chaque écran a ses propres passages
  const [entre, setEntre] = useState(true)
  useEffect(() => {
    if (pret) return
    let polices = false, contenu = 0, f = 0
    Promise.all(POLICES.map((p) => document.fonts.load(p, 'Aé’'))).then(() => { polices = true }, () => { polices = true })
    const voir = () => {
      const b = boite.current
      // les points d'attente de la page : sa réponse n'est pas encore là
      if (b && !b.querySelector('.pe-charge')) {
        contenu ||= performance.now()
        if ((polices && [...b.querySelectorAll('img')].every((i) => i.complete)) || performance.now() - contenu > 2500) return setPret(true)
      }
      f = requestAnimationFrame(voir)
    }
    f = requestAnimationFrame(voir)
    return () => cancelAnimationFrame(f)
  }, [pret])
  useEffect(() => {
    if (!pret) return
    for (const n of ensuite) new Image().src = n
    const t = window.setTimeout(() => setEntre(false), 400)
    return () => window.clearTimeout(t)
  }, [pret]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="pe-pret" data-pret={pret ? (entre ? 'entre' : 'la') : undefined}>
      <div ref={boite}>{children}</div>
      {!pret && <div className="pe pe-ciel pe-patiente"><img className="pe-logo" src="./enfant-logo.svg" alt="Nidoo" /><div className="pe-charge" role="status" aria-label="La page s’ouvre"><i /><i /><i /></div></div>}
    </div>
  )
}
