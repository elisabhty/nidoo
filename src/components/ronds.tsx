// Les gestes en ronds (Elisa, 29 déc. : « je préfère les 3 ronds… la même chose partout, dans la même DA ») : ce qu'on peut faire
// d'une chose (un lien, une dépense, un repas, un événement), côte à côte, une image dans un rond et son mot dessous. Un seul rond
// plein : ce qu'on fait le plus souvent. Supprimer est toujours le dernier, en rouge pâle, et demande encore avant.
// Sans le magasin de la maison : la page de l'autre parent (enfant.html) s'en sert aussi.
import { useEffect, useRef, useState } from 'react'
import { Check, LoaderCircle, type LucideIcon } from 'lucide-react'
import { success, tap } from '../lib/haptic'
import './ronds.css'

export type GesteRond = {
  icone: LucideIcon
  /** quand son mot peut changer sous le doigt */ cle?: string
  /** le mot sous le rond */ mot: string
  /** ce que dit VoiceOver, quand le mot seul ne suffit pas (« Modifier la dépense ») */ dit?: string
  onClick: () => unknown
  genre?: 'plein' | 'doux' | 'gris' | 'retirer'
  /** une question avant ; non : il ne se passe rien */ avant?: () => Promise<boolean>
  /** ce qui remplace le mot un instant, quand c'est fait (« Lien prêt ») */ fait?: string
  /** il reste à le toucher : un petit battement */ appel?: boolean
  desactive?: boolean
}

function Rond({ g }: { g: GesteRond }) {
  const [etat, setEtat] = useState<'attend' | 'fait' | null>(null)
  const la = useRef(true), minuterie = useRef(0)
  useEffect(() => { la.current = true; return () => { la.current = false; window.clearTimeout(minuterie.current) } }, [])
  const toucher = async () => {
    if (etat) return
    tap()
    if (g.avant && !(await g.avant())) return
    const p = g.onClick()
    if (!g.fait || !(p instanceof Promise)) return
    setEtat('attend')
    const [oui] = await Promise.all([p.then((x) => x !== false, () => false), new Promise((ok) => window.setTimeout(ok, 520))])
    if (!la.current) return
    if (!oui) return setEtat(null)
    success(); setEtat('fait')
    minuterie.current = window.setTimeout(() => setEtat(null), 2300)
  }
  const I = g.icone
  return (
    <button type="button" className="rond-geste presse" data-genre={g.genre ?? 'doux'} data-appel={g.appel || undefined} disabled={g.desactive || etat === 'attend'} aria-busy={etat === 'attend' || undefined} aria-label={etat ? undefined : g.dit} onClick={() => void toucher()}>
      <span className="rond-geste-image" aria-hidden="true">
        {etat === 'attend' ? <LoaderCircle size={22} strokeWidth={2.6} className="animate-spin" /> : etat === 'fait' ? <Check key="fait" size={23} strokeWidth={3.2} className="anim-pop" /> : <I size={22} strokeWidth={2.3} />}
      </span>
      <span className="rond-geste-mot" role={etat === 'fait' ? 'status' : undefined}>{etat === 'fait' ? g.fait : g.mot}</span>
    </button>
  )
}

export function Ronds({ gestes, className = '', vert, serre }: { gestes: (GesteRond | false | null | undefined | '')[]; className?: string; /** plus petits, à droite de ce qu'ils changent, sur la même ligne (Elisa, 29 déc.) ; dessous quand la place manque */ serre?: boolean; /** chez l'autre parent, sur la page du lien */ vert?: boolean }) {
  const l = gestes.filter((g): g is GesteRond => !!g)
  if (!l.length) return null
  return <div className={`ronds-gestes ${className}`} data-n={l.length} data-vert={vert || undefined} data-serre={serre || undefined}>{l.map((g, i) => <Rond key={g.cle ?? g.mot + i} g={g} />)}</div>
}
