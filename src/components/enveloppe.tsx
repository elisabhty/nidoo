// L'invitation, une vraie enveloppe de feutrine (Elisa, 22 déc. : « améliorer les pages […] pour que ce soit immersif
// intelligent »). C'est la même des deux côtés : celui qui crée y glisse sa maison, la cachette et l'envoie dans le ciel ;
// celui qui la reçoit brise le sceau, et la maison en sort. Images en calques : scripts/enveloppe.py.
import { useEffect, useRef, type ReactNode } from 'react'
import { Avatar } from './ui'
import './enveloppe.css'

const calque = (nom: string) => `./art/accueil/pli/${nom}.webp`
export const CALQUES_PLI = ['dos', 'rabat-leve', 'poche', 'rabat', 'sceau'].map(calque)

/** scellee : fermée ; sortie : la maison en est sortie ; dedans : la maison dépasse, prête à partir ; partie : cachetée, puis
 *  envolée ; posee : la maison seule, l'enveloppe est en route. */
export type EtatPli = 'scellee' | 'sortie' | 'dedans' | 'partie' | 'posee'

export function Enveloppe({ etat, direct, rentre, lueur = 0, cherche, secoue = 0, personnes = 0, proches = [], expiree = false, onSceau, sceauDit = 'Ouvrir mon invitation', children }: {
  etat: EtatPli
  /** déjà dans cet état en arrivant (on revient sur la page) : pas de mouvement */ direct?: boolean
  /** la maison était dehors : elle rentre dans l'enveloppe (sinon l'enveloppe arrive avec elle dedans) */ rentre?: boolean
  /** de 0 à 1 : le code s'écrit, le sceau se réveille */ lueur?: number
  /** on vérifie : elle frémit */ cherche?: boolean
  /** change à chaque code refusé : elle fait non */ secoue?: number
  /** un cœur doré par personne qui attend dans la maison */ personnes?: number
  /** les personnages de ceux que la maison montre (Elisa, 25 déc.) : ils prennent la place des premiers cœurs */ proches?: { avatar: string; color: string }[]
  /** le code a plus de 7 jours : une petite horloge posée devant (Elisa, 25 déc.) */ expiree?: boolean
  onSceau?: () => void; sceauDit?: string
  /** la maison (IleNid) */ children?: ReactNode
}) {
  const racine = useRef<HTMLDivElement>(null)
  // « non » de la tête, à chaque refus
  useEffect(() => {
    if (!secoue || !racine.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    racine.current.animate([{ transform: 'none' }, { transform: 'translateX(-11px) rotate(-2.6deg)' }, { transform: 'translateX(10px) rotate(2.4deg)' }, { transform: 'translateX(-7px) rotate(-1.5deg)' }, { transform: 'translateX(4px) rotate(.8deg)' }, { transform: 'none' }], { duration: 520, easing: 'ease-in-out' })
  }, [secoue])
  const n = Math.min(personnes, 9)
  return (
    <div ref={racine} className="env" data-etat={etat} data-direct={direct || undefined} data-rentre={rentre || undefined} data-cherche={cherche || undefined} data-expiree={expiree || undefined} style={{ '--lueur': lueur } as React.CSSProperties}>
      <div className="env-flotte">
        <i className="env-halo" aria-hidden="true" />
        <span className="env-pli env-arriere" aria-hidden="true">
          <img className="env-leve" src={calque('rabat-leve')} alt="" draggable={false} />
          <img src={calque('dos')} alt="" draggable={false} />
        </span>
        <i className="env-lumiere" aria-hidden="true" />
        <div className="env-maison" {...(etat === 'scellee' || etat === 'partie' || etat === 'dedans' ? { inert: '' } : {})}>
          {children}
          {n > 0 && <span className="env-coeurs" aria-hidden="true">
            {Array.from({ length: n }, (_, i) => {
              const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * Math.min(150, (proches.length ? 50 : 44) * (n - 1))
              return proches[i]
                ? <i key={i} data-proche="" style={{ '--a': `${a}deg`, '--i': i } as React.CSSProperties}><b><Avatar m={proches[i]} size={46} /></b></i>
                : <i key={i} style={{ '--a': `${a}deg`, '--i': i } as React.CSSProperties}><img src={`./art/accueil/coeur-or-${(i % 2) + 1}.webp`} alt="" draggable={false} /></i>
            })}
          </span>}
        </div>
        <span className="env-pli env-avant" aria-hidden="true">
          <img src={calque('poche')} alt="" draggable={false} />
          <img className="env-rabat" src={calque('rabat')} alt="" draggable={false} />
          <img className="env-sceau" src={calque('sceau')} alt="" draggable={false} />
        </span>
        {expiree && <img className="env-horloge" src="./art/accueil/horloge.webp" alt="" draggable={false} />}
        {etat === 'scellee' && onSceau && <button type="button" data-calme className="env-touche" aria-label={sceauDit} onClick={onSceau} />}
        <span className="env-trainee" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ '--i': i } as React.CSSProperties} />)}</span>
      </div>
    </div>
  )
}
