// « Pendant ton absence » : à l'ouverture de Nidoo (ou au retour), tout ce qu'on a reçu entre-temps, dans une seule feuille.
// Rien de nouveau : rien ne s'ouvre. Ce qu'il y a dedans : lib/absence.ts.
import { Capacitor } from '@capacitor/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { duNouveau, marquesDe, recus, type Marques, type Ou, type Recu } from '../lib/absence'
import { select, tap } from '../lib/haptic'
import { AUTRE_CHOSE } from '../lib/repriseJeu'
import { autorisationNotifications, demanderNotifications, useNotifications } from '../lib/notifications'
import type { FamilyState } from '../lib/types'
import { Ago } from '../lib/util'
import { DrawingCanvas, useUnseenDrawings } from './drawing'
import { Art, Avatar, Btn, Sheet } from './ui'

/** Quitter Nidoo un instant (lire un message, copier un code) n'est pas une absence. */
const ABSENCE_MS = 15_000

const cle = (s: FamilyState) => `nidoo.absence.${s.family.id}.${s.me.id}`
function lire(s: FamilyState): Marques | null {
  try {
    const m = JSON.parse(localStorage.getItem(cle(s)) ?? 'null') as Marques | null
    return m && typeof m.a === 'number' && typeof m.b === 'number' ? m : null
  } catch {
    return null
  }
}
function ecrire(s: FamilyState, m: Marques) {
  try {
    localStorage.setItem(cle(s), JSON.stringify(m))
  } catch {
    /* le récap reviendra, sans gravité */
  }
}
/** On était au milieu de quelque chose en partant : une fenêtre ouverte, un message commencé (une
 *  publication ouverte se lit seulement : le récap passe devant). */
const occupe = () => !!document.activeElement?.matches('input, textarea, [contenteditable="true"]') || Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]:not([aria-label="Dans le fil"])')).some((d) => d.getClientRects().length > 0)

/** Quand ouvrir le récap. `pret` : la maison s'affiche (le film de démarrage est fini) ; `libre` : rien d'autre n'accueille
 *  (le guide, l'installation, une attention déjà ouverte) ; `filVu` : la dernière visite du fil, pour la toute première fois. */
export function useAbsence(state: FamilyState | null, { pret, libre, filVu }: { pret: boolean; libre: boolean; filVu: string }) {
  const dessins = useUnseenDrawings(state)
  const [depuis, setDepuis] = useState<Marques | null>(null)
  const [lu, setLu] = useState(0)
  /** on attend une lecture de la maison commencée après cet instant (null : c'est regardé) */
  const attend = useRef<number | null>(0)
  const parti = useRef(0)
  /** l'appli s'est ouverte pour autre chose (une notification, un widget) : le récap attend la prochaine fois, entier */
  const remis = useRef(false)
  const lien = useRef(-1)
  /** les attentions déjà montrées, jusqu'à cet instant */
  const [montrees, setMontrees] = useState(0)
  const maison = state?.family.id
  const avant = useRef(maison)

  useEffect(() => {
    const frais = (e: Event) => {
      if (attend.current !== null && (e as CustomEvent<number>).detail >= attend.current) setLu((n) => n + 1)
    }
    const voir = () => {
      if (document.visibilityState !== 'visible') return void (parti.current = Date.now())
      // (la lecture du retour part au même instant : une seconde de marge)
      if (parti.current && Date.now() - parti.current >= ABSENCE_MS) attend.current = Date.now() - 1000
    }
    window.addEventListener('nidoo:frais', frais)
    document.addEventListener('visibilitychange', voir)
    return () => {
      window.removeEventListener('nidoo:frais', frais)
      document.removeEventListener('visibilitychange', voir)
    }
  }, [])

  // une autre de mes maisons : ce que j'y ai reçu
  useEffect(() => {
    if (maison && avant.current && avant.current !== maison) {
      setDepuis(null)
      attend.current = 0
      setLu((n) => n + 1)
    }
    if (maison) avant.current = maison
  }, [maison])

  const vu = useRef({ state, dessins, libre, filVu })
  vu.current = { state, dessins, libre, filVu }
  useEffect(() => {
    const { state, dessins, libre, filVu } = vu.current
    if (!lu || !pret || !state || attend.current === null || document.visibilityState !== 'visible') return
    const pourAutreChose = lien.current >= parti.current
    // il s'ouvrira dès qu'on aura fini, sans rien interrompre
    if (!pourAutreChose && (!libre || occupe())) {
      const t = window.setTimeout(() => setLu((n) => n + 1), 700)
      return () => window.clearTimeout(t)
    }
    attend.current = null
    const tout = marquesDe(state, dessins)
    const m = lire(state) ?? { a: 0, b: filVu ? Date.parse(filVu) || tout.b : tout.b }
    remis.current = pourAutreChose
    if (remis.current) return
    if (duNouveau(recus(state, dessins, m), m)) setDepuis(m)
    else ecrire(state, { a: Math.max(m.a, tout.a), b: tout.b })
  }, [lu, pret])

  // l'appli est sous les yeux : ce qui arrive en direct se voit déjà (une attention, elle, attend toujours)
  useEffect(() => {
    if (!state || attend.current !== null || remis.current || depuis || document.visibilityState !== 'visible') return
    ecrire(state, { a: lire(state)?.a ?? 0, b: marquesDe(state, []).b })
  }, [state, depuis])

  return {
    lignes: depuis && state ? recus(state, dessins, depuis) : null,
    montrees,
    /** le récap est refermé, ou on est allé voir : tout est vu */
    fermer: useCallback(() => {
      const { state, dessins } = vu.current
      if (state) {
        const m = marquesDe(state, dessins)
        ecrire(state, m)
        setMontrees(m.a)
      }
      setDepuis(null)
    }, []),
    /** les attentions sont ouvertes autrement (la carte de l'accueil, le widget) */
    attentionsVues: useCallback(() => {
      const { state, dessins } = vu.current
      if (state) ecrire(state, { a: marquesDe(state, dessins).a, b: lire(state)?.b ?? marquesDe(state, []).b })
    }, []),
    /** une notification ou un widget ouvre l'appli : il passe devant */
    pourAutreChose: useCallback(() => {
      lien.current = Date.now()
      window.dispatchEvent(new Event(AUTRE_CHOSE))
      setDepuis((d) => {
        if (d) remis.current = true
        return null
      })
    }, []),
  }
}

