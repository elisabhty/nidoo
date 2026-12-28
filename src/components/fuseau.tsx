// « Tu sembles ne plus être sur le même fuseau horaire » (Elisa, 26 déc.) : à l'ouverture de Nidoo loin de la maison, les deux
// heures côte à côte, et une seule question : en voyage, ou on habite ici maintenant ? Une fois par endroit. Les règles : lib/fuseau.ts.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { ailleurs, aVille, dejaDit, direVu, etatFuseau, EVT_FUSEAU, fuseauPerso, lireA, maisonIci, oublierVu, type Ailleurs } from '../lib/fuseau'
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
    void fuseauADonner(state.endroits, fuseau ?? null).then((f) => (f && la ? api.reglerFuseau(id, f.zone, f.trouve).then(() => reload()) : undefined)).catch(() => undefined)
    return () => { la = false }
  }, [donner, id, fuseau, ou1]) // eslint-disable-line react-hooks/exhaustive-deps
  const habiter = () => {
    setOu(null)
    maisonIci()
    // sans adresse sur la Carte, la maison suit son responsable ; avec une adresse, c'est elle qui dit où elle est
    const ici = fuseauDici()
    if (donner && !adresse && ici) void api.reglerFuseau(id, ici).then(() => reload()).catch(() => undefined)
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
