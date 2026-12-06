// « Urgences » (Elisa, 3 déc.) : un petit bouton en haut de la Carte, toujours là sans défiler, qui ouvre une feuille.
// Dans l'ordre : ma position (l'adresse entière, à dire aux secours, à copier ou à partager) ; les secours, le 112 en
// tête ; mes contacts d'urgence et « Prévenir mes contacts » (Messages s'ouvre, le message et ma position déjà écrits,
// rien ne part tout seul) ; les autres numéros utiles, repliés. Chaque numéro appelle d'un toucher (l'iPhone demande
// de confirmer avant de composer). Ma position et mes contacts restent sur ce téléphone.
import { BellRing, BookOpen, BookUser, Check, ChevronDown, ChevronRight, Copy, FlaskConical, LoaderCircle, LocateFixed, MessageCircle, Phone, Plus, RefreshCw, Share, Siren, Users } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { adresseExacte, coordonnees, type AdresseExacte } from '../lib/adresseExacte'
import { doublonDe, enregistrerContact, ecrireContacts, initiale, LIENS, lireContacts, MAX_CONTACTS, retirerContact, sousTitreContact, type ContactUrgence } from '../lib/contactsUrgence'
import { endroitDe } from '../lib/endroits'
import { select, success, tap } from '../lib/haptic'
import { autorisation, ilYA, lirePosition, messagePosition } from '../lib/localisation'
import { partagerTexte } from '../lib/share'
import { useHome } from '../lib/store'
import { afficherNational, lienAppel, lienMessage, memeNumero, numeroAvecDrapeau, numeroCanonique, numeroValable } from '../lib/telephone'
import { DUREE_DERNIERE_POSITION_URGENCE, lienCarte, lienPrevenir, lienUrgence, libelleUrgence, messageDernierePosition, messagePrevenir, messageSms114, SECOURS, UTILES, type ModeUrgences, type Urgence } from '../lib/urgences'
import { partagerAuWidgetUrgences } from '../lib/urgencesWidget'
import { pont } from '../lib/pont'
import { ChampNumero } from './appeler'
import { useCopie } from './copie'
import { IconeEndroit } from './iconeEndroit'
import { Avatar, Btn, Sheet, Switch, Volet } from './ui'

/** Le petit bouton, en haut à droite de la Carte. */
export function BoutonUrgences({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={() => (select(), onClick())}
      aria-haspopup="dialog"
      aria-label="Urgences : les numéros, et mon adresse"
      // ni ton sur ton (le rose pâle se perdait dans le lavande), ni alarmiste (le rouge plein, Elisa, 3 déc.) : une
      // pastille blanche, posée, le mot et la sirène en rouge, un liseré rose
      // sous le doigt, la sirène s'agite un peu
      className="presse urgences-bouton cible flex h-9 items-center gap-1.5 rounded-full bg-carte pl-2.5 pr-3.5 text-sous font-bold text-[#C9252C] shadow-[0_2px_8px_-3px_rgba(201,37,44,0.35)] ring-1 ring-[#F4C9CB]"
    >
      <Siren size={17} strokeWidth={2.4} aria-hidden="true" />
      Urgences
    </button>
  )
}

type Ici = AdresseExacte & { lat: number; lon: number; precision: number | null; quand: string }
const adresseDe = (i: Ici | null) => (i ? [i.rue, i.ville].filter(Boolean).join(', ') || null : null)

/** Ma position actuelle : l'adresse entière (numéro, code postal), un de nos lieux si j'y suis, les coordonnées ;
 *  à copier ou à partager. */
type EtatPosition = 'attente' | 'cherche' | 'ok' | 'erreur'

