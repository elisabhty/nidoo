// Les sons doux, dans la feuille des nuits du bébé (Elisa, 25 déc.) : une ligne qui y mène, et la page des dix sons.
// Ce qui joue reste en bas, sous le pouce, avec sa minuterie. Le lecteur : src/lib/sonsNuit.ts.
import { AudioLines, CarFront, ChevronRight, Cloud, HandHeart, HeartPulse, MicVocal, Pause, Play, Shell, Star, Tent, Volume1, Waves, Wind } from 'lucide-react'
import { useEffect, useState } from 'react'
import { elideDe } from '../lib/elision'
import { select, tap, warn } from '../lib/haptic'
import { MINUTES, SONS_NUIT, direReste, sonNuit, type IdSonNuit } from '../lib/sonsDoux'
import { arreterNuit, basculerNuit, choisirMinutes, ecranVerrouille, jouerNuit, minutesChoisies, resteDe, useSonNuit, type Lecture } from '../lib/sonsNuit'

const ICONES: Record<IdSonNuit, typeof Star> = { cocon: Shell, coeur: HeartPulse, chut: HandHeart, nuage: Cloud, pluie: Tent, vagues: Waves, voiture: CarFront, souffle: Wind, fredonne: MicVocal, boite: Star }

/** Ce qu'il reste, revu toutes les 10 s. */
function useReste(l: Lecture | null) {
  const [, voir] = useState(0)
  const actif = !!l && !l.pause && !l.charge
  useEffect(() => {
    if (!actif) return
    const t = window.setInterval(() => voir((x) => x + 1), 10000)
    return () => window.clearInterval(t)
  }, [actif])
  if (!l) return ''
  return l.charge ? 'Il arrive…' : l.pause ? 'En pause' : direReste(resteDe(l))
}

/** « Le petit cocon · encore 24 min », pour la ligne de l'accueil. */
export function useSonEnCours(): string | null {
  const l = useSonNuit()
  const reste = useReste(l)
  if (!l || l.pause) return null
  return `${sonNuit(l.id)!.nom} · ${reste.charAt(0).toLowerCase()}${reste.slice(1)}`
}

/** Trois petites barres qui bougent : ça joue. */
function Ondes({ actif }: { actif: boolean }) {
  return <span className="nuit-ondes" data-on={actif} aria-hidden="true"><i /><i /><i /></span>
}

function BoutonLecture({ l, taille = 44 }: { l: Lecture; taille?: number }) {
  return (
    <button type="button" onClick={() => (tap(), void basculerNuit())} aria-label={l.pause ? 'Reprendre le son' : 'Mettre le son en pause'} className="nuit-bouton presse grid shrink-0 place-items-center rounded-full" style={{ width: taille, height: taille }}>
      {l.pause ? <Play size={taille * 0.42} fill="currentColor" strokeWidth={2} className="translate-x-[1px]" aria-hidden="true" /> : <Pause size={taille * 0.42} fill="currentColor" strokeWidth={0} aria-hidden="true" />}
    </button>
  )
}

/** Dans la nuit : y aller, ou voir ce qui joue et le couper sans quitter la feuille. */
export function LigneSons({ nom, onOuvrir }: { nom: string; onOuvrir: () => void }) {
  const l = useSonNuit()
  const reste = useReste(l)
  return (
    <div className="nuit-ligne mt-5 flex min-h-[64px] w-full items-center rounded-groupe pr-3" data-joue={!!l && !l.pause}>
      <button type="button" onClick={() => (tap(), onOuvrir())} className="presse flex min-h-[64px] min-w-0 flex-1 items-center gap-3 pl-4 text-left">
        <span className="nuit-pastille" aria-hidden="true">{l ? <Ondes actif={!l.pause && !l.charge} /> : <AudioLines size={18} />}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sous font-bold">{l ? sonNuit(l.id)!.nom : 'Les sons doux'}</span>
          <span className="block truncate text-note nuit-doux">{l ? reste : `Pour apaiser ${nom}`}</span>
        </span>
        {!l && <ChevronRight size={17} className="nuit-doux mr-1 shrink-0" aria-hidden="true" />}
      </button>
      {l && <BoutonLecture l={l} />}
    </div>
  )
}

/** Les dix sons. Un toucher lance, un autre arrête. */
export function SonsDoux({ nom }: { nom: string }) {
  const l = useSonNuit()
  const [souci, setSouci] = useState(0)
  const toucher = async (id: IdSonNuit) => {
    select()
    setSouci(0)
    if (l?.id === id) return l.pause ? void basculerNuit() : arreterNuit()
    if (!(await jouerNuit(id))) (warn(), setSouci((x) => x + 1))
  }
  return (
    <>
      <p className="flex gap-2 px-1 text-note nuit-doux">
        <Volume1 size={17} className="nuit-ambre mt-[1px] shrink-0" aria-hidden="true" />
        <span>Pose ton téléphone à 2 mètres du lit {elideDe(nom)}, pas plus fort qu’une voix douce.</span>
      </p>
      {souci > 0 && <p key={souci} className="secoue mt-3 text-center text-note font-semibold nuit-ambre" role="status">Ce son n’est pas arrivé : vérifie ta connexion et réessaie.</p>}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {SONS_NUIT.map((s) => {
          const I = ICONES[s.id]
          const ici = l?.id === s.id
          return (
            <button key={s.id} type="button" onClick={() => void toucher(s.id)} aria-pressed={ici && !l.pause} data-fait={ici} className="nuit-tuile presse btn-fondu flex min-h-[108px] flex-col items-start p-3.5 text-left">
              <span className="flex w-full items-center justify-between">
                <span className="nuit-pastille" aria-hidden="true"><I size={18} strokeWidth={2.1} /></span>
                <span className="grid h-7 w-7 place-items-center" aria-hidden="true">
                  {ici && !l.pause ? <Ondes actif={!l.charge} /> : <Play size={15} fill="currentColor" strokeWidth={2} className="nuit-doux" />}
                </span>
              </span>
              <span className="mt-2.5 text-sous font-extrabold leading-tight">{s.nom}</span>
              <span className="mt-0.5 text-legende leading-snug nuit-doux">{s.dit}</span>
            </button>
          )
        })}
      </div>
    </>
  )
}

/** En bas de la page des sons : ce qui joue, pourquoi il apaise, et quand il s'éteint. */
export function LecteurSons() {
  const l = useSonNuit()
  const reste = useReste(l)
  const s = l && sonNuit(l.id)
  const minutes = l?.minutes ?? minutesChoisies()
  if (!l || !s) return null
  return (
    <div className="anim-fondu" role="group" aria-label="Le son en cours">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-corps font-extrabold">{s.nom}</p>
          <p className="text-note nuit-ambre" role="status">{reste}</p>
        </div>
        <BoutonLecture l={l} taille={50} />
      </div>
      <p key={s.id} className="anim-fondu mt-1.5 text-note leading-snug nuit-doux">{s.pourquoi}</p>
      <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Il s’éteint tout seul dans">
        {MINUTES.map((m) => (
          <button key={m} type="button" aria-pressed={minutes === m} aria-label={m === 60 ? 'Une heure' : `${m} minutes`} onClick={() => (select(), choisirMinutes(m))} className="nuit-choix presse btn-fondu min-h-11 rounded-full text-note font-bold">
            {m === 60 ? '1 h' : `${m} min`}
          </button>
        ))}
      </div>
      {!ecranVerrouille() && <p className="mt-2.5 text-center text-legende nuit-doux">Laisse Nidoo ouverte : le son s’arrête si l’écran se verrouille.</p>}
    </div>
  )
}
