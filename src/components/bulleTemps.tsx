// La bulle du temps qui reste (Elisa, 25 déc.) : le rond de verre des widgets, sur l'accueil. Le nombre se lit d'un coup
// d'œil, le trait autour se remplit à mesure que le moment approche. Elle se pose, son trait se dessine, un reflet passe ;
// à moins d'une heure, elle respire.
import { Check } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import type { Compte } from '../lib/compteARebours'

/** L'heure qu'il est, remise à jour toutes les 30 s, et dès qu'on revient dans l'appli. */
export function useMaintenant() {
  const [d, setD] = useState(() => new Date())
  useEffect(() => {
    const lire = () => { if (!document.hidden) setD(new Date()) }
    const t = window.setInterval(lire, 30_000)
    document.addEventListener('visibilitychange', lire)
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', lire) }
  }, [])
  return d
}

export function BulleTemps({ c, taille = 46, rang = 0 }: { c: Compte; taille?: number; /** sa place dans la liste : elles se posent l'une après l'autre */ rang?: number }) {
  const n = c.grand.length
  const grand = c.place === 'dessous' ? (n > 2 ? 0.34 : 0.42) : n > 4 ? 0.245 : n > 3 ? 0.3 : 0.34
  return (
    <span className="bulle-temps" data-etat={c.etat} style={{ '--b': `${taille}px`, '--i': rang, '--part': c.part } as CSSProperties}>
      <span className="sr-only">{c.dit}</span>
      <svg viewBox="0 0 100 100" className="bulle-anneau" aria-hidden="true">
        <circle cx="50" cy="50" r="46.5" className="bulle-piste" />
        <circle cx="50" cy="50" r="46.5" pathLength={100} className="bulle-trait" />
      </svg>
      {c.etat === 'fini' ? <Check size={Math.round(taille * 0.42)} strokeWidth={3} className="bulle-chiffre" aria-hidden="true" /> : (
        <span className="bulle-mots" aria-hidden="true">
          {c.place === 'dessus' && <small>{c.petit}</small>}
          {/* le nombre change : le nouveau descend à sa place */}
          <b key={c.grand} className="bulle-chiffre tabular-nums" style={{ fontSize: `calc(var(--cote) * ${grand})` }}>{c.grand}</b>
          {c.place === 'dessous' && <small>{c.petit}</small>}
        </span>
      )}
    </span>
  )
}
