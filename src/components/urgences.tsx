// « Urgences » (Elisa, 3 déc.) : un petit bouton en haut de la Carte, toujours là sans défiler, qui ouvre une feuille.
// Dans l'ordre : ma position (l'adresse entière, à dire aux secours, à copier ou à partager) ; les secours, le 112 en
// tête ; mes contacts d'urgence et « Prévenir mes proches » (Messages s'ouvre, le message et ma position déjà écrits,
// rien ne part tout seul) ; les autres numéros utiles, repliés. Chaque numéro appelle d'un toucher (l'iPhone demande
// de confirmer avant de composer). Ma position et mes contacts restent sur ce téléphone.
import { BellRing, BookOpen, Check, ChevronDown, ChevronRight, Copy, FlaskConical, LoaderCircle, LocateFixed, MessageCircle, Phone, Plus, RefreshCw, Share, Siren } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { adresseExacte, coordonnees, phraseSms, type AdresseExacte } from '../lib/adresseExacte'
import { enregistrerContact, ecrireContacts, initiale, lireContacts, MAX_CONTACTS, retirerContact, roleContact, type ContactUrgence } from '../lib/contactsUrgence'
import { endroitDe } from '../lib/endroits'
import { select, success, tap } from '../lib/haptic'
import { autorisation, ilYA, lirePosition, messagePosition } from '../lib/localisation'
import { partagerTexte } from '../lib/share'
import { useHome } from '../lib/store'
import { afficherNumero, lienAppel, lienMessage, numeroValable } from '../lib/telephone'
import { DUREE_DERNIERE_POSITION_URGENCE, lienCarte, lienPrevenir, lienUrgence, libelleUrgence, messageDernierePosition, messagePrevenir, SECOURS, UTILES, type Urgence } from '../lib/urgences'
import { ChampNumero } from './appeler'
import { useCopie } from './copie'
import { IconeEndroit } from './iconeEndroit'
import { Btn, Sheet, Switch, Volet } from './ui'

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
      className="presse flex h-9 items-center gap-1.5 rounded-full bg-carte pl-2.5 pr-3.5 text-sous font-bold text-[#C9252C] shadow-[0_2px_8px_-3px_rgba(201,37,44,0.35)] ring-1 ring-[#F4C9CB]"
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
  const [tour, setTour] = useState(0)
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
        {!demo && (etat === 'ok' || etat === 'erreur') && (
          <button type="button" onClick={() => (tap(), setTour((n) => n + 1), void chercher())} aria-label="Actualiser ma position" className="presse -mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-brume">
            <RefreshCw key={tour} size={18} strokeWidth={2.4} className={tour ? 'tourne-une-fois' : ''} aria-hidden="true" />
          </button>
        )}
      </div>
      <div aria-live="polite">
        {demo ? (
          <p className="mt-1 text-note text-brume">La position n’est pas partagée en mode démo.</p>
        ) : etat === 'ok' && ici ? (
          <>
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
              <button ref={boutonCopie} type="button" onClick={() => void copier(texte, boutonCopie.current)} className={bouton}>
                {copie ? <Check size={17} strokeWidth={3} aria-hidden="true" /> : <Copy size={17} strokeWidth={2.4} aria-hidden="true" />}
                <span key={copie ? 'oui' : 'non'} className="anim-entre">{copie ? 'Copiée' : 'Copier'}</span>
              </button>
              <button type="button" onClick={() => (tap(), void partagerTexte(`Je suis ici : ${adresse ? `${adresse} ` : ''}${lienCarte(ici.lat, ici.lon)}`))} className={bouton}>
                <Share size={17} strokeWidth={2.4} aria-hidden="true" /> Partager
              </button>
            </div>
          </>
        ) : etat === 'cherche' ? (
          <p className="mt-1 flex items-center gap-2 text-corps text-encre">
            <LoaderCircle size={18} className="animate-spin text-teinte motion-reduce:animate-none" aria-hidden="true" /> Je cherche ton adresse…
          </p>
        ) : (
          <>
            <p className={`mt-1 text-note ${etat === 'erreur' ? 'font-semibold text-peche-fonce' : 'text-brume'}`}>
              {etat === 'erreur' ? erreur : 'Ton adresse exacte, à dire aux secours.'}
            </p>
            <button type="button" onClick={() => (tap(), void chercher())} className="presse mt-2.5 flex min-h-11 items-center gap-2 rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce">
              <LocateFixed size={17} strokeWidth={2.4} aria-hidden="true" /> {etat === 'erreur' ? 'Réessayer' : 'Afficher ma position'}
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
        const affiche = afficherNumero(u.numero)
        return (
          <a
            key={u.numero}
            href={lienUrgence(u, sms)}
            onClick={() => tap()}
            aria-label={libelleUrgence(u, affiche)}
            className="presse-ligne flex w-full items-center gap-3 pl-3.5 text-left"
          >
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] font-rond font-extrabold"
              style={{ background: u.fond, color: u.encre, fontSize: u.numero.length > 3 ? 14 : u.numero.length > 2 ? 16 : 19 }}
              aria-hidden="true"
            >
              {court ? u.numero : <FlaskConical size={20} strokeWidth={2.3} />}
            </span>
            <span className={`flex min-w-0 flex-1 items-center gap-2 py-2.5 pr-3.5 ${i < liste.length - 1 ? 'border-b border-trait' : ''}`}>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-corps font-semibold">{u.nom}</span>
                <span className="block break-words text-note text-brume">{court ? u.pour : `${affiche} · ${u.pour}`}</span>
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-vert-doux text-vert-fonce" aria-hidden="true">
                {u.sms ? <MessageCircle size={16} strokeWidth={2.5} /> : <Phone size={16} strokeWidth={2.5} />}
              </span>
            </span>
          </a>
        )
      })}
    </>
  )
}

