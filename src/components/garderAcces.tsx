// « Activer Face ID » : les deux pages sans appli ne redemandent plus de code (lib/accesGarde.ts). Le bouton dit lui-même que
// c'est fait : pas de bandeau en plus.
import { Check, Fingerprint, LoaderCircle, ScanFace } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { accesGarde, appareilDit, garderAcces, gardePossible, moyenDeReconnaitre, navigateurOublie, plusTard, remisAPlusTard, retrouverAcces, type SorteAcces } from '../lib/accesGarde'
import { centrerMochi } from '../lib/mochiAxe'

export type Garder = {
  /** on peut le proposer, et ce n'est pas encore fait */ aFaire: boolean
  /** ce téléphone finit par oublier, et on n'a pas dit « plus tard » : on le propose tout de suite */ enGrand: boolean
  /** ce téléphone sait reconnaître la personne (null : quelques millisecondes avant de le savoir) */ possible: boolean | null
  /** il faudra peut-être le proposer : ne pas montrer la page pour l'enlever aussitôt */ cherche: boolean
  etat: 'repos' | 'attend' | 'fait' | 'annule' | 'souci'
  garder: () => Promise<void>; tard: () => void
  /** l'accès vient d'être retrouvé : il était donc bien gardé */ retrouve: () => void
}
function usePossible() {
  const [x, setX] = useState<boolean | null>(null)
  useEffect(() => { let la = true; void gardePossible().then((y) => la && setX(y)); return () => { la = false } }, [])
  return x
}
export function useGarder(sorte: SorteAcces, cle: () => string, nom: string): Garder {
  const possible = usePossible()
  const [garde, setGarde] = useState(() => accesGarde(sorte))
  const [tard, setTard] = useState(() => remisAPlusTard(sorte))
  const [etat, setEtat] = useState<Garder['etat']>('repos')
  const voulu = !garde && !tard && navigateurOublie()
  return {
    possible, etat, cherche: possible === null && voulu, aFaire: !!possible && !garde, enGrand: !!possible && voulu,
    tard: () => { plusTard(sorte); setTard(true) }, retrouve: () => setGarde(true),
    garder: async () => {
      setEtat('attend')
      const r = await garderAcces(sorte, cle(), nom)
      if (r !== 'garde') return setEtat(r)
      setEtat('fait')
      // la coche se voit, puis la page reprend sa place
      window.setTimeout(() => setGarde(true), 1100)
    },
  }
}
export const IconeReconnaitre = ({ size = 20 }: { size?: number }) => (/^Face.ID$/.test(moyenDeReconnaitre()) ? <ScanFace size={size} strokeWidth={2.2} /> : <Fingerprint size={size} strokeWidth={2.2} />)
export const BoutonGarder = ({ g, className = '' }: { g: Garder; className?: string }) => (
  <button type="button" disabled={g.etat === 'attend' || g.etat === 'fait'} aria-busy={g.etat === 'attend' || undefined} onClick={() => void g.garder()}
    className={`presse flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-center text-[17.5px] font-bold leading-tight transition-[background-color,color] duration-300 ${g.etat === 'fait' ? 'bg-vert-doux text-vert-fonce' : 'ios-primary text-white'} ${className}`}>
    {g.etat === 'attend' ? <LoaderCircle size={21} strokeWidth={2.6} className="animate-spin" aria-label="Un instant" /> : g.etat === 'fait' ? <span role="status" className="anim-pop flex items-center gap-2"><Check size={20} strokeWidth={3} />C’est activé</span> : <><IconeReconnaitre />Activer {moyenDeReconnaitre()}</>}
  </button>
)
/** Sur une ligne, sans rien déplacer. */
export const direGarder = (g: Garder, repos: string) => (g.etat === 'annule' ? 'Pas encore activé. Touche pour réessayer.' : g.etat === 'souci' ? `Ton ${appareilDit()} n’y arrive pas.` : repos)
export const SouciGarder = ({ g }: { g: Garder }) => (g.etat === 'annule' || g.etat === 'souci' ? <p role="status" className="mt-2 text-center text-[15px] font-semibold leading-snug text-[#7a4b00]">{g.etat === 'annule' ? 'Ce n’est pas encore activé. Tu peux réessayer.' : `Ton ${appareilDit()} n’y arrive pas. Tu pourras toujours demander un nouveau code.`}</p> : null)
/** Un écran, une question : Mochi et le titre au milieu, les gestes en bas, sous le pouce. Le même pour les deux pages. */
export const Porte = ({ image, titre, ouvert, texte, children }: { image: ReactNode; titre: string; /** c'est ouvert : les boutons s'effacent */ ouvert?: boolean; texte: ReactNode; children: ReactNode }) => (
  <main className="pe-porte">
    <div className="pe-scene"><div className="pe-heros">{image}</div><div role={ouvert ? 'status' : undefined}><h1>{titre}</h1><p className={`transition-opacity duration-200 ${ouvert ? 'opacity-0' : ''}`}>{texte}</p></div></div>
    <div className={`pe-gestes transition-opacity duration-200 ${ouvert ? 'pointer-events-none opacity-0' : ''}`}>{children}</div>
  </main>
)
/** Mochi, à la taille de l'écran. */
export const hautMochi = () => Math.round(Math.min(236, Math.max(124, window.innerHeight * 0.4 - 88)))
/** Mochi et la clé (public/art/accueil) : c'est elle qui ouvre la maison. */
export const MochiCle = ({ n }: { n: 'panda-cle' | 'mochi-assis' }) => <img src={`./art/accueil/${n}.webp`} alt="" style={{ height: hautMochi(), width: 'auto', ...centrerMochi(n) }} className="anim-pop" draggable={false} />

/** « Ouvrir avec Face ID » : le téléphone a oublié la page, mais pas la personne. */
export function Retrouver({ sorte, texte = `Ouvrir avec ${moyenDeReconnaitre()}`, discret, onCle }: { sorte: SorteAcces; texte?: string; /** ce n'est pas la première chose à faire ici */ discret?: boolean; /** false : cet accès n'ouvre pas cette page */ onCle: (cle: string) => Promise<boolean> }) {
  const [etat, setEtat] = useState<'repos' | 'attend' | 'non'>('repos')
  if (!usePossible()) return null
  return (
    <div>
      <button type="button" disabled={etat === 'attend'} onClick={async () => { setEtat('attend'); const c = await retrouverAcces(sorte); if (!c || !(await onCle(c).catch(() => false))) setEtat('non') }}
        className={`presse flex w-full items-center justify-center gap-2 text-center leading-tight ${discret ? 'min-h-11 text-[16px] font-semibold text-teinte-fonce' : 'ios-primary min-h-[56px] rounded-full px-5 text-[17.5px] font-bold text-white'}`}>
        {etat === 'attend' ? <LoaderCircle size={21} strokeWidth={2.6} className="animate-spin" aria-label="Un instant" /> : <><IconeReconnaitre size={discret ? 18 : 20} />{texte}</>}
      </button>
      {etat === 'non' && <p role="status" className="mt-2 text-center text-[15px] font-medium leading-snug text-brume">Ça n’a pas marché. Tu peux réessayer.</p>}
    </div>
  )
}