/** Être prévenu la prochaine fois : seulement si l'iPhone ne le fait pas encore. */
function Prevenir() {
  // (relu au retour des Réglages de l'iPhone : rallumées là-bas, la ligne s'en va)
  const notifs = useNotifications()
  const [etat, setEtat] = useState<'a-demander' | 'non' | null>(null)
  useEffect(() => {
    let la = true
    if (!Capacitor.isNativePlatform()) {
      if (typeof Notification !== 'undefined' && notifs !== 'oui' && Notification.permission === 'default') setEtat('a-demander')
      return
    }
    void autorisationNotifications().then((r) => { if (la) setEtat(r === 'a-demander' || r === 'non' ? r : null) })
    return () => void (la = false)
  }, [notifs])
  if (!etat) return null
  const bouton = 'presse -my-1 flex min-h-11 shrink-0 items-center px-1 text-sous font-bold text-teinte-fonce'
  return (
    <div className="mt-3 flex items-center gap-3 px-3">
      <Art name="picto-cloche" size={28} />
      <p className="min-w-0 flex-1 text-sous text-brume">Être prévenu tout de suite</p>
      {etat === 'non'
        ? <a href="app-settings:" onClick={() => tap()} className={bouton}>Réglages</a>
        : <button type="button" onClick={() => (tap(), void demanderNotifications().then(() => setEtat(null)))} className={bouton}>Activer</button>}
    </div>
  )
}

function Ligne({ r, state, onOuvrir, i }: { r: Recu; state: FamilyState; onOuvrir: () => void; i: number }) {
  const gens = r.de.flatMap((id) => state.members.find((m) => m.id === id) ?? [])
  const noms = gens.length ? (gens.length > 2 ? `${gens[0].display_name} et ${gens.length - 1} autres` : gens.map((m) => m.display_name).join(' et ')) : 'Un proche'
  return (
    <button type="button" onClick={onOuvrir} className="presse geste-touche anim-monte flex min-h-[72px] w-full items-center gap-3 rounded-groupe bg-carte p-3 text-left shadow-carte" style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }}>
      <span className="relative shrink-0">
        {gens[0] ? <Avatar m={gens[0]} size={46} /> : <Art name="geste-coeur" size={46} />}
        {gens[1] && <span className="absolute -bottom-1 -right-1.5 rounded-full ring-2 ring-white"><Avatar m={gens[1]} size={24} /></span>}
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-corps leading-snug"><b className="font-bold">{noms}</b> {r.dit}</span>
        {/* ce que c'est ; sinon, quand (les deux ensemble se coupaient) */}
        <span className="mt-0.5 line-clamp-2 text-note text-brume">{r.detail ?? Ago(new Date(r.quand).toISOString())}</span>
      </span>
      {r.dessin || r.image ? (
        <span className="relative shrink-0">
          <span className="block h-[50px] w-[50px] overflow-hidden rounded-[13px] bg-teinte-doux">
            {r.dessin && !r.dessin.photo_url
              ? <DrawingCanvas data={r.dessin.data} id={r.dessin.id} className="h-full w-full object-cover" />
              : <img src={r.dessin?.photo_url ?? r.image} alt="" loading="lazy" className="h-full w-full object-cover" />}
          </span>
          {r.plus && <span className="absolute -bottom-1 -right-1 rounded-full bg-carte px-1.5 text-[11px] font-bold leading-[18px] text-encre shadow-carte">+{r.plus}</span>}
        </span>
      ) : r.art && <Art name={r.art} size={44} className="shrink-0" />}
    </button>
  )
}

export function AbsenceSheet({ lignes, state, onOuvrir, onClose }: { lignes: Recu[]; state: FamilyState; onOuvrir: (ou: Ou) => void; onClose: () => void }) {
  const attentions = lignes.filter((l) => l.ou.k === 'attentions')
  const fil = lignes.find((l) => l.ou.k === 'publication')
  const suite = attentions.length ? { label: attentions.length > 1 || attentions[0].detail ? 'Tout découvrir' : 'Découvrir', go: () => onOuvrir(attentions.length > 1 ? { k: 'attentions' } : attentions[0].ou) } : fil ? { label: 'Voir dans le fil', go: () => onOuvrir(fil.ou) } : { label: 'C’est vu', go: onClose }
  return (
    <Sheet title="Pendant ton absence" onClose={onClose} footer={<Btn onClick={() => (select(), suite.go())}>{suite.label}</Btn>}>
      <div className="space-y-2">
        {lignes.map((r, i) => <Ligne key={r.id} r={r} i={i} state={state} onOuvrir={() => (tap(), onOuvrir(r.ou))} />)}
      </div>
      <Prevenir />
    </Sheet>
  )
}