/** Ajouter ou modifier un contact d'urgence : un nom, un numéro (ou un proche de la famille qui a donné le sien). */
function ContactSheet({ contact, rang, nombre, onFini, onClose }: {
  contact: ContactUrgence | null
  rang: number
  nombre: number
  onFini: (c: ContactUrgence | null, principal: boolean) => void
  onClose: () => void
}) {
  const { state } = useHome()
  const [nom, setNom] = useState(contact?.nom ?? '')
  const [numero, setNumero] = useState(contact?.numero ?? '')
  const [principal, setPrincipal] = useState(contact ? rang === 0 : nombre === 0)
  const proches = state.members.filter((m) => m.id !== state.me.id && m.telephone && numeroValable(m.telephone))
  const pret = !!nom.trim() && numeroValable(numero)
  const enregistrer = () => {
    if (!pret) return
    success()
    onFini({ id: contact?.id ?? `c${Date.now().toString(36)}`, nom: nom.trim(), numero }, principal)
  }
  return (
    <Sheet
      title={contact ? 'Modifier le contact' : 'Nouveau contact'}
      onClose={onClose}
      cacherBasAuClavier
      footer={<Btn onClick={enregistrer} manque={!nom.trim() ? 'son nom' : !numeroValable(numero) ? 'son numéro' : null}><Check size={18} strokeWidth={2.6} /> Enregistrer</Btn>}
    >
      {proches.length > 0 && !contact && (
        <div className="mb-4">
          <p className="mb-1.5 px-1 text-note font-semibold text-brume">Dans la famille</p>
          <div className="flex flex-wrap gap-1.5">
            {proches.map((m) => (
              <button key={m.id} type="button" aria-pressed={numero === m.telephone} onClick={() => (select(), setNom(m.display_name), setNumero(m.telephone ?? ''))} className={`presse min-h-10 rounded-full px-3.5 text-sous font-semibold ${numero === m.telephone ? 'bg-teinte text-white' : 'bg-carte text-encre shadow-carte'}`}>
                {m.display_name}
              </button>
            ))}
          </div>
        </div>
      )}
      <label htmlFor="contact-urgence-nom" className="mb-1.5 block px-1 text-corps font-semibold text-encre">Son nom</label>
      <input
        id="contact-urgence-nom"
        value={nom}
        onChange={(e) => setNom(e.target.value)}
        maxLength={40}
        autoComplete="name"
        enterKeyHint="next"
        placeholder="Ex. : Maman, Julie (voisine)"
        className="h-[52px] w-full rounded-[14px] border border-[#E3DFEB] bg-carte px-4 text-corps text-encre outline-none placeholder:text-brume focus:border-teinte focus:ring-2 focus:ring-teinte/15"
      />
      <div className="mt-4">
        <ChampNumero valeur={numero} onChange={setNumero} label="Son numéro" />
      </div>
      <div className="mt-4 flex min-h-[52px] items-center justify-between gap-3 rounded-[14px] bg-carte px-4">
        <span className="text-corps">Contact principal</span>
        <Switch on={principal} onChange={setPrincipal} label="Contact principal" />
      </div>
      {contact && (
        <button type="button" onClick={() => (tap(), onFini(null, false))} className="presse mx-auto mt-4 flex min-h-11 items-center px-3 text-sous font-semibold text-rouge">
          Retirer ce contact
        </button>
      )}
    </Sheet>
  )
}

