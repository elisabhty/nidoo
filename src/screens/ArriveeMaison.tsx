// Ma demande est acceptée (Elisa, 25 déc. : « faire évoluer la même maison tout au long du parcours […] une vraie petite
// histoire à l'arrivée dans une famille Nidoo »). La maison devant laquelle on attendait, la même : Mochi tourne la clé, elle
// s'allume, la porte s'ouvre, les proches et l'animal sortent un par un, et on entre par cette porte-là dans la vraie maison.
// Avant, un petit film montrait une autre maison. Toucher l'écran passe à la suite : personne n'est retenu.
import { Check, House } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Character } from '../components/Character'
import { CompagnonIci, Habitant, IleNid, MochiDevant, preparerLaPorte, surLIle } from '../components/ileNid'
import { Parcours } from '../components/parcours'
import '../components/enveloppe.css'
import '../components/scene.css'
import { placesAccueil, quiAttendait } from '../lib/arrivee'
import { animationsCalmes, coeurs, confettisDoux } from '../lib/fete'
import { choc, cran, success, tap } from '../lib/haptic'
import { encodeLook, lookOf } from '../lib/look'
import { PORTES } from '../lib/maisonPorte'
import { jouer, note } from '../lib/sons'
import type { HouseType, Member } from '../lib/types'
import { familyLabel } from '../lib/util'
import './arriveeMaison.css'

/** 0 : acceptée ; 1 : la clé tourne ; 2 : la maison s'allume ; 3 : la porte s'ouvre ; 4 : tout le monde est là. */
type Phase = 0 | 1 | 2 | 3 | 4
const DEBUTS = [1500, 3700, 4900] // les phases 1, 2 et 3
const SORTIE = 620 // un proche toutes les…
/** Le temps de passer la porte (arriveeMaison.css). */
const ENTREE_MS = 1050
const MAX = 5

