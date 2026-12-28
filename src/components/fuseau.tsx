// « Tu sembles ne plus être sur le même fuseau horaire » (Elisa, 26 déc.) : à l'ouverture de Nidoo loin de la maison, les deux
// heures côte à côte, et une seule question : en voyage, ou on habite ici maintenant ? Une fois par endroit. Les règles : lib/fuseau.ts.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { ailleurs, aVille, decalage, dejaDit, direVu, etatFuseau, EVT_FUSEAU, fuseauPerso, lireA, maisonIci, oublierVu, villeDite, type Ailleurs } from '../lib/fuseau'
import { fuseauDici } from '../lib/nuits'
import { fuseauADonner, retenirMaison } from '../lib/ouEstLaMaison'
import { useHome } from '../lib/store'
import type { FamilyState } from '../lib/types'
import { timeLabel } from '../lib/util'
import { Btn, Sheet } from './ui'

const suivre = (f: () => void) => {
  window.addEventListener(EVT_FUSEAU, f)
  document.addEventListener('visibilitychange', f)
  return () => {
    window.removeEventListener(EVT_FUSEAU, f)
    document.removeEventListener('visibilitychange', f)
  }
}
/** Loin de la maison ? Ce qui l'affiche se redessine quand la réponse change (l'avion s'est posé, « J'habite ici »). */
export function useAilleurs(): Ailleurs | null {
  const cle = useSyncExternalStore(suivre, etatFuseau, () => '')
  const [ici, maison] = cle.split('|')
  return cle ? { ici, maison } : null
}

const occupe = () => !!document.activeElement?.matches('input, textarea, [contenteditable="true"]') || Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]')).some((d) => d.getClientRects().length > 0)

function Horloge({ zone, ou, image, maintenant }: { zone: string; ou: string; image: string; maintenant: Date }) {
  const la = lireA(maintenant, zone)
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center rounded-groupe bg-carte px-2 pb-4 pt-3 text-center shadow-carte">
      <img src={image} alt="" className="h-[54px] w-[54px] object-contain" />
      <span className="mt-1.5 text-note font-semibold text-brume">{ou}</span>
      <span className="font-rond text-[30px] font-bold leading-tight tabular-nums">{timeLabel(la)}</span>
      <span className="mt-0.5 text-note leading-snug text-brume text-balance">{aVille(zone)}</span>
      <span className="text-note leading-snug text-brume">{la.toLocaleDateString('fr-FR', { weekday: 'long' })}</span>
    </div>
  )
}

/** « Garder l'heure de Paris » : on ne repose pas la question pour cet endroit-là. */
const cleRefus = (id: string, zone: string) => `nidoo.fuseau.garde.${id}.${zone}`
const refuse = (id: string, zone: string) => { try { return localStorage.getItem(cleRefus(id, zone)) === '1' } catch { return false } }
const refuser = (id: string, zone: string) => { try { localStorage.setItem(cleRefus(id, zone), '1') } catch { /* il le redemandera */ } }