/** Mes contacts d'urgence, sur ce téléphone ; « Gérer » : toucher un contact le modifie. */
function MesContacts({ contacts, setContacts, titre = true }: { contacts: ContactUrgence[]; setContacts: (l: ContactUrgence[]) => void; titre?: boolean }) {
  const [gerer, setGerer] = useState(false)
  const [fiche, setFiche] = useState<{ c: ContactUrgence | null; rang: number } | null>(null)
  const fini = (c: ContactUrgence | null, principal: boolean) => {
    const avant = fiche
    setFiche(null)
    if (!avant) return
    const liste = c ? enregistrerContact(contacts, c, principal) : avant.c ? retirerContact(contacts, avant.c.id) : contacts
    setContacts(liste)
    if (!liste.length) setGerer(false)
  }
  return (
    <section className={titre ? 'mt-5' : 'mt-3'} aria-labelledby={titre ? 'mes-contacts-urgence' : undefined} aria-label={titre ? undefined : 'Mes contacts d’urgence'}>
      <div className={`flex items-center justify-between gap-2 px-1 ${titre || contacts.length ? 'mb-2' : ''}`}>
        {titre ? <h3 id="mes-contacts-urgence" className="font-rond text-titre3">Mes contacts d’urgence</h3> : <span />}
        {contacts.length > 0 && (
          <button type="button" onClick={() => (tap(), setGerer((g) => !g))} aria-pressed={gerer} className="presse -my-2 -mr-2 min-h-11 px-2 text-sous font-semibold text-teinte-fonce">
            {gerer ? 'OK' : 'Gérer'}
          </button>
        )}
      </div>
      <div className="groupe shadow-carte">
        {contacts.map((c, i) => (
          <div key={c.id} className="flex items-center gap-3 border-b border-trait pl-3.5">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-rond text-corps font-extrabold ${i === 0 ? 'bg-[#F6E3EE] text-[#8E3B67]' : 'bg-[#E3E8F6] text-[#3B4F8E]'}`} aria-hidden="true">
              {initiale(c.nom)}
            </span>
            {gerer ? (
              <button type="button" onClick={() => (tap(), setFiche({ c, rang: i }))} aria-label={`Modifier ${c.nom}`} className="presse-ligne flex min-h-[60px] min-w-0 flex-1 items-center gap-2 pr-3.5 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-corps font-semibold">{c.nom}</span>
                  <span className="block text-note text-brume">{roleContact(i)} · {afficherNumero(c.numero)}</span>
                </span>
                <ChevronRight size={17} strokeWidth={2.5} className="shrink-0 text-brume" aria-hidden="true" />
              </button>
            ) : (
              <>
                <span className="min-w-0 flex-1 py-2.5">
                  <span className="block break-words text-corps font-semibold">{c.nom}</span>
                  <span className="block text-note text-brume">{roleContact(i)}</span>
                </span>
                <a href={lienMessage(c.numero)} onClick={() => tap()} aria-label={`Écrire un message à ${c.nom}`} className="presse grid h-11 w-10 shrink-0 place-items-center text-teinte">
                  <MessageCircle size={20} strokeWidth={2.4} aria-hidden="true" />
                </a>
                <a href={lienAppel(c.numero)} onClick={() => tap()} aria-label={`Appeler ${c.nom}`} className="presse mr-2 grid h-11 w-10 shrink-0 place-items-center text-vert-fonce">
                  <Phone size={20} strokeWidth={2.4} aria-hidden="true" />
                </a>
              </>
            )}
          </div>
        ))}
        {contacts.length < MAX_CONTACTS ? (
          <button type="button" onClick={() => (tap(), setFiche({ c: null, rang: contacts.length }))} className="presse-ligne flex min-h-[52px] w-full items-center gap-2.5 px-3.5 text-left text-corps font-semibold text-teinte-fonce">
            <Plus size={19} strokeWidth={2.6} aria-hidden="true" /> Ajouter un contact
          </button>
        ) : (
          <p className="px-3.5 py-3 text-note text-brume">Cinq contacts au plus.</p>
        )}
      </div>
      {!contacts.length && titre && <p className="mt-1.5 px-1 text-note text-brume">Les personnes à prévenir d’un toucher. Elles restent sur ce téléphone.</p>}
      {fiche && <ContactSheet contact={fiche.c} rang={fiche.rang} nombre={contacts.length} onFini={fini} onClose={() => setFiche(null)} />}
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

export function UrgencesSheet({ onClose }: { onClose: () => void }) {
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
  const setContacts = (l: ContactUrgence[]) => (setContactsEtat(l), ecrireContacts(l))
  const adresse = adresseDe(ici)
  const numeros = contacts.map((c) => c.numero)
  const messageActuel = messagePrevenir(ici ? { adresse, lat: ici.lat, lon: ici.lon } : null)
  const message = () => ancienne ? messageDernierePosition(ancienne) : messageActuel
  const brouillon = message()
  const avecDernierePosition = brouillon !== messageActuel
  const prevenir = lienPrevenir(numeros, brouillon)
  return (
    <Sheet title="Urgences" onClose={onClose}>
      <MaPositionActuelle ici={ici} setIci={setIci} etat={etat} setEtat={setEtat} />

      <h3 className="mb-2 mt-5 px-1 font-rond text-titre3">Appeler les secours</h3>
      <div className="groupe shadow-carte">
        <ListeNumeros liste={SECOURS} sms={phraseSms(ici)} />
      </div>

      <MesContacts contacts={contacts} setContacts={setContacts} />
      {contacts.length > 0 && (
        <a
          href={prevenir}
          onClick={(event) => {
            // Le délai peut être dépassé si iOS a suspendu les minuteurs en arrière-plan.
            event.currentTarget.setAttribute('href', lienPrevenir(numeros, message()))
            tap()
          }}
          aria-label={`Prévenir mes proches : un message à ${contacts.map((c) => c.nom).join(', ')}${ici ? ', avec ma position' : avecDernierePosition ? ', avec ma dernière position connue' : ''}`}
          className="presse ios-primary mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full text-corps font-bold text-white"
        >
          <BellRing size={19} strokeWidth={2.4} aria-hidden="true" /> Prévenir mes proches
        </a>
      )}

      <AutresNumeros />
      <p className="mt-3 px-1 text-center text-note text-brume">Les secours sont gratuits, 24 h/24. NIDOO ne les remplace pas.</p>
    </Sheet>
  )
}

/** Famille › Réglages › Contacts d'urgence : les mêmes que dans la feuille « Urgences » de la Carte. */
export function ContactsUrgenceSheet({ onClose, onChange }: { onClose: () => void; onChange?: (n: number) => void }) {
  const [contacts, setContactsEtat] = useState<ContactUrgence[]>(lireContacts)
  const setContacts = (l: ContactUrgence[]) => (setContactsEtat(l), ecrireContacts(l), onChange?.(l.length))
  return (
    <Sheet title="Contacts d’urgence" onClose={onClose}>
      <p className="px-1 text-sous text-brume">Les personnes à prévenir d’un toucher, depuis le bouton « Urgences » de la Carte. Elles restent sur ce téléphone.</p>
      <MesContacts contacts={contacts} setContacts={setContacts} titre={false} />
    </Sheet>
  )
}
