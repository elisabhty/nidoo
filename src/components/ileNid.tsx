// La maison choisie sur son île, dans le ciel du film « Découvrir mon nid » : le choix du décor, son nom, « On prépare
// ta maison », la bienvenue et l'attente montrent la même scène. L'herbe est dessinée d'après celle du film
// (public/art/accueil/ile.webp), les deux cœurs dorés viennent de lui.
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useFeuilletage } from '../screens/useFeuilletage'
import { HOUSES } from '../lib/data'
import { coeurs } from '../lib/fete'
import { select, success, tap } from '../lib/haptic'
import { lookOf } from '../lib/look'
import { jouer, sonCompagnon } from '../lib/sons'
import type { HouseType } from '../lib/types'
import { Character } from './Character'
import { CompagnonAnime } from './clipCompagnon'

export function IleNid({ type, choisir, children }: {
  type: HouseType
  /** on peut changer de décor : en glissant le doigt, ou avec les flèches */ choisir?: (t: HouseType) => void
  children?: ReactNode
}) {
  const [sens, orienter] = useState(0)
  const index = HOUSES.findIndex((h) => h.key === type)
  const defiler = (pas: number) => {
    if (!choisir) return
    select()
    jouer('choix', 0.42)
    orienter(pas)
    choisir(HOUSES[(index + pas + HOUSES.length) % HOUSES.length].key)
  }
  const { geste, clavier } = useFeuilletage(defiler)
  return (
    <div className="ile" data-decor={type} {...(choisir ? { ...geste, onKeyDown: clavier } : {})}>
      <div className="ile-flotte">
        <span className="ile-halo" aria-hidden="true" />
        <img className="ile-ballon" src="./art/deco-montgolfiere.webp" alt="" draggable={false} />
        <img className="ile-terre" src="./art/accueil/ile.webp" alt="" draggable={false} />
        <img className="ile-arbre" src="./art/deco-arbre.webp" alt="" draggable={false} />
        <div key={type} className="ile-maison" data-sens={sens || undefined}>
          {type !== 'appartement' && <span className="ile-fumee" aria-hidden="true"><i /><i /><i /></span>}
          <img src={`./art/maison-${type}.webp`} alt="" draggable={false} />
        </div>
        <img className="ile-fleurs" src="./art/deco-fleurs.webp" alt="" draggable={false} />
        <img className="ile-coeur" style={{ left: '4%', top: '17%' }} src="./art/accueil/coeur-or-1.webp" alt="" draggable={false} />
        <img className="ile-coeur" style={{ right: '3%', top: '34%', '--r': '-2s' } as React.CSSProperties} src="./art/accueil/coeur-or-2.webp" alt="" draggable={false} />
        <div className="ile-devant">{children}</div>
      </div>
      {choisir && <>
        <button type="button" className="pc-rond ile-fleche" aria-label="Décor précédent" onClick={() => defiler(-1)}><ChevronLeft aria-hidden="true" /></button>
        <button type="button" className="pc-rond ile-fleche" aria-label="Décor suivant" onClick={() => defiler(1)}><ChevronRight aria-hidden="true" /></button>
      </>}
    </div>
  )
}

/** Le nom du décor et sa place dans la série, sous l'île. */
export function NomDecor({ type }: { type: HouseType }) {
  const index = HOUSES.findIndex((h) => h.key === type)
  return (
    <div className="pc-decor" aria-live="polite" aria-atomic="true">
      <span key={type} className="anim-fondu">{HOUSES[index].label}<span className="sr-only">, {index + 1} sur {HOUSES.length}</span></span>
      <span className="pc-points" aria-hidden="true">{HOUSES.map((h) => <i key={h.key} className={h.key === type ? 'actif' : ''} />)}</span>
    </div>
  )
}

/** Mochi devant la porte, la clé à la main. */
export function MochiALaCle() {
  const [coucou, saluer] = useState(0)
  return (
    <button type="button" className="ile-mochi" aria-label="Faire un câlin à Mochi" onClick={(e) => {
      tap()
      jouer('geste-calin', 0.6)
      coeurs(e.currentTarget, 7)
      saluer((n) => n + 1)
    }}>
      <img key={coucou} className={coucou ? 'panda-saute' : undefined} src="./art/accueil/panda-cle.webp" alt="" draggable={false} />
    </button>
  )
}

/** Moi devant la maison. */
export const Habitant = ({ avatar }: { avatar: string }) => <span className="ile-habitant"><Character look={lookOf(avatar)} pose="calin" className="w-full" /></span>

/** Le compagnon : il arrive en trottinant, tout content (Elisa, 12 déc. : « il faut qu'après il y ait une animation quand
 *  il arrive dans la maison, qu'il est content »). Caressé, il rejoue sa joie. `arrive` : il le dit. */
export function CompagnonIci({ espece, nom, arrive = false }: { espece: string; nom: string; arrive?: boolean }) {
  const lui = useRef<HTMLButtonElement>(null)
  const [joue, setJoue] = useState(0)
  const [bulle, setBulle] = useState(false)
  useEffect(() => {
    if (!arrive) return
    const calme = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const la = window.setTimeout(() => {
      success()
      jouer(sonCompagnon(espece))
      if (lui.current) coeurs(lui.current, 8)
      setJoue(1)
      setBulle(true)
    }, calme ? 200 : 1250)
    const fin = window.setTimeout(() => setBulle(false), calme ? 3200 : 5200)
    return () => (window.clearTimeout(la), window.clearTimeout(fin))
  }, [arrive]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button ref={lui} type="button" data-calme className="ile-animal" data-arrive={arrive || undefined} aria-label={`Caresser ${nom}`} onClick={(e) => {
      tap()
      coeurs(e.currentTarget, 5)
      jouer(sonCompagnon(espece), 0.65)
      setJoue((j) => j + 1)
    }}>
      {bulle && <span className="ile-mot" role="status">{nom} est chez lui !</span>}
      <CompagnonAnime espece={espece} joue={joue} className="relative" />
    </button>
  )
}

/** « Chez les Blanchart » se suffit : « Bienvenue chez Chez les Blanchart » bégayait. */
export const ditChez = (nom: string) => /^chez\b/i.test(nom.trim())

/** La plaque de bois de la porte. */
export function Plaque({ nom, actif = false, onClick }: { nom: string; actif?: boolean; onClick?: () => void }) {
  const net = nom.trim()
  const dedans = <>
    <small>{ditChez(net) ? 'Bienvenue' : 'Bienvenue chez'}</small>
    <b key={net.length} data-vide={!net || undefined}>{net || 'Votre nid'}</b>
  </>
  return (
    <span className="ile-plaque">
      {onClick
        ? <button type="button" tabIndex={-1} aria-hidden="true" className="plaque" data-actif={actif || undefined} onClick={onClick}>{dedans}</button>
        : <span className="plaque">{dedans}</span>}
    </span>
  )
}