export default function ArriveeMaison({ prenom, maison, type, moi, proches, compagnon, onOuvre, onEntrer }: {
  prenom: string; maison: string; type: HouseType; moi: Member
  /** ceux qui m'attendaient, sans moi */ proches: Member[]
  compagnon: { espece: string; nom: string } | null
  /** la porte est passée : la maison peut s'animer dessous */ onOuvre: () => void
  onEntrer: () => void
}) {
  const racine = useRef<HTMLDivElement>(null)
  const [calme] = useState(animationsCalmes)
  const [phase, setPhase] = useState<Phase>(calme ? 4 : 0)
  // ceux qui sont sortis, et celui dont on dit le nom
  const gens = proches.slice(0, MAX)
  const total = gens.length + (compagnon ? 1 : 0)
  const [sortis, setSortis] = useState(calme ? total : 0)
  const [nomme, setNomme] = useState<number | null>(null)
  const [part, setPart] = useState(false)
  const parti = useRef(false)

  useEffect(() => { preparerLaPorte(type) }, [type])
  useEffect(() => {
    success()
    if (calme) return
    const t = DEBUTS.map((d, i) => window.setTimeout(() => setPhase((p) => Math.max(p, i + 1) as Phase), d))
    return () => t.forEach((x) => window.clearTimeout(x))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (calme || !phase) return
    const t: number[] = []
    const dans = (ms: number, f: () => void) => t.push(window.setTimeout(f, ms))
    if (phase === 1) {
      // la clé entre, puis quatre crans, une note qui monte (la même que quand on la tourne soi-même)
      dans(850, cran)
      for (let i = 0; i < 4; i++) dans(1050 + i * 200, () => { cran(); note(2 + i * 2, 0, 0.07) })
    }
    if (phase === 2) { choc(); jouer('maison-prete', 0.6) }
    if (phase === 3) {
      success()
      dans(420, () => { confettisDoux(); jouer('etoiles', 0.45) })
      for (let i = 0; i < total; i++) dans(650 + i * SORTIE, () => { setSortis((n) => Math.max(n, i + 1)); setNomme(i); cran(); note(Math.min(9, 3 + i), 0, 0.09) })
      dans(650 + total * SORTIE + 500, () => { setNomme(null); setPhase(4) })
    }
    return () => t.forEach((x) => window.clearTimeout(x))
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps
  // le nom qu'on a demandé en touchant quelqu'un s'efface
  useEffect(() => {
    if (phase < 4 || nomme === null) return
    const t = window.setTimeout(() => setNomme(null), 2200)
    return () => window.clearTimeout(t)
  }, [nomme, phase])

  /** Toucher l'écran : la suite, tout de suite. */
  const passer = () => {
    if (phase === 4 || part) return
    if (phase < 3) return setPhase(3)
    setSortis(total); setNomme(null); setPhase(4)
  }
  const entrer = () => {
    if (parti.current) return
    parti.current = true
    success()
    jouer('maison-prete', 0.7)
    // la lumière part de la porte, là où elle est à l'écran
    const p = racine.current?.querySelector('.ile-porte')?.getBoundingClientRect(), c = racine.current?.getBoundingClientRect()
    if (p && c) {
      racine.current!.style.setProperty('--lx', `${p.left + p.width / 2 - c.left}px`)
      racine.current!.style.setProperty('--ly', `${p.top + p.height * 0.55 - c.top}px`)
    }
    setPart(true)
    onOuvre()
    window.setTimeout(onEntrer, calme ? 320 : ENTREE_MS)
  }

  const p = PORTES[type], porte = surLIle(p.x + p.l / 2, p.marche), poignee = surLIle(...p.poignee)
  // moi au milieu, l'animal à ma droite, les proches autour
  const places = placesAccueil(total + 1)
  const rangs = [...Array(total).keys()].map((i) => places[i + 1])
  const iAnimal = compagnon ? Math.min(1, total - 1) : -1
  const placeDe = (i: number) => rangs[i < iAnimal || iAnimal < 0 ? i : i + 1]
  const larg = total > 5 ? 18.5 : 21
  const dehors = phase >= 3
  const noms = gens.map((m) => m.display_name)
  const bulle = nomme === null ? null : nomme < gens.length ? { nom: noms[nomme], ...placeDe(nomme) } : compagnon ? { nom: compagnon.nom, ...rangs[iAnimal] } : null

  return (
    <div ref={racine} className="am" data-phase={phase} data-part={part || undefined} onClick={passer} style={{ '--px': `${porte.x}%`, '--py': `${100 - porte.y - 8}%`, '--kx': `${poignee.x}%`, '--ky': `${100 - poignee.y}%` } as React.CSSProperties}>
      <Parcours etape="entree" parDessus="direct" label={`Ta demande est acceptée. Bienvenue chez toi, ${prenom}.`} pas={phase >= 2 ? 10 : 9} part={null} nuit={phase >= 2 ? 0 : 1}
        pied={dehors ? { label: 'Entrer dans la maison', icone: <House aria-hidden="true" />, ok: !part, go: entrer } : null}>
        <div className="am-mots">
          <div data-la={!dehors || undefined} aria-hidden={dehors || undefined}>
            <h1 className="pc-titre">Ta demande est acceptée 💜</h1>
            <p className="pc-sous">Mochi t’ouvre la porte.</p>
          </div>
          <div data-la={dehors || undefined} aria-hidden={!dehors || undefined} role="status">
            <h1 className="pc-titre">Bienvenue chez toi, <em>{prenom}</em>{'\u00a0'}!</h1>
            <p className="pc-sous">{quiAttendait(proches.map((m) => m.display_name), compagnon?.nom ?? null)}</p>
          </div>
        </div>
        <div className="pc-scene">
          <IleNid type={type} nuit={{ allumees: 'toutes', eclairee: phase >= 2 }} porte={dehors}>
            <MochiDevant type={type} pose={phase === 0 || dehors ? 'cle' : 'tourne'} place={phase === 0 ? 'herbe' : dehors ? 'seuil' : 'serrure'} />
            <Habitant avatar={encodeLook(lookOf(moi.avatar, moi.user_id ?? moi.id))} style={dehors ? { left: `${places[0].x - larg / 2}%`, bottom: `${places[0].y}%`, width: `${larg}%`, zIndex: 30 } : undefined} />
            {gens.map((m, i) => i < sortis && (
              <Sorti key={m.id} place={placeDe(i)} larg={larg} porte={porte} nom={m.display_name} onClick={(el) => { tap(); coeurs(el, 6); setNomme(i) }}>
                <Character look={lookOf(m.avatar, m.user_id ?? m.id)} pose="calin" className="w-full" />
              </Sorti>
            ))}
            {compagnon && sortis >= total && (
              <span className="am-animal" style={{ left: `${rangs[iAnimal].x - larg * 0.52}%`, bottom: `${rangs[iAnimal].y}%`, width: `${larg * 1.04}%`, zIndex: 29 }}><CompagnonIci espece={compagnon.espece} nom={compagnon.nom} arrive /></span>
            )}
            {bulle && <span key={bulle.nom} className="am-nom" aria-hidden="true" style={{ left: `${Math.min(88, Math.max(12, bulle.x))}%`, bottom: `${bulle.y + larg * 1.55}%` }}>{bulle.nom}</span>}
          </IleNid>
        </div>
        <p className="porte-etat" data-passe={phase > 0 || undefined}><Check aria-hidden="true" /> {familyLabel(maison)}</p>
      </Parcours>
      <span className="am-lumiere" aria-hidden="true" />
    </div>
  )
}

/** Un proche : il passe la porte, tout petit, et vient prendre sa place. */
function Sorti({ place, larg, porte, nom, onClick, children }: { place: { x: number; y: number }; larg: number; porte: { x: number; y: number }; nom: string; onClick: (el: Element) => void; children: React.ReactNode }) {
  // de la porte à sa place, en part de sa propre taille (la figurine fait 1,467 fois sa largeur ; l'île, 0,93 fois la sienne)
  const dx = ((porte.x - place.x) / larg) * 100, dy = ((porte.y - place.y) * 0.93 / (larg * 1.467)) * 100
  return (
    <button type="button" data-calme className="am-proche" aria-label={nom} onClick={(e) => (e.stopPropagation(), onClick(e.currentTarget))}
      style={{ left: `${place.x - larg / 2}%`, bottom: `${place.y}%`, width: `${larg}%`, zIndex: Math.round(28 - place.y), '--dx': `${dx}%`, '--dy': `${-dy}%` } as React.CSSProperties}>
      <span>{children}</span>
    </button>
  )
}
