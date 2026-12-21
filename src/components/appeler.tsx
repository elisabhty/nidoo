// Appeler, écrire, donner son numéro (Elisa, 1ᵉʳ déc. : « mettre le numéro là où il y aurait besoin ») : les numéros
// des proches (chacun donne le sien) et ceux de nos lieux (la crèche, l'école). tel: et sms: ouvrent Téléphone et
// Messages ; l'appli ne compose rien toute seule.
import { ChevronDown, MessageCircle, Phone } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState, type MutableRefObject, type Ref } from 'react'
import { select, success, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import { composerNumero, lienAppel, lienMessage, numeroAvecDrapeau, numeroCanonique, numeroPropre, numeroValable, PAYS, partieNationale, paysDe, type Pays } from '../lib/telephone'
import { paysParDefaut } from '../lib/pays'
import { Btn, confirmer, Sheet } from './ui'

/** Un rond vert « Appeler » (listes, fiche sur la carte). */
export function RondAppel({ numero, nom, size = 36 }: { numero: string; nom: string; size?: number }) {
  return (
    <a
      href={lienAppel(numero)}
      onClick={() => tap()}
      aria-label={`Appeler ${nom}`}
      className="presse cible flex shrink-0 items-center justify-center rounded-full bg-vert-doux text-vert-fonce"
      style={{ width: size, height: size }}
    >
      <Phone size={Math.round(size * 0.44)} strokeWidth={2.5} aria-hidden="true" />
    </a>
  )
}

/** Appeler et écrire, côte à côte, avec le numéro dessous (la fiche d'un proche). */
/** sansNumero : le numéro est déjà écrit juste au-dessus (la fiche d'un proche, sa ligne « Téléphone ») */
export function AppelerEcrire({ numero, nom, className = '', sansNumero = false }: { numero: string; nom: string; className?: string; sansNumero?: boolean }) {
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
      {!sansNumero && <p className="mt-1.5 text-center text-note text-brume">{numeroAvecDrapeau(numero)}</p>}
    </div>
  )
}

/** Le champ d'un numéro (le mien, celui d'un lieu, un contact d'urgence) : le drapeau et l'indicatif devant (Elisa,
 *  3 déc. : « les numéros en +…, avec le drapeau à côté »), la France d'office ; on change de pays en touchant le
 *  drapeau, et un numéro tapé ou collé avec son + (ou rempli par l'iPhone) choisit son pays tout seul. Le clavier des
 *  chiffres, et « incomplet » dit sans crier. valeur / onChange : le numéro entier, « +33612345678 » ('' : vide).
 *  erreur : ce qui ne va pas, vu d'ailleurs (« Maman a déjà ce numéro »). */