/** `libre` : rien d'autre n'accueille (l'installation, une attention, « Pendant ton absence »). */
export function MessageFuseau({ state, libre }: { state: FamilyState; libre: boolean }) {
  const [ou, setOu] = useState<Ailleurs | null>(null)
  const [maintenant, setMaintenant] = useState(() => new Date())
  // en voyage, c'est loin de chez moi : ouvrir la maison de Casablanca depuis Paris n'est pas un voyage
  const { api, reload } = useHome()
  const voyage = () => ailleurs(new Date(), undefined, fuseauPerso())
  const cle = useSyncExternalStore(suivre, () => { const a = voyage(); return a ? `${a.ici}|${a.maison}` : '' }, () => '')
  // la maison d'abord, la question ensuite
  const [sue, setSue] = useState(false)
  useEffect(() => { void retenirMaison(state.endroits).finally(() => setSue(true)) }, [state.family.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // la maison elle-même : sa journée change à minuit chez elle, pas à Paris (28 déc.). Un responsable la donne, sans rien lui demander.
  const { id, fuseau } = state.family, adresse = state.endroits.find((e) => e.nom.trim().toLowerCase() === 'maison'), ou1 = adresse ? `${adresse.lat},${adresse.lon}` : ''
  const donner = sue && fuseau !== undefined && state.me.role === 'responsable'
  useEffect(() => {
    if (!donner) return
    let la = true
    void fuseauADonner(state.endroits, fuseau ?? null).then((f) => {
      if (!f || !la) return
      if (!f.demander) return api.reglerFuseau(id, f.zone, true).then(() => reload())
      // l'adresse de la maison dit un autre pays : on demande, une fois ; sans réponse, rien ne change
      if (!refuse(id, f.zone)) setDemenage({ zone: f.zone, pour: 'adresse' })
    }).catch(() => undefined)
    return () => { la = false }
  }, [donner, id, fuseau, ou1]) // eslint-disable-line react-hooks/exhaustive-deps
  /** la maison change-t-elle d'heure pour tout le monde ? Une autre question, à part, et jamais d'office */
  const [demenage, setDemenage] = useState<{ zone: string; pour: 'moi' | 'adresse' } | null>(null), [enCours, setEnCours] = useState(false), [souci, setSouci] = useState(false)
  const habiter = () => {
    // « J'habite ici maintenant » : pour ce téléphone. La maison, elle, garde son heure tant qu'on ne dit pas qu'elle a déménagé
    maisonIci()
    const ici = fuseauDici()
    setOu(null)
    if (donner && !adresse && ici && fuseau && decalage(fuseau, new Date()) !== null && fuseau !== ici && !refuse(id, ici)) setDemenage({ zone: ici, pour: 'moi' })
  }
  const garderHeure = () => { if (demenage) refuser(id, demenage.zone); setDemenage(null); setSouci(false) }
  const changerHeure = async () => {
    if (!demenage) return
    setEnCours(true); setSouci(false)
    try { await api.reglerFuseau(id, demenage.zone, false, fuseau ?? null); await reload(); setDemenage(null) } catch { setSouci(true) } finally { setEnCours(false) }
  }
  useEffect(() => {
    const a = voyage()
    if (!a) {
      setOu(null)
      return oublierVu()
    }
    if (!libre || !sue || dejaDit(a)) return
    // il attend qu'on ait fini, sans rien interrompre
    const t = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || occupe()) return
      window.clearInterval(t)
      setMaintenant(new Date())
      setOu(a)
    }, 900)
    return () => window.clearInterval(t)
  }, [cle, libre, sue])
  if (demenage && libre && fuseau) return (
    <Sheet title="L’heure de la maison" onClose={garderHeure} footer={<div className="space-y-2.5"><Btn onClick={garderHeure}>{`Garder l’heure de ${villeDite(fuseau)}`}</Btn><Btn kind="gris" disabled={enCours} onClick={() => void changerHeure()}>{enCours ? 'Un instant…' : `Toute la maison a déménagé`}</Btn></div>}>
      <p className="px-2 text-center font-rond text-titre3 font-bold leading-snug text-balance">{demenage.pour === 'adresse' ? 'L’adresse de la maison est dans un autre pays' : 'Et le reste de la maison ?'}</p>
      <div className="mt-4 flex gap-2.5">
        <Horloge zone={fuseau} ou="Aujourd’hui" image="./art/maison-maison.webp" maintenant={maintenant} />
        <Horloge zone={demenage.zone} ou={demenage.pour === 'adresse' ? 'À cette adresse' : 'Ici'} image="./art/stickers/avion.webp" maintenant={maintenant} />
      </div>
      <p className="mt-4 px-2 text-center text-sous leading-snug text-brume text-pretty">Les rappels, les tâches du jour et les jeux suivent l’heure de la maison, pour toute la famille. Ne la change que si vous habitez vraiment là-bas. Un planning de garde déjà accepté garde son heure.</p>
      {souci && <p role="alert" className="mt-3 rounded-2xl bg-peche-doux px-3.5 py-2.5 text-center text-sous text-peche-fonce">Pas de réseau : réessaie dans un instant.</p>}
    </Sheet>
  )
  if (!ou) return null
  const fermer = () => (direVu(ou), setOu(null))
  return (
    <Sheet title="En voyage ?" onClose={fermer} footer={
      <div className="space-y-2.5">
        <Btn onClick={fermer}>Je suis en voyage</Btn>
        <Btn kind="gris" onClick={habiter}>J’habite ici maintenant</Btn>
      </div>
    }>
      <p className="px-2 text-center font-rond text-titre3 font-bold leading-snug text-balance">Tu sembles ne plus être sur le même fuseau horaire</p>
      <div className="mt-4 flex gap-2.5">
        <Horloge zone={ou.ici} ou="Ici" image="./art/stickers/avion.webp" maintenant={maintenant} />
        <Horloge zone={ou.maison} ou="À la maison" image="./art/maison-maison.webp" maintenant={maintenant} />
      </div>
      <p className="mt-4 px-2 text-center text-sous leading-snug text-brume text-pretty">Ton agenda montre les deux heures. Pour un nouveau rendez‑vous, tu choisis laquelle.</p>
    </Sheet>
  )
}
