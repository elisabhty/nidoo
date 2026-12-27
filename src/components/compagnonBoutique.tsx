// La boutique du compagnon, sans quitter sa page (maquette d'Elisa, 15 déc. : une feuille, quatre onglets) : la
// supérette, sa garde-robe, son nid, l'animalerie. On lui essaie une tenue ou un coin avant de dépenser les étoiles de
// la famille ; ce qu'on a déjà se met et s'enlève d'un toucher.
import { Check, Lock } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { FOOD, SHOP, type ShopItem } from '../lib/data'
import { petille } from '../lib/fete'
import { choc, success, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { Pet } from '../lib/types'
import { BagIcon } from './care'
import { ApercuCompagnon } from './compagnonScene'
import { StarsSheet } from './stars'
import { Art, Btn, confirmerAchat, Etoiles, Nombre, PhraseQuiChange, Segments, Sheet } from './ui'
import { Pictos } from './gains'

export type Rayon = 'superette' | 'tenues' | 'nid' | 'animalerie'
const TITRES: Record<Rayon, { titre: string; sous: string }> = {
  superette: { titre: 'La supérette', sous: 'Ses croquettes et ses friandises' },
  tenues: { titre: 'Sa garde-robe', sous: 'Touche une tenue pour la voir en aperçu' },
  nid: { titre: 'Son nid', sous: 'Touche un coin pour le voir en aperçu' },
  animalerie: { titre: 'L’animalerie', sous: 'Ses jouets et sa gamelle dorée' },
}
const est = (prefixe: string) => SHOP.filter((i) => i.key.startsWith(prefixe))
const FRIANDISES = SHOP.find((i) => i.key === 'friandises')!
const ARTICLES: Record<Rayon, ShopItem[]> = { superette: [FRIANDISES], tenues: est('habit:'), nid: est('lit:'), animalerie: [...est('jeu:'), ...est('gamelle:')] }

export function BoutiqueCompagnon({ pet, rayon, onRayon, onClose, onServir }: {
  pet: Pet; rayon: Rayon; onRayon: (r: Rayon) => void; onClose: () => void; /** il n'a pas mangé, et il reste des croquettes */ onServir: (() => void) | null
}) {
  const { state, run } = useHome()
  const { family, owned, stock } = state
  const [essai, setEssai] = useState<string | null>(null)
  const [court, setCourt] = useState<string | null>(null)
  const [etoiles, setEtoiles] = useState(false)
  const occupe = useRef(false)
  const gold = owned.includes('gamelle:or') || essai === 'gamelle:or'
  const outfit = essai?.startsWith('habit:') ? essai : pet.outfit
  const bed = essai?.startsWith('lit:') ? essai : pet.bed
  // ses tenues et ses coins arrivent d'avance : l'essai s'affiche tout de suite
  useEffect(() => {
    for (const i of [...ARTICLES.tenues, ...ARTICLES.nid]) new Image().src = `./art/${i.key.replace(':', '-')}.webp`
  }, [])

  const habiller = (p: { outfit: string | null; bed: string | null }) =>
    run((a) => a.dressPet(family.id, { ...p, name: pet.name }), undefined, (s) => (s.pet ? { ...s, pet: { ...s.pet, ...p } } : s))
  const mettre = (it: ShopItem) => {
    tap()
    setEssai(null)
    const p = { outfit: pet.outfit, bed: pet.bed }
    if (it.key.startsWith('habit:')) p.outfit = pet.outfit === it.key ? null : it.key
    else p.bed = pet.bed === it.key ? null : it.key
    void habiller(p)
  }
  /** `it` absent : un sac de croquettes */
  const acheter = async (it: ShopItem | null, bouton: Element) => {
    const cout = it?.cost ?? FOOD.cost
    const cle = it?.key ?? 'croquettes'
    if (family.stars < cout) {
      choc()
      return setCourt(cle)
    }
    if (occupe.current) return
    occupe.current = true
    try {
      if (!(await confirmerAchat(it ? it.name.toLowerCase() : 'un sac de croquettes', cout))) return
      const p = { outfit: it?.key.startsWith('habit:') ? it.key : pet.outfit, bed: it?.key.startsWith('lit:') ? it.key : pet.bed }
      const fait = await run(async (a) => {
        if (!it) return a.buyFood(family.id)
        await a.buyItem(family.id, it.key)
        // acheté : il le garde (la tenue sur lui, le coin installé)
        if (p.outfit !== pet.outfit || p.bed !== pet.bed) await a.dressPet(family.id, { ...p, name: pet.name })
      })
      if (!fait) return
      success()
      petille(bouton)
      setEssai(null)
      setCourt(null)
    } finally {
      occupe.current = false
    }
  }
  const prix = (it: ShopItem | null, mots?: string) => {
    const cout = it?.cost ?? FOOD.cost
    const assez = family.stars >= cout
    const plein = !it && family.food > FOOD.max - FOOD.meals
    if (plein) return <span className="shrink-0 px-1 text-note font-semibold text-brume">Placard plein</span>
    return (
      <button type="button" onClick={(e) => void acheter(it, e.currentTarget)} aria-label={`Acheter ${it?.name.toLowerCase() ?? 'un sac de croquettes'} : ${cout} étoiles`}
        className={`presse flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-full px-3.5 font-bold tabular-nums ${mots ? 'w-full text-sous' : 'text-note'} ${!assez ? 'bg-neutre text-brume' : mots && onServir ? 'bg-teinte-doux text-teinte-fonce' : 'bg-teinte text-white'}`}>
        {!assez && <Lock size={12} strokeWidth={2.6} aria-hidden="true" />} {mots ? `${mots} · ${cout}` : cout} <Art name="picto-etoile" size={16} />
      </button>
    )
  }
  const ligne = (cle: string, image: ReactNode, nom: string, texte: string, reserve: ReactNode, action: ReactNode, o: { porte?: boolean; essayer?: () => void; alEssai?: boolean; /** le bouton prend toute la largeur, sous l'article */ dessous?: boolean } = {}) => {
    const dedans = (
      <>
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[16px] bg-doux">{image}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sous font-bold leading-tight">{nom}</span>
          <span className="mt-0.5 block text-note leading-snug text-brume"><Pictos>{texte}</Pictos></span>
          {reserve && <span className="mt-0.5 block text-mini font-bold text-vert-fonce">{reserve}</span>}
          {court === cle && <span className="anim-fondu mt-0.5 block text-mini font-bold text-[#A2552F]" role="alert">Il manque {(cle === 'croquettes' ? FOOD.cost : SHOP.find((i) => i.key === cle)!.cost) - family.stars}{'\u00A0'}<Art name="picto-etoile" size={14} alt="étoiles" className="picto-texte inline-block" /></span>}
        </span>
      </>
    )
    return (
      <li key={cle} className={`flex gap-2 rounded-[20px] ${o.dessous ? 'flex-col' : 'items-center'} bg-carte p-2 pr-2.5 transition-shadow duration-200 ${o.alEssai || o.porte ? 'shadow-[0_0_0_2px_var(--color-teinte)]' : 'shadow-carte'}`}>
        {o.essayer ? (
          <button type="button" onClick={o.essayer} aria-pressed={!!o.alEssai} aria-label={`${o.alEssai ? 'Retirer de l’aperçu' : 'Voir en aperçu'} : ${nom.toLowerCase()}`} className="presse flex min-w-0 flex-1 items-center gap-3 rounded-[16px] text-left">{dedans}</button>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3">{dedans}</div>
        )}
        {action}
      </li>
    )
  }
  const t = TITRES[rayon]
  const seMet = rayon === 'tenues' || rayon === 'nid'
  return (
      <Sheet title={t.titre} onClose={onClose} tall
        footer={onServir && rayon === 'superette' ? <><p className="pb-2 text-center text-note font-bold text-vert-fonce" role="status"><Nombre n={family.food} /> repas en réserve</p><Btn onClick={onServir}>Servir {pet.name}</Btn></> : undefined}>
        <div className="-mt-1 mb-3 flex items-center justify-between gap-3">
          <p className="min-w-0 text-note text-brume"><PhraseQuiChange phrases={Object.values(TITRES).map((x) => x.sous)} vue={t.sous} /></p>
          <span className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-[#FFF4DD] pl-2 pr-3 text-sous font-bold" aria-label={`${family.stars} étoiles`}><Etoiles n={family.stars} taille={20} /></span>
        </div>
        <div className="boutique-onglets">
          <Segments passage value={rayon} onChange={(r) => (setEssai(null), setCourt(null), onRayon(r))}
            options={[{ key: 'superette', label: 'Supérette' }, { key: 'tenues', label: 'Garde\u2011robe' }, { key: 'nid', label: 'Son nid' }, { key: 'animalerie', label: 'Animalerie' }]} />
        </div>
        <div className="mt-3.5 pb-1">
          {/* lui, dans chaque onglet : on voit ce qu'on essaie, et la liste ne saute pas d'un onglet à l'autre ; rien
              d'écrit sur la scène (Elisa, 17 déc. : « ne mets pas de pills en haut à gauche ») : ce qu'il porte, ce
              qu'on essaie et ce qui reste se lisent dans la liste, dessous */}
          <div className="mb-3">
            <ApercuCompagnon pet={pet} outfit={outfit} bed={bed} gold={gold} jouet={rayon === 'animalerie' && essai?.startsWith('jeu:') ? essai : null} gamelle={rayon === 'superette' && family.food > 0} />
          </div>
          <ul className="space-y-2.5">
            {rayon === 'superette' && ligne('croquettes', <BagIcon size={44} empty={family.food === 0} />, 'Sac de croquettes', `${FOOD.meals} repas`, family.food && !onServir ? <><Nombre n={family.food} /> repas en réserve</> : null, prix(null, 'Acheter le sac'), { dessous: true })}
            {ARTICLES[rayon].map((it) => {
              const a = owned.includes(it.key)
              const porte = pet.outfit === it.key || pet.bed === it.key
              const reserve = essai === it.key ? <span className="inline-flex items-center gap-1"><Check size={13} strokeWidth={3} aria-hidden="true" /> En aperçu</span> : it.key === 'friandises' && stock.friandises ? <><Nombre n={stock.friandises} /> en réserve</> : null
              const action = !a ? prix(it) : seMet ? (
                <button type="button" onClick={() => mettre(it)} aria-pressed={porte} className={`presse flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3.5 text-note font-bold ${porte ? 'bg-vert-doux text-vert-fonce' : 'bg-teinte-doux text-teinte-fonce'}`}>
                  {porte ? <>{rayon === 'nid' ? 'Installé' : 'Porté'} <Check size={14} strokeWidth={3} aria-hidden="true" /></> : rayon === 'nid' ? 'Installer' : 'Lui mettre'}
                </button>
              ) : <span className="flex min-h-11 shrink-0 items-center gap-1 px-2 text-note font-bold text-vert-fonce"><Check size={14} strokeWidth={3} aria-hidden="true" /> À vous</span>
              return ligne(it.key, <Art name={it.art} size={46} />, it.name, it.text ?? '', reserve, action, {
                porte: seMet && porte,
                alEssai: essai === it.key,
                essayer: (seMet && !a) || (rayon === 'animalerie' && (!a || it.key.startsWith('jeu:'))) ? () => (tap(), setEssai(essai === it.key ? null : it.key)) : undefined,
              })
            })}
          </ul>
          <button type="button" onClick={() => (tap(), setEtoiles(true))} className="presse mx-auto mt-3 block min-h-11 px-3 text-note font-bold text-teinte-fonce">Comment gagner des étoiles{' '}?</button>
        </div>
        {etoiles && <StarsSheet onClose={() => setEtoiles(false)} />}
      </Sheet>
  )
}