export function ChampNumero({ valeur, onChange, label, aide, placeholder = '6 12 34 56 78', autoFocus = false, facultatif = false, surCarte = false, erreur, inputRef }: {
  valeur: string; onChange: (v: string) => void; label: string; aide?: string
  /** ce qu'on lit dans le champ vide, après l'indicatif français */
  placeholder?: string
  autoFocus?: boolean; facultatif?: boolean
  /** posé sur une carte blanche : le fond gris clair des champs, sans trait (comme l'adresse) */
  surCarte?: boolean
  erreur?: string | null
  inputRef?: Ref<HTMLInputElement>
}) {
  const id = useId()
  const [pays, setPays] = useState<Pays>(() => paysDe(valeur) ?? paysParDefaut())
  const [saisie, setSaisie] = useState(() => partieNationale(valeur, paysDe(valeur) ?? paysParDefaut()))
  const [vu, setVu] = useState(false)
  // le clavier dès que la fenêtre s'ouvre, sans faire défiler ce qu'il y a derrière (autoFocus le faisait : la page
  // sautait pendant que « Mon numéro » montait ; comme useFocusPose)
  const champ = useRef<HTMLInputElement | null>(null)
  const poserChamp = useCallback((el: HTMLInputElement | null) => {
    champ.current = el
    if (typeof inputRef === 'function') inputRef(el)
    else if (inputRef) (inputRef as MutableRefObject<HTMLInputElement | null>).current = el
  }, [inputRef])
  useEffect(() => {
    if (autoFocus) champ.current?.focus({ preventScroll: true })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // le dernier numéro envoyé : si la valeur change d'ailleurs (un proche choisi, le répertoire), le champ la reprend
  const envoye = useRef(valeur)
  useEffect(() => {
    if (valeur === envoye.current) return
    envoye.current = valeur
    const p = paysDe(valeur) ?? paysParDefaut()
    setPays(p)
    setSaisie(partieNationale(valeur, p))
  }, [valeur])
  const envoyer = (p: Pays, s: string) => {
    const v = composerNumero(p, s)
    envoye.current = v
    onChange(v)
  }
  const taper = (texte: string) => {
    // tapé avec son indicatif : son pays passe devant, et le champ ne garde que la suite
    if (/^\s*(\+|00)/.test(texte)) {
      const complet = composerNumero(pays, texte)
      const p = paysDe(complet)
      if (p) {
        const reste = partieNationale(complet, p)
        setPays(p)
        setSaisie(reste)
        return envoyer(p, reste)
      }
    }
    setSaisie(texte)
    envoyer(pays, texte)
  }
  const choisirPays = (code: string) => {
    const p = PAYS.find((x) => x.code === code) ?? paysParDefaut()
    select()
    setPays(p)
    envoyer(p, saisie)
  }
  const complet = composerNumero(pays, saisie)
  const faux = vu && !!complet && !numeroValable(complet)
  const dit = erreur || (faux ? 'Il manque des chiffres à ce numéro.' : null)
  // un indicatif tapé que l'on ne connaît pas : plus de drapeau devant, le numéro se lit tel quel
  const indicatif = !/^\s*(\+|00)/.test(saisie)
  return (
    <div>
      <div className={`flex items-baseline justify-between gap-3 ${surCarte ? 'mb-2.5' : 'mb-1.5 px-1'}`}>
        <label htmlFor={id} className={`text-corps text-encre ${surCarte ? 'font-bold' : 'font-semibold'}`}>{label}</label>
        {facultatif && <span className="text-note text-brume">Facultatif</span>}
      </div>
      <div className={`flex h-[52px] items-center rounded-[14px] border focus-within:ring-2 ${surCarte ? 'bg-doux' : 'bg-carte'} ${dit ? 'border-peche focus-within:border-peche focus-within:ring-peche/15' : `${surCarte ? 'border-transparent' : 'border-[#E3DFEB]'} focus-within:border-teinte focus-within:ring-teinte/15`}`}>
        {indicatif && (
          <span className="relative flex h-full shrink-0 items-center">
            <span className="pointer-events-none flex items-center gap-1.5 pl-3.5 pr-2 text-corps text-encre" aria-hidden="true">
              <span className="text-[20px] leading-none">{pays.drapeau}</span>+{pays.indicatif}
              <ChevronDown size={14} strokeWidth={2.6} className="text-brume" />
            </span>
            {/* la liste des pays de l'iPhone, sous le drapeau (un vrai menu : VoiceOver le lit) */}
            <select
              value={pays.code}
              onChange={(e) => choisirPays(e.target.value)}
              aria-label={`Pays du numéro : ${pays.nom}, +${pays.indicatif}`}
              className="absolute inset-0 cursor-pointer appearance-none opacity-0"
              style={{ fontSize: 16 }}
            >
              {PAYS.map((p) => (
                <option key={p.code} value={p.code}>{`${p.drapeau} ${p.nom} (+${p.indicatif})`}</option>
              ))}
            </select>
            <span className="h-6 w-px bg-[#E3DFEB]" aria-hidden="true" />
          </span>
        )}
        <input
          ref={poserChamp}
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          enterKeyHint="done"
          placeholder={pays.code === 'FR' ? placeholder : 'Numéro'}
          maxLength={24}
          value={saisie}
          onChange={(e) => taper(e.target.value)}
          onBlur={() => setVu(true)}
          aria-invalid={!!dit || undefined}
          aria-describedby={`${id}-aide`}
          className={`h-full min-w-0 flex-1 rounded-[14px] bg-transparent text-corps text-encre outline-hidden placeholder:text-brume ${indicatif ? 'pl-2.5 pr-4' : 'px-4'}`}
        />
      </div>
      {dit ? (
        <p id={`${id}-aide`} role="alert" className="anim-entre mt-1.5 px-1 text-note font-semibold text-peche-fonce">{dit}</p>
      ) : aide ? (
        <p id={`${id}-aide`} className="mt-1.5 px-1 text-note text-brume">{aide}</p>
      ) : (
        <p id={`${id}-aide`} className="sr-only">{indicatif ? `Indicatif +${pays.indicatif}, ${pays.nom}.` : ''}</p>
      )}
    </div>
  )
}

/** « Mon numéro » (Famille › Réglages) : je le donne, la famille peut m'appeler depuis ma fiche et la carte. */
export function MonNumeroSheet({ onClose }: { onClose: () => void }) {
  const { state, run } = useHome()
  const { me } = state
  const [valeur, setValeur] = useState(numeroCanonique(me.telephone) ?? '')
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
          className="presse mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[18px] bg-rouge/8 text-corps font-semibold text-rouge"
        >
          Retirer mon numéro
        </button>
      )}
    </Sheet>
  )
}