function MaPositionActuelle({ ici, setIci, etat, setEtat }: {
  ici: Ici | null; setIci: (i: Ici) => void; etat: EtatPosition; setEtat: (e: EtatPosition) => void
}) {
  const { state, api } = useHome()
  const [erreur, setErreur] = useState('')
  const requete = useRef(0)
  const boutonCopie = useRef<HTMLButtonElement>(null)
  const { copie, copier } = useCopie()
  const demo = api.mode === 'local'
  const chercher = async () => {
    if (demo) return
    const id = ++requete.current
    setEtat('cherche')
    try {
      const p = await lirePosition({ maximumAge: 0 })
      const quand = new Date().toISOString()
      const a = (await adresseExacte(p.lat, p.lon)) ?? { rue: p.lieu ?? null, ville: p.ville ?? null }
      if (id !== requete.current) return
      setIci({ ...a, lat: p.lat, lon: p.lon, precision: p.precision ?? null, quand })
      setEtat('ok')
    } catch (e) {
      if (id !== requete.current) return
      setErreur(messagePosition(e))
      setEtat('erreur')
    }
  }
  // Déjà autorisée : elle se cherche toute seule ; sinon, l’utilisateur peut la demander.
  useEffect(() => {
    let annule = false
    const debut = requete.current
    if (!demo) {
      void autorisation().then((a) => {
        if (!annule && requete.current === debut && (a === 'active' || a === 'toujours')) void chercher()
      })
    }
    return () => {
      annule = true
      ++requete.current
    }
  }, [demo]) // eslint-disable-line react-hooks/exhaustive-deps
  const lieu = ici ? endroitDe({ lat: ici.lat, lon: ici.lon, precision_m: ici.precision }, state.endroits) : null
  const adresse = adresseDe(ici)
  const texte = ici ? `${adresse ? `${adresse} ` : ''}(${coordonnees(ici.lat, ici.lon)})` : ''
  const bouton = 'presse relative flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[14px] bg-teinte-doux px-2 text-sous font-bold text-teinte-fonce'

  return (
    <section className="groupe p-4 shadow-carte" aria-labelledby="urgence-ici" aria-busy={etat === 'cherche'}>
      <div className="flex min-h-9 items-center gap-2">
        <LocateFixed size={19} strokeWidth={2.4} className="shrink-0 text-[#2F7FD0]" aria-hidden="true" />
        <h3 id="urgence-ici" className="min-w-0 flex-1 text-corps font-bold">Ma position actuelle</h3>
        {!demo && etat === 'ok' && ici && (
          <button type="button" onClick={() => (tap(), void chercher())} aria-label="Actualiser ma position" className="presse -mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-brume">
            <RefreshCw size={18} strokeWidth={2.4} aria-hidden="true" />
          </button>
        )}
      </div>
      <div aria-live="polite">
        {demo ? (
          <p className="mt-1 text-note text-brume">La position n’est pas partagée en mode démo.</p>
        ) : etat === 'ok' && ici ? (
          // l'adresse se déplie sous le titre (fondu, glissé), là où on l'attendait
          <div className="anim-entre">
            {lieu && (
              <p className="mt-1 flex items-center gap-1 text-sous font-semibold text-teinte-fonce">
                <IconeEndroit nom={lieu.nom} size={14} /> {lieu.nom}
              </p>
            )}
            {ici.rue || ici.ville ? (
              <p className="mt-0.5 break-words font-rond text-titre3 leading-snug text-encre">
                {ici.rue && <span className="block">{ici.rue}</span>}
                {ici.ville && <span className={ici.rue ? 'block text-corps font-semibold' : 'block'}>{ici.ville}</span>}
              </p>
            ) : (
              <p className="mt-0.5 text-corps font-semibold text-encre">Pas d’adresse ici : donne ta position GPS.</p>
            )}
            <p className="mt-1 text-note text-brume">
              {coordonnees(ici.lat, ici.lon)} · {ilYA(ici.quand)}
              {ici.precision != null && ici.precision > 30 && <> · à {Math.round(ici.precision)} m près</>}
            </p>
            <div className="mt-3 flex gap-2">
              {/* copiée : le bouton le dit lui-même, la coche se pose d'un rebond, le fond passe au vert */}
              <button ref={boutonCopie} type="button" onClick={() => void copier(texte, boutonCopie.current)} className={`${bouton} btn-fondu ${copie ? '!bg-vert-doux !text-vert-fonce' : ''}`}>
                {copie ? <Check size={17} strokeWidth={3} aria-hidden="true" className="icone-saute" /> : <Copy size={17} strokeWidth={2.4} aria-hidden="true" />}
                <span key={copie ? 'oui' : 'non'} className="anim-entre">{copie ? 'Copiée' : 'Copier'}</span>
              </button>
              <button type="button" onClick={() => (tap(), void partagerTexte(`Je suis ici : ${adresse ? `${adresse} ` : ''}${lienCarte(ici.lat, ici.lon)}`))} className={bouton}>
                <Share size={17} strokeWidth={2.4} aria-hidden="true" /> Partager
              </button>
            </div>
          </div>
        ) : etat === 'cherche' ? (
          <button type="button" disabled className="mt-2.5 flex min-h-11 items-center gap-2 rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce">
            <RefreshCw size={17} strokeWidth={2.4} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> Je cherche ton adresse…
          </button>
        ) : (
          <>
            <p className={`mt-1 text-note ${etat === 'erreur' ? 'font-semibold text-peche-fonce' : 'text-brume'}`}>
              {etat === 'erreur' ? erreur : 'Ton adresse exacte, à dire aux secours.'}
            </p>
            <button type="button" onClick={() => (tap(), void chercher())} className="presse mt-2.5 flex min-h-11 items-center gap-2 rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce">
              {etat === 'erreur' ? <><RefreshCw size={17} strokeWidth={2.4} aria-hidden="true" /> Réessayer</> : 'Afficher ma position'}
            </button>
          </>
        )}
      </div>
    </section>
  )
}

/** Une liste de numéros, une ligne chacun. */
function ListeNumeros({ liste, sms }: { liste: readonly Urgence[]; sms?: string | null }) {
  return (
    <>
      {liste.map((u, i) => {
        const court = u.numero.length <= 4
        const affiche = afficherNational(u.numero)
        return (
          <a
            key={u.numero}
            href={lienUrgence(u, sms)}
            onClick={() => tap()}
            aria-label={libelleUrgence(u, affiche)}
            // sous le doigt : la ligne s'éclaire, le numéro se soulève, le combiné (ou la bulle) s'agite
            className="presse-ligne ligne-glisse flex w-full items-center gap-3 pl-3.5 text-left"
          >
            <span
              className="vignette flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] font-rond font-extrabold"
              style={{ background: u.fond, color: u.encre, fontSize: u.numero.length > 3 ? 14 : u.numero.length > 2 ? 16 : 19 }}
              aria-hidden="true"
            >
              {court ? u.numero : <FlaskConical size={20} strokeWidth={2.3} />}
            </span>
            <span className={`flex min-h-[64px] min-w-0 flex-1 items-center gap-2 py-2.5 pr-3.5 ${i < liste.length - 1 ? 'border-b border-trait' : ''}`}>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-corps font-semibold">{u.nom}</span>
                <span className="block break-words text-note text-brume">{court ? u.pour : `${affiche} · ${u.pour}`}</span>
              </span>
              <span className="appel-icone flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-vert-doux text-vert-fonce" aria-hidden="true">
                {u.sms ? <MessageCircle size={16} strokeWidth={2.5} /> : <Phone size={16} strokeWidth={2.5} />}
              </span>
            </span>
          </a>
        )
      })}
    </>
  )
}

