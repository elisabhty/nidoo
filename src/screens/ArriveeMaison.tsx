// Ma demande est acceptée (Elisa, 25 déc. : « faire évoluer la même maison tout au long du parcours […] une vraie petite
// histoire à l'arrivée dans une famille Nidoo »). La maison devant laquelle on attendait, la même, avec le même personnage :
// Mochi tourne la clé, la porte s'entrouvre et la lumière s'en échappe ; deux secondes plus tard elle s'ouvre en grand, les
// proches sortent un par un et font coucou, l'animal vient vers moi en sautillant, et on entre par cette porte-là dans la
// vraie maison. Toucher l'écran passe à la suite : personne n'est retenu.
import { Heart } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CompagnonIci, Habitant, IleNid, MochiDevant, preparerLaPorte, surLIle } from '../components/ileNid'
import { Parcours } from '../components/parcours'
import { PersoVivant } from '../components/PersoVivant'
import '../components/enveloppe.css'
import '../components/scene.css'
import { placesAccueil, quiAccueille } from '../lib/arrivee'
import { animationsCalmes, coeurs, confettisDe } from '../lib/fete'
import type { NomGeste } from '../lib/gestesPersos'
import { choc, cran, success, tap } from '../lib/haptic'
import { lookOf } from '../lib/look'
import { PORTES } from '../lib/maisonPorte'
import { marionnetteDe } from '../lib/marionnettes'
import { jouer, note } from '../lib/sons'
import type { HouseType, Member } from '../lib/types'
import { dayPhase } from '../lib/util'
import { vientDeLaVisite } from '../lib/visite'
import './arriveeMaison.css'

/** 0 : Mochi va à la porte ; 1 : il tourne la clé ; 2 : elle s'entrouvre ; 3 : elle s'ouvre, la maison s'allume ; 4 : tout le monde est là. */
type Phase = 0 | 1 | 2 | 3 | 4
/** Les phases 1, 2 et 3 : un peu plus de deux secondes en tout (« cet écran pourrait durer deux secondes »). */
const DEBUTS = [120, 1450, 2650]
const SORTIE = 620 // un proche toutes les…
/** Le temps de passer la porte (arriveeMaison.css). */
const ENTREE_MS = 1050
const MAX = 5
/** Une fois dehors, ils sont contents, chacun son tour. */
const CONTENTS: NomGeste[] = ['coucou', 'joie', 'applaudit', 'coucou', 'rire']

