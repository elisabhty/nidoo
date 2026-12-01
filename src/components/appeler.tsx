// Appeler, écrire, donner son numéro (Elisa, 1ᵉʳ déc. : « mettre le numéro là où il y aurait besoin ») : les numéros
// des proches (chacun donne le sien) et ceux de nos lieux (la crèche, l'école). tel: et sms: ouvrent Téléphone et
// Messages ; l'appli ne compose rien toute seule.
import { MessageCircle, Phone } from 'lucide-react'
import { useId, useState } from 'react'
import { success, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import { afficherNumero, lienAppel, lienMessage, numeroPropre, numeroValable } from '../lib/telephone'
import { Btn, confirmer, Sheet } from './ui'

/** Un rond vert « Appeler » (listes, fiche sur la carte). */
export function RondAppel({ numero, nom, size = 36 }: { numero: string; nom: string; size?: number }) {
  return (
    <a
      href={lienAppel(numero)}
      onClick={() => tap()}
      aria-label={`Appeler ${nom}`}
      className="presse flex shrink-0 items-center justify-center rounded-full bg-vert-doux text-vert-fonce"
      style={{ width: size, height: size }}
    >
      <Phone size={Math.round(size * 0.44)} strokeWidth={2.5} aria-hidden="true" />
    </a>
  )
}

/** Appeler et écrire, côte à côte, avec le numéro dessous (la fiche d'un proche). */
export function AppelerEcrire({ numero, nom, className = '' }: { numero: string; nom: string; className?: string }) {
  const bouton = 'presse flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[16px] bg-carte text-sous font-semibold text-encre shadow-carte'
  return (
    <div className={className}>
      <div className="flex gap-2">
        <a href={lienAppel(numero)} onClick={() => tap()} aria-label={`Appeler ${nom}`} className={bouton}>
          <Phone size={18} strokeWidth={2.4} className="text-vert-fonce" aria-hidden="true" /> Appeler
        </a>
        <a href={lienMessage(numero)} onClick={() => tap()} aria-label={`Écrire un message à ${nom}`} className={bouton}>
          <MessageCircle size={18} strokeWidth={2.4} className="text-[#2F7FD0]" aria-hidden="true" /> Message
        </a>
      </div>
      <p className="mt-1.5 text-center text-note text-brume">{afficherNumero(numero)}</p>
    </div>
  )
}

/** Le champ d'un numéro (le mien, celui d'un lieu) : le clavier des chiffres, et « incomplet » dit sans crier. */
export function ChampNumero({ valeur, onChange, label, aide, placeholder = '06 12 34 56 78', autoFocus = false, facultatif = false, surCarte = false }: {
  valeur: string; onChange: (v: string) => void; label: string; aide?: string; placeholder?: string; autoFocus?: boolean; facultatif?: boolean
  /** posé sur une carte blanche : le fond gris clair des champs, sans trait (comme l'adresse) */
  surCarte?: boolean
}) {
  const id = useId()
  const [vu, setVu] = useState(false)
  const faux = vu && !!valeur.trim() && !numeroValable(valeur)
  return (
    <div>
      <div className={`flex items-baseline justify-between gap-3 ${surCarte ? 'mb-2.5' : 'mb-1.5 px-1'}`}>
        <label htmlFor={id} className={`text-corps text-encre ${surCarte ? 'font-bold' : 'font-semibold'}`}>{label}</label>
        {facultatif && <span className="text-note text-brume">Facultatif</span>}
      </div>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        autoFocus={autoFocus}
        enterKeyHint="done"
        placeholder={placeholder}
        maxLength={24}
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setVu(true)}
        aria-invalid={faux || undefined}
        aria-describedby={`${id}-aide`}
        className={`h-[52px] w-full rounded-[14px] border px-4 text-corps text-encre outline-none placeholder:text-brume focus:ring-2 ${surCarte ? 'bg-doux' : 'bg-carte'} ${faux ? 'border-peche focus:border-peche focus:ring-peche/15' : `${surCarte ? 'border-transparent' : 'border-[#E3DFEB]'} focus:border-teinte focus:ring-teinte/15`}`}
      />
      {faux ? (
        <p id={`${id}-aide`} role="alert" className="anim-entre mt-1.5 px-1 text-note font-semibold text-peche-fonce">Il manque des chiffres à ce numéro.</p>
      ) : (
        aide && <p id={`${id}-aide`} className="mt-1.5 px-1 text-note text-brume">{aide}</p>
      )}
    </div>
  )
}

/** « Mon numéro » (Famille › Réglages) : je le donne, la famille peut m'appeler depuis ma fiche et la carte. */
export function MonNumeroSheet({ onClose }: { onClose: () => void }) {
  const { state, run } = useHome()
  const { me } = state
  const [valeur, setValeur] = useState(afficherNumero(me.telephone))
  const [busy, setBusy] = useState(false)
  const ok = numeroValable(valeur)

  const garder = async (numero: string | null) => {
    if (busy) return
    setBusy(true)
    const n = numeroPropre(numero)
    const fait = await run(
      (a) => a.enregistrerNumero(me.id, n),
      undefined,
      (st) => ({ ...st, me: { ...st.me, telephone: n }, members: st.members.map((m) => (m.id === st.me.id ? { ...m, telephone: n } : m)) }),
    )
    setBusy(false)
    if (!fait) return
    success()
    onClose()
  }

  return (
    <Sheet
      title="Mon numéro"
      cacherBasAuClavier
      onClose={() => !busy && onClose()}
      footer={
        <Btn onClick={() => void garder(valeur)} disabled={busy} manque={!ok ? (valeur.trim() ? 'un numéro complet' : 'ton numéro') : null} onManque={() => document.querySelector<HTMLInputElement>('input[type="tel"]')?.focus()}>
          {busy ? 'Enregistrement…' : 'Enregistrer'}
        </Btn>
      }
    >
      <div className="flex flex-col items-center pt-1 text-center">
        <span className="anim-pop flex h-16 w-16 items-center justify-center rounded-full bg-vert-doux text-vert-fonce" aria-hidden="true">
          <Phone size={28} strokeWidth={2.3} />
        </span>
        <p className="mt-2 max-w-[300px] text-sous text-brume">Ta famille pourra t’appeler ou t’écrire d’un toucher, depuis ta fiche et la carte.</p>
      </div>
      <div className="mt-5">
        <ChampNumero
          valeur={valeur}
          onChange={setValeur}
          label="Numéro"
          aide="Seule ta famille le voit."
          autoFocus={!me.telephone}
        />
      </div>
      {state.numerosPartages === false && (
        <p className="mt-3 px-1 text-note text-brume">Pour l’instant, il reste sur ce téléphone : ta famille le verra très bientôt.</p>
      )}
      {me.telephone && (
        <button
          type="button"
          onClick={async () => {
            if (await confirmer({ title: 'Retirer ton numéro ?', message: 'Ta famille ne pourra plus t’appeler depuis l’appli.', confirm: 'Retirer', destructive: true })) void garder(null)
          }}
          className="presse mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[18px] bg-rouge/[0.08] text-corps font-semibold text-rouge"
        >
          Retirer mon numéro
        </button>
      )}
    </Sheet>
  )
}