/** Le contact qu'on ajoute (c : null) ou qu'on modifie, et sa place dans la liste. */
type Fiche = { c: ContactUrgence | null; rang: number }

/** Le répertoire du téléphone : dans l'appli iPhone, la fiche Contacts d'Apple (NidooPlugin.swift : rien à autoriser) ;
 *  sur le web, là où le navigateur sait l'ouvrir (Contact Picker : Chrome sur Android). Dans les deux cas, on ne reçoit
 *  que la personne et le numéro choisis. Ailleurs (Safari), le bouton n'apparaît pas. null : refermé sans choisir. */
type Choisi = { nom: string; numero: string | null } | null
type ContactPicker = { select: (proprietes: string[], options?: { multiple?: boolean }) => Promise<{ name?: string[]; tel?: string[] }[]> }
function repertoire(): (() => Promise<Choisi>) | null {
  const iphone = pont
  if (iphone) {
    return async () => {
      const r = await iphone.choisirContact()
      return r.annule ? null : { nom: r.nom ?? '', numero: r.numero || null }
    }
  }
  if (typeof navigator === 'undefined') return null
  const web = (navigator as Navigator & { contacts?: Partial<ContactPicker> }).contacts
  if (!web || typeof web.select !== 'function') return null
  const picker = web as ContactPicker
  return async () => {
    const [p] = await picker.select(['name', 'tel'], { multiple: false })
    return p ? { nom: p.name?.[0] ?? '', numero: p.tel?.[0] ?? null } : null
  }
}

const CHAMP = 'h-[52px] w-full rounded-[14px] border border-[#E3DFEB] bg-carte px-4 text-corps text-encre outline-none placeholder:text-brume focus:border-teinte focus:ring-2 focus:ring-teinte/15'
const ETIQUETTE = 'mb-1.5 block px-1 text-corps font-semibold text-encre'
/** Les deux façons de ne rien retaper (la famille, le répertoire) : la ligne lilas de l'interface d'Elisa. */
const CHOIX = 'presse flex min-h-[56px] w-full items-center gap-3 rounded-[16px] bg-teinte-doux px-4 text-left text-teinte-fonce'

/** Ajouter ou modifier un contact d'urgence (Elisa, 3 déc., d'après l'interface qu'elle a envoyée) : d'abord un membre
 *  de la famille, sans rien retaper s'il a donné son numéro ; sinon à la main : son nom, son lien avec moi
 *  (facultatif), son téléphone (+33 devant) et s'il est le contact principal, dit en clair. Le premier contact l'est
 *  d'office ; il n'y en a jamais qu'un (c'est celui de tête). Un numéro incomplet, ou déjà dans la liste, ne
 *  s'enregistre pas. Tout en violet : le rouge reste aux urgences et à « Retirer ce contact ». */