export default function ArriveeMaison({ prenom, type, moi, proches, compagnon, pret = true, onOuvre, onEntrer }: {
  prenom: string; type: HouseType; moi: Member
  /** ceux qui m'attendaient, sans moi */ proches: Member[]
  compagnon: { espece: string; nom: string } | null
  /** l'écran de chargement est parti : la clé ne tourne pas dessous, où personne ne la voit */ pret?: boolean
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
  // le vrai ciel, là où on est. La nuit tombe toujours un instant pendant que Mochi tourne la clé : c'est ce qui fait la
  // lumière (Elisa, 25 déc. : « je conserverais absolument cette transition entre la nuit et la lumière »)
  const [moment] = useState(() => dayPhase())
  const [encoreJour] = useState(() => moment !== 'nuit' && !vientDeLaVisite())
  const parti = useRef(false)
  // Mochi lance ses confettis à l'ouverture, puis quand tout le monde est là ; entre les deux, il tient sa clé
  const [lance, setLance] = useState(false)

  useEffect(() => {
    preparerLaPorte(type)
    // les marionnettes se préparent pendant que la clé tourne : ils sortent en marchant, sans une image fixe d'abord
    if (!calme) for (const m of [moi, ...gens]) void marionnetteDe(lookOf(m.avatar, m.user_id ?? m.id), 0.5).catch(() => undefined)
  }, [type]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!pret) return
    success()
    if (calme) return
    const t = DEBUTS.map((d, i) => window.setTimeout(() => setPhase((p) => Math.max(p, i + 1) as Phase), d))
    return () => t.forEach((x) => window.clearTimeout(x))
  }, [pret]) // eslint-disable-line react-hooks/exhaustive-deps
  const minuteurs = useRef<number[]>([])
  useEffect(() => () => minuteurs.current.forEach((x) => window.clearTimeout(x)), [])
  const lancer = () => {
    setLance(true)
    minuteurs.current.push(
      window.setTimeout(() => confettisDe(racine.current?.querySelector('.mochi-porte')), 260),
      window.setTimeout(() => setLance(false), 2600),
    )
  }
  useEffect(() => {
    if (calme || !phase) return
    const t: number[] = []
    const dans = (ms: number, f: () => void) => t.push(window.setTimeout(f, ms))
    if (phase === 1) {
      // la clé entre, puis trois crans, une note qui monte (la même que quand on la tourne soi-même)
      dans(520, cran)
      for (let i = 0; i < 3; i++) dans(780 + i * 170, () => { cran(); note(2 + i * 2, 0, 0.07) })
    }
    if (phase === 2) { choc(); note(8, 0, 0.08); note(10, 0.12, 0.06) }
    if (phase === 3) {
      success()
      jouer('maison-prete', 0.6)
      dans(420, lancer)
      for (let i = 0; i < total; i++) dans(650 + i * SORTIE, () => { setSortis((n) => Math.max(n, i + 1)); setNomme(i); cran(); note(Math.min(9, 3 + i), 0, 0.09) })
      dans(650 + total * SORTIE + 500, () => { setNomme(null); setPhase(4) })
    }
    if (phase === 4) { lancer(); jouer('etoiles', 0.45) }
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
  // moi au milieu, l'animal à côté de moi, les proches autour
  const places = placesAccueil(total + 1)
  const rangs = [...Array(total).keys()].map((i) => places[i + 1])
  const iAnimal = compagnon ? Math.min(1, total - 1) : -1
  const placeDe = (i: number) => rangs[i < iAnimal || iAnimal < 0 ? i : i + 1]
  const larg = total > 5 ? 17.5 : 21
  const dehors = phase >= 3
  // l'animal d'abord : il a couru
  const court = compagnon ? 1 : 0
  const eclairee = dehors || (phase === 0 && encoreJour)
  const bulle = nomme === null ? null : nomme >= court ? gens[nomme - court] && { nom: gens[nomme - court].display_name, ...placeDe(nomme - court) } : compagnon && { nom: compagnon.nom, ...rangs[iAnimal] }

  return (
    <div ref={racine} className="am" data-phase={phase} data-part={part || undefined} onClick={passer} style={{ '--px': `${porte.x}%`, '--py': `${100 - porte.y - 8}%`, '--kx': `${poignee.x}%`, '--ky': `${100 - poignee.y}%` } as React.CSSProperties}>
      <Parcours etape="entree" parDessus="direct" label={`La porte s’ouvre. Bienvenue chez toi, ${prenom}.`} pas={dehors ? 10 : 9} part={null} nuit={eclairee ? 0 : 1} moment={moment}
        pied={dehors ? { label: 'Rejoindre ma famille', icone: <Heart aria-hidden="true" />, ok: !part, go: entrer } : null}>
        <div className="am-mots">
          <div data-la={!dehors || undefined} aria-hidden={dehors || undefined}>
            <h1 className="pc-titre">La porte s’ouvre{'\u00a0'}! 💜</h1>
            <p className="pc-sous">Tes proches t’ont fait une place.</p>
          </div>
          <div data-la={dehors || undefined} aria-hidden={!dehors || undefined} role="status">
            <h1 className="pc-titre">Bienvenue chez toi, <em>{prenom}</em>{'\u00a0'}!</h1>
            <p className="pc-sous">{quiAccueille(proches.map((m) => m.display_name), compagnon?.nom ?? null)}</p>
          </div>
        </div>
        <div className="pc-scene">
          <IleNid type={type} nuit={{ allumees: 'toutes', eclairee }} porte={dehors ? 'ouverte' : phase === 2 && 'entrouverte'} scintille={dehors}>
            <MochiDevant type={type} pose={phase === 0 ? 'cle' : !dehors ? 'tourne' : lance ? 'confettis' : 'cle'} place={phase === 0 ? 'herbe' : dehors ? 'seuil' : 'serrure'} />
            <Habitant avatar={moi.avatar} graine={moi.user_id ?? moi.id} vit={phase === 4} ordre={phase === 4 && !calme ? { geste: 'coucou', n: 'moi', attente: 500 } : null}
              style={dehors ? { left: `${places[0].x - larg / 2}%`, bottom: `${places[0].y}%`, width: `${larg}%`, zIndex: 30 } : undefined} />
            {gens.map((m, i) => i + court < sortis && (
              <Sorti key={m.id} m={m} rang={i} place={placeDe(i)} larg={larg} porte={porte} calme={calme} onClick={(el) => { tap(); coeurs(el, 6); setNomme(i + court) }} />
            ))}
            {compagnon && sortis > 0 && <Animal espece={compagnon.espece} nom={compagnon.nom} place={rangs[iAnimal]} larg={larg} porte={porte} />}
            {/* les petits cœurs montent doucement, de temps en temps */}
            {dehors && !calme && <span className="am-coeurs" aria-hidden="true">{[14, 34, 55, 73, 90].map((x, i) => <img key={x} src={`./art/accueil/coeur-or-${(i % 2) + 1}.webp`} alt="" draggable={false} style={{ left: `${x}%`, '--i': i } as React.CSSProperties} />)}</span>}
            {bulle && <span key={bulle.nom} className="am-nom" aria-hidden="true" style={{ left: `${Math.min(88, Math.max(12, bulle.x))}%`, bottom: `${bulle.y + larg * 1.55}%` }}>{bulle.nom}</span>}
          </IleNid>
        </div>
      </Parcours>
      <span className="am-lumiere" aria-hidden="true" />
    </div>
  )
}

/** De la porte à sa place, en part de sa propre taille (`haut` : sa hauteur pour une largeur de 1 ; l'île fait 0,93 fois la sienne). */
const chemin = (place: { x: number; y: number }, larg: number, porte: { x: number; y: number }, haut: number) => ({
  '--dx': `${((porte.x - place.x) / larg) * 100}%`, '--dy': `${-((porte.y - place.y) * 0.93 / (larg * haut)) * 100}%`,
})
/** Le temps de venir de la porte (arriveeMaison.css). */
const MARCHE = 1050

/** Un proche : il passe la porte, vient prendre sa place en marchant, et fait coucou. */
function Sorti({ m, rang, place, larg, porte, calme, onClick }: { m: Member; rang: number; place: { x: number; y: number }; larg: number; porte: { x: number; y: number }; calme: boolean; onClick: (el: Element) => void }) {
  const [la, setLa] = useState(calme)
  const [touche, setTouche] = useState(0)
  useEffect(() => {
    if (la) return
    const t = window.setTimeout(() => setLa(true), MARCHE)
    return () => window.clearTimeout(t)
  }, [la])
  const cote = place.x < 50 ? 1 : -1
  return (
    <button type="button" data-calme className="am-proche" aria-label={m.display_name} onClick={(e) => (e.stopPropagation(), setTouche((n) => n + 1), onClick(e.currentTarget))}
      style={{ left: `${place.x - larg / 2}%`, bottom: `${place.y}%`, width: `${larg}%`, zIndex: Math.round(28 - place.y), ...chemin(place, larg, porte, 1.467) } as React.CSSProperties}>
      <PersoVivant look={lookOf(m.avatar, m.user_id ?? m.id)} className="block h-auto w-full" marche={!la} vit={la} gestes={CONTENTS} debut={4200 + rang * 900}
        ordre={la && !calme ? { geste: touche ? 'saute' : 'coucou', cote, n: touche } : null} />
    </button>
  )
}

/** L'animal accourt : il file de la porte, me dépasse, revient vers moi et montre sa joie. */
function Animal({ espece, nom, place, larg, porte }: { espece: string; nom: string; place: { x: number; y: number }; larg: number; porte: { x: number; y: number } }) {
  return (
    <span className="am-animal" style={{ left: `${place.x - larg * 0.52}%`, bottom: `${place.y}%`, width: `${larg * 1.04}%`, zIndex: 29, ...chemin(place, larg * 1.04, porte, 1) } as React.CSSProperties}>
      <span className="am-saute"><CompagnonIci espece={espece} nom={nom} arrive /></span>
    </span>
  )
}
