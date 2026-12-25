// Réglages › « Sauvegarder mon compte » : relier Apple ou Google au compte de cet iPhone, sans rien perdre de sa maison
// (Elisa, 22 déc.). Avant, on y laissait son e-mail, mais aucune page ne permettait de revenir avec.
import { Check, LockKeyhole, LogOut } from 'lucide-react'
import { useEffect, useState } from 'react'
import { connexionsOuvertes, peutSeConnecter } from '../lib/connexion'
import { garderDernier } from '../lib/dernierCompte'
import { NOMS, souciConnexion, type Fournisseur } from '../lib/connexionRegles'
import { success, tap, warn } from '../lib/haptic'
import { NATIF_IOS } from '../lib/pont'
import { useStore } from '../lib/store'
import type { Compte } from '../lib/types'
import { oublierRappelsMaisons } from '../lib/rappelsMaisons'
import { errorText } from '../lib/util'
import { BoutonsConnexion, LogoCompte } from './connexion'
import { confirmer, Row, Sheet } from './ui'

export function CompteSheet({ compte, relie, onClose }: { compte: Compte | null; relie: (c: Compte) => void; onClose: () => void }) {
  const { api, connecter, state } = useStore()
  const [attente, setAttente] = useState<Fournisseur | null>(null)
  const [neuf, setNeuf] = useState(false)
  const [souci, setSouci] = useState<{ texte: string; n: number } | null>(null)
  const dire = (texte: string) => (warn(), setSouci((x) => ({ texte, n: (x?.n ?? 0) + 1 })))
  const peut = peutSeConnecter()
  useEffect(() => { if (peut) void connexionsOuvertes().catch(() => undefined) }, [peut])
  const chez = compte?.fournisseur

  const relier = async (f: Fournisseur) => {
    tap()
    setSouci(null)
    setAttente(f)
    try {
      if (await connecter(f, true)) {
        success()
        setNeuf(true)
        if (state) garderDernier({ chez: f, prenom: state.me.display_name, avatar: state.me.avatar, maison: state.family.name, type: state.family.house_type, responsable: state.me.role === 'responsable' })
        relie(await api.compte().catch(() => ({ fournisseur: f, email: null })))
      }
    } catch (e) {
      dire(souciConnexion(e, f))
    }
    setAttente(null)
  }
  const partir = async () => {
    if (!chez) return
    const ok = await confirmer({
      title: 'Te déconnecter de cet iPhone ?',
      message: `Ta maison t’attend. Pour y revenir : « Rentrer chez moi », puis « Continuer avec ${NOMS[chez]} ».`,
      confirm: 'Me déconnecter',
      // rien ne s'efface : pas de corbeille ni de rouge
      icone: <LogOut size={24} strokeWidth={2.3} />,
    })
    if (!ok) return
    try {
      await api.deconnecter()
      await oublierRappelsMaisons()
      try { localStorage.removeItem('nidoo.maison') } catch { /* rien */ }
      window.location.reload()
    } catch (e) {
      dire(errorText(e))
    }
  }

  return (
    <Sheet title="Sauvegarder mon compte" onClose={onClose}>
      {chez ? <>
        <div key="relie" className={neuf ? 'anim-entre' : undefined}>
          <div className="groupe carte-evt">
            <div className="flex min-h-[64px] items-center gap-3 px-4 py-3" role={neuf ? 'status' : undefined}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-black shadow-[inset_0_0_0_1px_rgba(60,40,110,.14)] [&_svg]:h-5 [&_svg]:w-5"><LogoCompte de={chez} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-corps font-semibold text-encre">Relié à {NOMS[chez]}</span>
                {compte?.email && <span className="block text-note break-words text-brume">{/privaterelay/.test(compte.email) ? 'Adresse e-mail masquée' : compte.email}</span>}
              </span>
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full bg-vert text-white ${neuf ? 'anim-pop' : ''}`} aria-hidden="true"><Check size={14} strokeWidth={3.4} /></span>
            </div>
          </div>
          <p className="mt-2.5 px-1 text-note text-brume">Sur un nouvel iPhone, touche « J’ai déjà un compte » : ta maison revient avec toi.</p>
        </div>
        {peut && <div className="groupe carte-evt mt-4"><Row icon={<LogOut size={16} strokeWidth={2.4} />} danger label="Me déconnecter de cet iPhone" chevron={false} last onClick={() => void partir()} /></div>}
      </> : peut ? <>
        <p className="mx-auto mb-4 max-w-[34ch] text-center text-sous text-brume text-balance">Relie Apple ou Google pour retrouver ta maison si tu changes d’iPhone.</p>
        <BoutonsConnexion attente={attente} choisir={(f) => void relier(f)} />
        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-note text-brume"><LockKeyhole size={14} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />Ta famille ne voit pas ton adresse e-mail.</p>
      </> : (
        <p className="text-center text-sous text-brume text-balance">{NATIF_IOS ? 'Installe la dernière version de Nidoo pour relier ton compte à Apple ou Google.' : 'Ton compte se relie à Apple ou Google depuis l’appli Nidoo, sur ton iPhone.'}</p>
      )}
      {souci && <p key={souci.n} role="alert" className="secoue mt-3 px-1 text-center text-note font-semibold text-peche-fonce">{souci.texte}</p>}
    </Sheet>
  )
}