function FormulaireContact({ fiche, contacts, onFini }: { fiche: Fiche; contacts: readonly ContactUrgence[]; onFini: (c: ContactUrgence | null, principal: boolean) => void }) {
  const { state } = useHome()
  const id = useId()
  const contact = fiche.c
  const [nom, setNom] = useState(contact?.nom ?? '')
  // le numéro entier (« +33612345678 ») : le champ met le drapeau et l'indicatif devant
  const [numero, setNumero] = useState(() => numeroCanonique(contact?.numero) ?? '')
  const [lien, setLien] = useState(contact?.lien ?? '')
  const [principal, setPrincipal] = useState(contact ? fiche.rang === 0 : !contacts.length)
  const [famille, setFamille] = useState(false)
  const champNom = useRef<HTMLInputElement>(null)
  const champNumero = useRef<HTMLInputElement>(null)

  // il est (ou sera) mon seul contact : forcément le principal
  const seul = !contacts.some((x) => x.id !== contact?.id)
  const enTete = seul || principal
  const valable = numeroValable(numero)
  const doublon = valable ? doublonDe(contacts, numero, contact?.id) : null

  // les proches de la famille (ceux qui ont NIDOO, ou un numéro) ; on prend leur nom et le numéro qu'ils ont donné
  const proches = contact ? [] : state.members.filter((m) => m.id !== state.me.id && (!!m.user_id || !!m.telephone))
  const choisi = proches.find((m) => !!m.telephone && memeNumero(m.telephone, numero) && m.display_name === nom.trim()) ?? null
  const annuaire = contact ? null : repertoire()
  const choisir = (nomChoisi: string, tel: string | null | undefined) => {
    select()
    setNom(nomChoisi.trim().slice(0, 40))
    setNumero(numeroCanonique(tel) ?? '')
    setFamille(false)
    if (!tel) window.setTimeout(() => champNumero.current?.focus(), 60)
  }
  const depuisRepertoire = async () => {
    if (!annuaire) return
    tap()
    try {
      const p = await annuaire()
      // (le numéro réduit à ses chiffres et au + : un répertoire y glisse parfois des espaces ou des marques invisibles)
      if (p) choisir(p.nom.trim() || nom, p.numero?.replace(/[^\d+]/g, '') || null)
    } catch {
      /* refermé sans choisir, ou pas de répertoire ici */
    }
  }

  // ce que dit « Contact principal » : à quoi il sert, et ce que le changer va faire
  const enPlace = contacts[0] && contacts[0].id !== contact?.id ? contacts[0] : null
  const suivant = contact && fiche.rang === 0 ? contacts[1] ?? null : null
  const detail = seul
    ? 'Ton seul contact pour l’instant : il est affiché en premier.'
    : enTete && enPlace
      ? `Affiché en premier, à la place de ${enPlace.nom}.`
      : !enTete && suivant
        ? `${suivant.nom} deviendra le contact principal.`
        : 'Affiché en premier dans tes contacts d’urgence.'

  const manque = !nom.trim() ? 'le nom du contact' : !numero ? 'son téléphone' : !valable ? 'un numéro complet' : doublon ? 'un autre numéro' : null
  const enregistrer = () => {
    if (manque) return
    success()
    onFini({ id: contact?.id ?? `c${Date.now().toString(36)}`, nom: nom.trim(), numero: numeroCanonique(numero) ?? '', ...(lien ? { lien } : {}) }, enTete)
  }

  return (
    <div className="pt-1">
      {(proches.length > 0 || annuaire) && (
        <>
          {proches.length > 0 && (
            <div>
              <button type="button" onClick={() => (tap(), setFamille((o) => !o))} aria-expanded={famille} aria-controls={`${id}-famille`} className={CHOIX}>
                {choisi ? (
                  <span className="flex shrink-0"><Avatar m={choisi} size={32} /></span>
                ) : (
                  <Users size={21} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />
                )}
                <span className="min-w-0 flex-1 truncate text-corps font-semibold">{choisi ? choisi.display_name : 'Choisir un membre de ma famille'}</span>
                <ChevronRight size={19} strokeWidth={2.5} className={`shrink-0 transition-transform duration-300 ${famille ? 'rotate-90' : ''}`} aria-hidden="true" />
              </button>
              <Volet ouvert={famille} deborde={8}>
                <ul id={`${id}-famille`} className="groupe mb-2 mt-2 shadow-carte" aria-label="Ma famille">
                  {proches.map((m, i) => {
                    const tel = m.telephone && numeroValable(m.telephone) ? m.telephone : null
                    const deja = tel ? doublonDe(contacts, tel, contact?.id) : null
                    const pris = choisi?.id === m.id
                    return (
                      <li key={m.id}>
                        <button type="button" disabled={!tel || !!deja} aria-pressed={pris} onClick={() => choisir(m.display_name, tel)} className="presse-ligne flex w-full items-center gap-3 pl-3.5 text-left disabled:opacity-55">
                          <span className="flex shrink-0"><Avatar m={m} size={36} /></span>
                          <span className={`flex min-h-[56px] min-w-0 flex-1 items-center gap-2 py-2 pr-3.5 ${i < proches.length - 1 ? 'border-b border-trait' : ''}`}>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-corps font-semibold">{m.display_name}</span>
                              <span className="block truncate text-note text-brume">{deja ? 'Déjà dans tes contacts' : tel ? numeroAvecDrapeau(tel) : 'N’a pas encore donné son numéro'}</span>
                            </span>
                            {pris && <Check size={18} strokeWidth={3} className="shrink-0 text-teinte" aria-hidden="true" />}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </Volet>
            </div>
          )}
          {annuaire && (
            <button type="button" onClick={() => void depuisRepertoire()} className={`${CHOIX} ${proches.length ? 'mt-2' : ''}`}>
              <BookUser size={21} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-corps font-semibold">Choisir dans mes contacts</span>
              <ChevronRight size={19} strokeWidth={2.5} className="shrink-0" aria-hidden="true" />
            </button>
          )}
          <div className="my-5 flex items-center gap-3 text-note text-brume" aria-hidden="true">
            <span className="h-px flex-1 bg-trait" />
            ou ajouter manuellement
            <span className="h-px flex-1 bg-trait" />
          </div>
        </>
      )}

      <label htmlFor={`${id}-nom`} className={ETIQUETTE}>Nom du contact</label>
      <input
        ref={champNom}
        id={`${id}-nom`}
        value={nom}
        onChange={(e) => setNom(e.target.value)}
        maxLength={40}
        autoComplete="name"
        enterKeyHint="next"
        placeholder="Ex. : Maman, Julie…"
        className={CHAMP}
      />

      <label htmlFor={`${id}-lien`} className={`${ETIQUETTE} mt-4`}>
        Lien avec toi <span className="font-normal text-brume">(facultatif)</span>
      </label>
      <div className="relative">
        <select id={`${id}-lien`} value={lien} onChange={(e) => (select(), setLien(e.target.value))} className={`${CHAMP} appearance-none pr-11 ${lien ? '' : 'text-brume'}`}>
          <option value="">Sélectionner</option>
          {LIENS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <ChevronDown size={19} strokeWidth={2.4} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-brume" aria-hidden="true" />
      </div>

      <div className="mt-4">
        <ChampNumero
          valeur={numero}
          onChange={setNumero}
          label="Téléphone"
          inputRef={champNumero}
          erreur={doublon ? `${doublon.nom} a déjà ce numéro dans tes contacts.` : null}
        />
      </div>

      <div className="mt-5 flex items-center gap-3 rounded-[16px] bg-carte px-4 py-3.5 shadow-carte">
        <span className="min-w-0 flex-1">
          <span className="block text-corps font-semibold">Contact principal</span>
          <span className="mt-0.5 block text-note text-brume" aria-live="polite">{detail}</span>
        </span>
        <Switch on={enTete} onChange={setPrincipal} label="Contact principal" disabled={seul} />
      </div>

      <Btn
        className="mt-6"
        onClick={enregistrer}
        manque={manque}
        onManque={() => (!nom.trim() ? champNom : champNumero).current?.focus()}
      >
        {contact ? 'Enregistrer' : 'Ajouter le contact'}
      </Btn>
      {contact && (
        <button type="button" onClick={() => (tap(), onFini(null, false))} className="presse mx-auto mt-3 flex min-h-11 items-center px-3 text-sous font-semibold text-rouge">
          Retirer ce contact
        </button>
      )}
    </div>
  )
}

/** Une feuille où l'on gère ses contacts d'urgence (« Urgences », ou Famille › Réglages) : le formulaire d'un contact
 *  y prend la place du reste, avec la flèche pour revenir (Elisa, 3 déc. : plus deux fenêtres l'une sur l'autre). Ce
 *  qu'on quitte reste là, caché : en revenant, rien ne se recharge (ma position ne se cherche pas une deuxième fois)
 *  et on retrouve la feuille où on l'avait laissée. */
function FeuilleContacts({ titre, onClose, contacts, setContacts, children, depart = null }: {
  titre: string
  onClose: () => void
  contacts: ContactUrgence[]
  setContacts: (l: ContactUrgence[]) => void
  children: (ouvrir: (f: Fiche) => void) => ReactNode
  /** s'ouvrir sur le formulaire (le widget « Urgences » : « Ajouter ton contact d'urgence ») */
  depart?: Fiche | null
}) {
  const [fiche, setFiche] = useState<Fiche | null>(depart)
  const [revenu, setRevenu] = useState(false)
  const boite = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const formulaire = useRef<HTMLDivElement>(null)
  const defile = useRef(0)
  const zone = () => boite.current?.closest<HTMLElement>('.overflow-y-auto') ?? null
  const ouvrir = (f: Fiche) => {
    defile.current = zone()?.scrollTop ?? 0
    setFiche(f)
  }
  const revenir = () => {
    setRevenu(true)
    setFiche(null)
  }
  const ouvert = !!fiche
  useLayoutEffect(() => {
    const z = zone()
    if (ouvert) {
      if (z) z.scrollTop = 0
      formulaire.current?.focus({ preventScroll: true })
    } else if (revenu) {
      if (z) z.scrollTop = defile.current
      page.current?.focus({ preventScroll: true })
    }
  }, [ouvert]) // eslint-disable-line react-hooks/exhaustive-deps
  const fini = (c: ContactUrgence | null, principal: boolean) => {
    const avant = fiche
    revenir()
    if (!avant) return
    setContacts(c ? enregistrerContact(contacts, c, principal) : avant.c ? retirerContact(contacts, avant.c.id) : contacts)
  }
  return (
    <Sheet title={fiche ? (fiche.c ? 'Modifier le contact' : 'Ajouter un contact d’urgence') : titre} onClose={onClose} retour={fiche ? revenir : undefined}>
      <div ref={boite}>
        <div ref={page} tabIndex={-1} hidden={ouvert} className={`outline-none ${revenu ? 'vue-recule' : ''}`}>
          {children(ouvrir)}
        </div>
        {fiche && (
          <div ref={formulaire} tabIndex={-1} className="vue-avance outline-none">
            <FormulaireContact fiche={fiche} contacts={contacts} onFini={fini} />
          </div>
        )}
      </div>
    </Sheet>
  )
}

/** Mes contacts d'urgence, sur ce téléphone ; « Gérer » : toucher un contact le modifie (dans la même feuille). */
function MesContacts({ contacts, ouvrir, titre = true, enTete = false }: { contacts: ContactUrgence[]; ouvrir: (f: Fiche) => void; titre?: boolean; enTete?: boolean }) {
  const [gerer, setGerer] = useState(false)
  // le dernier contact retiré : plus rien à gérer
  useEffect(() => {
    if (!contacts.length) setGerer(false)
  }, [contacts.length])
  return (
    <section className={enTete ? 'mt-1' : titre ? 'mt-5' : 'mt-3'} aria-labelledby={titre ? 'mes-contacts-urgence' : undefined} aria-label={titre ? undefined : 'Mes contacts d’urgence'}>
      <div className={`flex items-center justify-between gap-2 px-1 ${titre || contacts.length ? 'mb-2' : ''}`}>
        {titre ? <h3 id="mes-contacts-urgence" className="font-rond text-titre3">Mes contacts d’urgence</h3> : <span />}
        {contacts.length > 0 && (
          <button type="button" onClick={() => (tap(), setGerer((g) => !g))} aria-pressed={gerer} className="presse -my-2 -mr-2 min-h-11 px-2 text-sous font-semibold text-teinte-fonce">
            {gerer ? 'OK' : 'Gérer'}
          </button>
        )}
      </div>
      <div className="cascade groupe shadow-carte">
        {contacts.map((c, i) => (
          <div key={c.id} className="flex items-center gap-3 border-b border-trait pl-3.5">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-rond text-corps font-extrabold ${i === 0 ? 'bg-[#F6E3EE] text-[#8E3B67]' : 'bg-[#E3E8F6] text-[#3B4F8E]'}`} aria-hidden="true">
              {initiale(c.nom)}
            </span>
            {gerer ? (
              <button type="button" onClick={() => (tap(), ouvrir({ c, rang: i }))} aria-label={`Modifier ${c.nom}`} className="presse-ligne flex min-h-[60px] min-w-0 flex-1 items-center gap-2 pr-3.5 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-corps font-semibold">{c.nom}</span>
                  <span className="block text-note text-brume">{sousTitreContact(c, i)} · {numeroAvecDrapeau(c.numero)}</span>
                </span>
                <ChevronRight size={17} strokeWidth={2.5} className="shrink-0 text-brume" aria-hidden="true" />
              </button>
            ) : (
              <>
                <span className="min-w-0 flex-1 py-2.5">
                  <span className="block break-words text-corps font-semibold">{c.nom}</span>
                  <span className="block text-note text-brume">{sousTitreContact(c, i)}</span>
                </span>
                <div className="mr-3.5 flex shrink-0 items-center gap-2">
                  <a href={lienMessage(c.numero)} onClick={() => tap()} aria-label={`Écrire un message à ${c.nom}`} className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce">
                    <MessageCircle size={19} strokeWidth={2.4} aria-hidden="true" />
                  </a>
                  <a href={lienAppel(c.numero)} onClick={() => tap()} aria-label={`Appeler ${c.nom}`} className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full bg-vert-doux text-vert-fonce">
                    <Phone size={19} strokeWidth={2.4} aria-hidden="true" />
                  </a>
                </div>
              </>
            )}
          </div>
        ))}
        {contacts.length < MAX_CONTACTS ? (
          <button type="button" onClick={() => (tap(), ouvrir({ c: null, rang: contacts.length }))} className="presse-ligne flex min-h-[52px] w-full items-center gap-2.5 px-3.5 text-left text-corps font-semibold text-teinte-fonce">
            <Plus size={19} strokeWidth={2.6} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">Ajouter un contact</span>
            <span className="shrink-0 text-note font-medium tabular-nums text-brume" aria-label={`${contacts.length} sur ${MAX_CONTACTS} contacts enregistrés`}>{contacts.length}/{MAX_CONTACTS}</span>
          </button>
        ) : (
          <p className="flex items-center justify-between gap-2 px-3.5 py-3 text-note text-brume">Nombre maximal de contacts atteint. <span className="shrink-0 tabular-nums">{contacts.length}/{MAX_CONTACTS}</span></p>
        )}
      </div>
      {!contacts.length && titre && <p className="mt-1.5 px-1 text-note text-brume">Les personnes à prévenir d’un toucher. Elles restent sur ce téléphone.</p>}
    </section>
  )
}

/** Les autres numéros utiles : une ligne qui se déplie. */
function AutresNumeros() {
  const [ouvert, setOuvert] = useState(false)
  return (
    <div className="groupe mt-3 shadow-carte">
      <button type="button" onClick={() => (tap(), setOuvert((o) => !o))} aria-expanded={ouvert} aria-controls="autres-numeros" className="presse-ligne flex min-h-[52px] w-full items-center gap-2.5 px-3.5 text-left">
        <BookOpen size={19} strokeWidth={2.3} className="shrink-0 text-teinte" aria-hidden="true" />
        <span className="min-w-0 flex-1 text-corps">Autres numéros utiles</span>
        <ChevronDown size={18} strokeWidth={2.4} className={`shrink-0 text-brume transition-transform duration-300 ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <Volet ouvert={ouvert}>
        <div id="autres-numeros" className="border-t border-trait">
          <ListeNumeros liste={UTILES} />
        </div>
      </Volet>
    </div>
  )
}

/** « Prévenir », depuis le widget (Elisa, 3 déc.) : Messages s'ouvre tout seul, vers mon contact principal, le message
 *  déjà écrit, avec ma position si elle arrive vite (8 s au plus ; sans autorisation, on n'attend pas). Rien ne part
 *  tant que je n'ai pas touché Envoyer ; ici, de quoi le rouvrir. */
function PrevenirAuto({ contact, etat, lien }: { contact: ContactUrgence; etat: EtatPosition; lien: () => string }) {
  const { api } = useHome()
  const [ouvert, setOuvert] = useState(false)
  const [attendre, setAttendre] = useState(api.mode !== 'local')
  const fait = useRef(false)
  const ouvrir = () => {
    fait.current = true
    setOuvert(true)
    window.location.assign(lien())
  }
  useEffect(() => {
    let fini = false
    void autorisation().then((a) => !fini && a !== 'active' && a !== 'toujours' && setAttendre(false))
    const t = window.setTimeout(() => setAttendre(false), 8000)
    return () => {
      fini = true
      window.clearTimeout(t)
    }
  }, [])
  useEffect(() => {
    if (!fait.current && (etat === 'ok' || etat === 'erreur' || !attendre)) ouvrir()
  }, [etat, attendre]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="groupe mb-5 p-4 shadow-carte" aria-live="polite">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#FDE8E8] text-[#A3161F]" aria-hidden="true">
          {ouvert ? <MessageCircle size={21} strokeWidth={2.4} /> : <LoaderCircle size={21} strokeWidth={2.4} className="animate-spin motion-reduce:animate-none" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-corps font-bold">{ouvert ? `Ton message pour ${contact.nom} est prêt` : `Je prépare ton message pour ${contact.nom}…`}</span>
          <span className="block text-note text-brume">{ouvert ? 'Dans Messages, touche Envoyer : rien ne part tout seul.' : 'Avec ta position, si elle arrive vite.'}</span>
        </span>
      </div>
      <a
        href={lien()}
        onClick={(event) => {
          event.currentTarget.setAttribute('href', lien())
          fait.current = true
          setOuvert(true)
          tap()
        }}
        className="presse ios-primary mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full text-corps font-bold text-white"
      >
        <MessageCircle size={19} strokeWidth={2.4} aria-hidden="true" /> {ouvert ? 'Rouvrir le message' : 'Ouvrir Messages sans attendre'}
      </a>
    </section>
  )
}

/** Un récapitulatif dans la même feuille, avant d'ouvrir Messages ; rien ne part automatiquement. */
function PrevenirContacts({ contacts, brouillon, lien }: { contacts: ContactUrgence[]; brouillon: string; lien: () => string }) {
  const [ouvert, setOuvert] = useState(false)
  const bouton = useRef<HTMLButtonElement>(null)
  const titre = useRef<HTMLHeadingElement>(null)
  const aOuvert = useRef(false)
  const id = useId()
  useLayoutEffect(() => {
    if (ouvert) {
      aOuvert.current = true
      titre.current?.focus({ preventScroll: true })
      titre.current?.scrollIntoView({ block: 'nearest' })
    } else if (aOuvert.current) {
      bouton.current?.focus({ preventScroll: true })
    }
  }, [ouvert])
  return (
    <div className="mt-3">
      {!ouvert ? (
        <button ref={bouton} type="button" onClick={() => (tap(), setOuvert(true))} className="presse ios-primary flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-3 text-corps font-bold text-white">
          <BellRing size={19} strokeWidth={2.4} aria-hidden="true" className="shrink-0" /> Prévenir mes contacts
        </button>
      ) : (
        <section aria-labelledby={id} className="groupe p-4 shadow-carte anim-entre">
          <h3 id={id} ref={titre} tabIndex={-1} className="text-corps font-bold outline-none">Prévenir mes contacts</h3>
          <p className="mt-2 text-note text-brume">Destinataires ({contacts.length})</p>
          <p className="break-words text-sous font-semibold text-encre">{contacts.map((c) => c.nom).join(', ')}</p>
          <p className="mt-3 text-note text-brume">Message prévu</p>
          <p className="mt-1 rounded-2xl bg-doux p-3 text-sous text-encre [overflow-wrap:anywhere]">{brouillon}</p>
          <p className="mt-2 text-note text-brume">Tu pourras vérifier le SMS avant de l’envoyer.</p>
          <a href={lien()} onClick={(event) => {
            // Vérifier de nouveau l'expiration de la dernière position, même après une suspension.
            event.currentTarget.setAttribute('href', lien())
            tap()
          }} className="presse ios-primary mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-3 text-sous font-bold text-white">
            <MessageCircle size={18} strokeWidth={2.4} aria-hidden="true" /> Ouvrir Messages
          </a>
          <button type="button" onClick={() => (tap(), setOuvert(false))} className="presse mt-1 flex min-h-11 w-full items-center justify-center text-sous font-semibold text-brume">Annuler</button>
        </section>
      )}
    </div>
  )
}

/** La feuille « Urgences » (le bouton de la Carte : tout), ou ce que le widget demande (Elisa, 3 déc.) : « Qui appeler ? »
 *  (mes contacts d'abord, puis les secours, et ma position à leur dire), le message prêt pour mon contact principal,
 *  ou le formulaire d'un contact quand je n'en ai pas encore. */
export function UrgencesSheet({ onClose, mode = 'tout' }: { onClose: () => void; mode?: ModeUrgences }) {
  const { api } = useHome()
  const [position, setIci] = useState<Ici | null>(null)
  const [etat, setEtat] = useState<EtatPosition>('attente')
  const demo = api.mode === 'local'
  const ici = !demo && etat === 'ok' ? position : null
  const ancienne = !demo && etat === 'erreur' ? position : null
  useEffect(() => {
    if (!ancienne) return
    const delai = Date.parse(ancienne.quand) + DUREE_DERNIERE_POSITION_URGENCE - Date.now()
    const expirer = () => setIci((p) => p === ancienne ? null : p)
    if (delai <= 0) return void expirer()
    const timer = window.setTimeout(expirer, delai)
    return () => window.clearTimeout(timer)
  }, [ancienne])
  const [contacts, setContactsEtat] = useState<ContactUrgence[]>(lireContacts)
  const setContacts = (l: ContactUrgence[]) => (setContactsEtat(l), ecrireContacts(l), partagerAuWidgetUrgences(l))
  // « Prévenir » sans contact (le widget n'était pas à jour) : d'abord en ajouter un
  const [depart] = useState<Fiche | null>(() => (mode === 'contact' || (mode === 'prevenir' && !contacts.length)) && contacts.length < MAX_CONTACTS ? { c: null, rang: contacts.length } : null)
  const principal = mode === 'prevenir' ? contacts[0] ?? null : null
  const adresse = adresseDe(ici)
  const sms114 = messageSms114(ici ? { adresse, lat: ici.lat, lon: ici.lon } : null)
  const numeros = contacts.map((c) => c.numero)
  const messageActuel = messagePrevenir(ici ? { adresse, lat: ici.lat, lon: ici.lon } : null)
  const message = () => ancienne ? messageDernierePosition(ancienne) : messageActuel
  const brouillon = message()
  const appeler = mode === 'appeler'

  const maPosition = <MaPositionActuelle ici={ici} setIci={setIci} etat={etat} setEtat={setEtat} />
  const secours = (
    <>
      <h3 className="mb-2 mt-5 px-1 font-rond text-titre3">{appeler ? 'Les secours' : 'Appeler les secours'}</h3>
      <div className="groupe shadow-carte">
        <ListeNumeros liste={SECOURS} sms={sms114} />
      </div>
    </>
  )
  const prevenirTous = contacts.length > 0 && (
    <PrevenirContacts contacts={contacts} brouillon={brouillon} lien={() => lienPrevenir(numeros, message())} />
  )
  return (
    <FeuilleContacts titre={appeler ? 'Qui appeler ?' : 'Urgences'} onClose={onClose} contacts={contacts} setContacts={setContacts} depart={depart}>
      {(ouvrir) => (
        <>
          {appeler ? (
            // « Qui appeler ? » : mes proches d'abord, puis les secours ; ma position ensuite, à leur dire
            <>
              <MesContacts contacts={contacts} ouvrir={ouvrir} enTete />
              {secours}
              {prevenirTous}
              <div className="mt-5">{maPosition}</div>
            </>
          ) : (
            <>
              {mode === 'tout' && <p className="mb-3 px-1 text-note text-brume">Choisis qui appeler ou prévenir. Aucun appel ni message n’est envoyé à l’ouverture.</p>}
              {principal && <PrevenirAuto contact={principal} etat={etat} lien={() => lienPrevenir([principal.numero], message())} />}
              {maPosition}
              {secours}
              <MesContacts contacts={contacts} ouvrir={ouvrir} />
              {prevenirTous}
            </>
          )}
          <AutresNumeros />
          {/* sur deux lignes équilibrées (plus de « pas. » seul à la ligne), « 24 h/24 » jamais coupé */}
          <p className="mt-4 px-3 pb-2 text-center text-note leading-relaxed text-brume" style={{ textWrap: 'balance' }}>Les secours sont gratuits, <span className="whitespace-nowrap">24 h/24</span>. NIDOO ne les remplace pas.</p>
        </>
      )}
    </FeuilleContacts>
  )
}

/** Famille › Réglages › Contacts d'urgence : les mêmes que dans la feuille « Urgences » de la Carte. */
export function ContactsUrgenceSheet({ onClose, onChange }: { onClose: () => void; onChange?: (n: number) => void }) {
  const [contacts, setContactsEtat] = useState<ContactUrgence[]>(lireContacts)
  const setContacts = (l: ContactUrgence[]) => (setContactsEtat(l), ecrireContacts(l), partagerAuWidgetUrgences(l), onChange?.(l.length))
  return (
    <FeuilleContacts titre="Contacts d’urgence" onClose={onClose} contacts={contacts} setContacts={setContacts}>
      {(ouvrir) => (
        <>
          <p className="px-1 text-sous text-brume">Les personnes à prévenir d’un toucher, depuis le bouton « Urgences » de la Carte. Elles restent sur ce téléphone.</p>
          <MesContacts contacts={contacts} ouvrir={ouvrir} titre={false} />
          <ProchesAAjouter contacts={contacts} setContacts={setContacts} />
        </>
      )}
    </FeuilleContacts>
  )
}

/** Les proches de la maison qui ont donné leur numéro (la relecture du 6 déc. : « l'ajout direct, et une liste claire »,
 *  plutôt qu'une feuille presque vide) : un toucher sur « Ajouter » et le voilà dans mes contacts, sans formulaire. La
 *  ligne dit « Ajouté », puis s'en va ; il apparaît au-dessus, dans la liste. */
function ProchesAAjouter({ contacts, setContacts }: { contacts: ContactUrgence[]; setContacts: (l: ContactUrgence[]) => void }) {
  const { state } = useHome()
  const [ajoutes, setAjoutes] = useState<string[]>([])
  const proches = state.members.filter((m) => {
    if (m.id === state.me.id || !m.telephone) return false
    if (ajoutes.includes(m.id)) return true
    return numeroValable(numeroCanonique(m.telephone) ?? '') && !doublonDe(contacts, m.telephone)
  })
  const plein = contacts.length >= MAX_CONTACTS
  if (!proches.length || (plein && !ajoutes.length)) return null
  const ajouter = (m: (typeof proches)[number]) => {
    if (ajoutes.includes(m.id) || plein) return
    success()
    setContacts(enregistrerContact(contacts, { id: `c${Date.now().toString(36)}`, nom: m.display_name.trim().slice(0, 40), numero: numeroCanonique(m.telephone) ?? '' }, !contacts.length))
    setAjoutes((a) => [...a, m.id])
    window.setTimeout(() => setAjoutes((a) => a.filter((id) => id !== m.id)), 1300)
  }
  return (
    <section className="mt-5" aria-labelledby="proches-a-ajouter">
      <h3 id="proches-a-ajouter" className="mb-2 px-1 font-rond text-titre3">Tes proches dans NIDOO</h3>
      <div className="cascade groupe shadow-carte">
        {proches.map((m, i) => {
          const fait = ajoutes.includes(m.id)
          return (
            <div key={m.id} className={`flex items-center gap-3 pl-3.5 ${fait ? 'proche-ajoute' : ''} ${i < proches.length - 1 ? 'border-b border-trait' : ''}`}>
              <Avatar m={m} size={40} />
              <span className="min-w-0 flex-1 py-2.5">
                <span className="block break-words text-corps font-semibold">{m.display_name}</span>
                <span className="block text-note text-brume">{numeroAvecDrapeau(m.telephone)}</span>
              </span>
              <button
                type="button"
                onClick={() => ajouter(m)}
                disabled={fait || plein}
                aria-label={fait ? `${m.display_name} ajouté à tes contacts d’urgence` : `Ajouter ${m.display_name} à tes contacts d’urgence`}
                className={`presse btn-fondu ajout-plus mr-3 flex min-h-10 shrink-0 items-center gap-1 rounded-full px-3.5 text-sous font-bold disabled:opacity-100 ${fait ? 'bg-vert-doux text-vert-fonce' : plein ? 'bg-neutre text-pale' : 'bg-teinte-doux text-teinte-fonce'}`}
              >
                {fait ? <><Check key="ok" size={16} strokeWidth={3} className="anim-pop" aria-hidden="true" /> Ajouté</> : <><Plus size={16} strokeWidth={2.8} aria-hidden="true" /> Ajouter</>}
              </button>
            </div>
          )
        })}
      </div>
      <p className="mt-1.5 px-1 text-note text-brume">{plein ? 'Cinq contacts au plus : retires-en un pour en ajouter un autre.' : `Avec le numéro qu’ils ont donné dans NIDOO.${contacts.length ? '' : ' Le premier ajouté devient ton contact principal.'}`}</p>
    </section>
  )
}
