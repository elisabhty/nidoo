import { MochiVide } from './mochiVide'
import { Lock, Share, Check, ShieldAlert, ShieldCheck, Users } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { estPrive, nomsDe } from '../lib/deuxMaisons'
import { elideDe } from '../lib/elision'
import { animationsCalmes } from '../lib/fete'
import { select, success, tap } from '../lib/haptic'
import { marquerScene } from '../lib/scenesAccueil'
import { shareInvite } from '../lib/share'
import { useHome } from '../lib/store'
import { useDeux } from '../lib/useDeux'
import type { JoinRequest } from '../lib/types'
import { Ago } from '../lib/util'
import { Avatar, Btn, HauteurDouce, Sheet } from './ui'
import { ArriveeProche } from './arriveeProche'

// Les mots des demandes (Elisa, 21 déc.) : une seule, on parle de la personne (« On accueille Ely ? ») ; plusieurs, de
// la maison (« Qui rejoint la maison ? »), avec leurs prénoms sur le bandeau de Notre famille.

/** « Ely », « Ely et Inès », « Ely, Inès, Noé et Lina », puis « Ely, Inès, Noé et 3 autres » au-delà de quatre. */
export function nomsDemandes(demandes: Pick<JoinRequest, 'display_name'>[]): string {
  const noms = demandes.map((d) => d.display_name)
  if (noms.length <= 1) return noms[0] ?? ''
  if (noms.length <= 4) return `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`
  return `${noms.slice(0, 3).join(', ')} et ${noms.length - 3} autres`
}

// Répondre à une demande (Elisa, 25 déc.) : tout se passe dans la même feuille, une étape après l'autre (« éviter la
// superposition de deux fenêtres »). Accepter demande d'abord si on reconnaît la personne ; « Je ne connais pas cette
// personne » la refuse, bloque son compte et change le code. La base vérifie tout (20261225174043_demandes_securite.sql).
type Etape =
  | { k: 'voir' }
  | { k: 'reconnaitre' | 'refuser' | 'inconnu'; r: JoinRequest }
  | { k: 'protegee'; bloque: boolean; code: string | null; reste: boolean }

export function DemandesSheet({ places, onClose, onBienvenue }: {
  places: number; onClose: () => void
  /** « Lui souhaiter la bienvenue » : la fenêtre se ferme, et on lui écrit une petite attention */
  onBienvenue: (membre: string | null) => void
}) {
  const { state, run } = useHome(), miens = useDeux().liste.filter((x) => x.decide)
  const plannings = [true, false].map((prive) => miens.filter((x) => estPrive(x) === prive)).filter((l) => l.length).map((l) => ({ prive: estPrive(l[0]), noms: nomsDe(l.map((x) => x.fiche)), n: l.length }))
  const [etape, setEtape] = useState<Etape>({ k: 'voir' })
  // ouverte sur plusieurs demandes, elle garde ses lignes jusqu'à sa fermeture (repasser à la grande carte quand il n'en
  // reste qu'une faisait sauter la fenêtre)
  const [liste, setListe] = useState(state.requests.length > 1)
  if (!liste && state.requests.length > 1) setListe(true)
  const [enCours, setEnCours] = useState(false)
  const [bloquer, setBloquer] = useState(true)
  const [changerCode, setChangerCode] = useState(true)
  // accepté : Mochi et les confettis (Elisa, 25 déc. : « Et un de plus à la maison ! »)
  const [accueilli, setAccueilli] = useState<{ r: JoinRequest; derniere: boolean } | null>(null)
  // la demande traitée ici reste à l'écran pendant que la fenêtre se ferme
  const [gardee, setGardee] = useState<JoinRequest | null>(null)
  const haut = useRef<HTMLDivElement>(null)
  const aller = (e: Etape) => {
    tap()
    if (e.k === 'inconnu') (setBloquer(true), setChangerCode(true))
    setEtape(e)
  }
  // une nouvelle étape se lit du début, et VoiceOver y va
  const premiere = useRef(true)
  useEffect(() => {
    if (premiere.current) return void (premiere.current = false)
    haut.current?.focus({ preventScroll: true })
    haut.current?.scrollIntoView({ block: 'nearest' })
  }, [etape.k])

  // un autre responsable a répondu avant moi, pendant que je regardais : on revient aux demandes
  const r = 'r' in etape ? etape.r : null
  useEffect(() => {
    if (r && !enCours && !accueilli && !state.requests.some((x) => x.id === r.id)) setEtape({ k: 'voir' })
  }, [state.requests]) // eslint-disable-line react-hooks/exhaustive-deps

  const finir = async (demande: JoinRequest, faire: () => Promise<boolean>, apres: (derniere: boolean) => void) => {
    if (enCours) return
    setEnCours(true)
    const derniere = state.requests.length === 1
    try {
      if (!(await faire())) return
      if (derniere && !liste) setGardee(demande)
      apres(derniere)
    } finally {
      setEnCours(false)
    }
  }
  const accepter = (d: JoinRequest) => finir(d, () => run((api) => api.answerRequest(d.id, true)), (derniere) => {
    // l'accueil ne refera pas la fête : je viens de la vivre
    marquerScene(`accueilli:${d.display_name}`)
    setAccueilli({ r: d, derniere })
  })
  const refuser = (d: JoinRequest) => finir(d, () => run((api) => api.answerRequest(d.id, false)), (derniere) => {
    success()
    if (derniere) onClose()
    else setEtape({ k: 'voir' })
  })
  const proteger = (d: JoinRequest) => {
    if (!bloquer && !changerCode) return refuser(d)
    let code: string | null = null
    return finir(d, () => run(async (api) => { code = await api.refuserEtProteger(d.id, { bloquer, nouveauCode: changerCode }) }), (derniere) => {
      success()
      setEtape({ k: 'protegee', bloque: bloquer, code, reste: !derniere })
    })
  }
  // une demande traitée (ici ou par un autre responsable) ne disparaît pas d'un coup : sa ligne s'efface et se replie,
  // les suivantes remontent en douceur
  // (calculé pendant le rendu, pas après : sinon une image passait sans la ligne, puis la ligne revenait s'effacer)
  const [vues, setVues] = useState(state.requests)
  const [sortants, setSortants] = useState<{ r: JoinRequest; i: number }[]>([])
  if (vues !== state.requests) {
    const partis = vues.map((x, i) => ({ r: x, i })).filter((x) => !state.requests.some((y) => y.id === x.r.id))
    setVues(state.requests)
    if (partis.length && etape.k === 'voir' && !animationsCalmes()) setSortants((l) => [...l.filter((x) => !partis.some((y) => y.r.id === x.r.id)), ...partis])
  }
  useEffect(() => {
    if (!sortants.length) return
    const t = window.setTimeout(() => setSortants([]), 400)
    return () => window.clearTimeout(t)
  }, [sortants])
  const lignes: { r: JoinRequest; sort: boolean }[] = state.requests.map((x) => ({ r: x, sort: false }))
  for (const { r: x, i } of [...sortants].sort((x, y) => x.i - y.i)) lignes.splice(Math.min(i, lignes.length), 0, { r: x, sort: true })
  const carte = !liste ? (state.requests[0] ?? gardee) : null

  const nouveau = accueilli ? (state.members.find((m) => m.user_id === accueilli.r.user_id) ?? null) : null
  const nom = r?.display_name ?? ''
  const titre = etape.k === 'reconnaitre' ? `Tu reconnais ${nom} ?`
    : etape.k === 'refuser' ? `Refuser la demande ${elideDe(nom)} ?`
    : etape.k === 'inconnu' ? 'Tu ne reconnais pas cette personne ?'
    : etape.k === 'protegee' ? (etape.bloque ? 'Demande refusée, personne bloquée' : 'Demande refusée, code renouvelé')
    : !carte && !lignes.length ? 'Demandes en attente' : liste ? 'Qui rejoint la maison ?' : 'Quelqu’un souhaite vous rejoindre !'

  const boutons = (d: JoinRequest, compact: boolean) => (
    <>
      <button type="button" onClick={() => aller({ k: 'refuser', r: d })} disabled={d === gardee} aria-label={`Refuser la demande ${elideDe(d.display_name)}`} className={`presse rounded-full bg-remplissage text-sous font-semibold text-encre disabled:opacity-50 ${compact ? 'min-h-10 flex-1 px-3' : 'min-h-12 flex-1 px-4'}`}>
        Refuser
      </button>
      <button type="button" onClick={() => aller({ k: 'reconnaitre', r: d })} disabled={!places || d === gardee} aria-label={`Accepter la demande ${elideDe(d.display_name)}`} style={{ boxShadow: 'none' }} className={`presse rounded-full bg-teinte text-sous font-semibold text-white disabled:bg-remplissage disabled:text-brume ${compact ? 'min-h-10 flex-1 px-3.5' : 'min-h-12 flex-1 px-4'}`}>
        Accepter
      </button>
    </>
  )
  const inconnu = (d: JoinRequest) => (
    <button type="button" onClick={() => aller({ k: 'inconnu', r: d })} disabled={d === gardee || enCours} className="presse mx-auto mt-1.5 flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sous font-semibold text-teinte-fonce disabled:opacity-50">
      <ShieldAlert size={17} strokeWidth={2.3} aria-hidden="true" className="flex-none" /> <span className="max-[340px]:max-w-36">Je ne connais pas cette personne</span>
    </button>
  )
  const annuler = (texte = 'Annuler', off = false) => (
    <button type="button" onClick={() => aller({ k: 'voir' })} disabled={enCours || off} className="presse mt-1 min-h-11 w-full rounded-full text-sous font-semibold text-brume">{texte}</button>
  )
  const portrait = (d: JoinRequest) => <span className="mx-auto mb-3 mt-1 block w-fit"><Avatar m={d} size={84} /></span>

  return (
    <Sheet title={titre} onClose={onClose} retour={r && !enCours ? () => setEtape({ k: 'voir' }) : undefined}>
      <HauteurDouce className="-mx-5 px-5 pb-1">
        <div key={etape.k} ref={haut} tabIndex={-1} className={`outline-hidden ${etape.k === 'voir' && premiere.current ? '' : 'anim-fondu'}`}>
          {etape.k === 'voir' && (!state.requests.length && !sortants.length && !carte ? (
            <MochiVide petit pose="coeur" texte="Personne n’attend ta réponse." />
          ) : <>
            {!places && <p className="mb-3 rounded-[14px] bg-peche-doux px-3 py-2.5 text-sous font-semibold text-peche-fonce">Toutes les places sont prises. Une place doit se libérer pour accepter une demande.</p>}
            {carte ? <>
              <div className="groupe border border-trait p-3.5 shadow-carte">
                <div className="flex items-center gap-3">
                  <Avatar m={carte} size={56} />
                  <div className="min-w-0 flex-1">
                    <h3 className="wrap-break-word font-rond text-titre3 leading-tight">{carte.display_name}</h3>
                    <p className="mt-0.5 text-note text-brume">Demande reçue {Ago(carte.created_at).toLowerCase()}</p>
                  </div>
                </div>
              </div>
              <p className="mt-3 px-1 text-sous text-brume">En rejoignant la maison, {carte.display_name} pourra découvrir les moments, les humeurs et les événements que vous partagez.</p>
            </> : (
              // plusieurs : une ligne chacun, Refuser / Accepter à droite ; sur un écran trop étroit (ou en texte agrandi),
              // les boutons passent dessous et prennent toute la largeur (sur la même ligne, le nom garde presque toute la
              // place libre : grow-[999] contre grow)
              <ul className="space-y-2.5">
                {lignes.map(({ r: d, sort }) => (
                  <li key={d.id} aria-hidden={sort || undefined} className={`groupe border border-trait px-3 py-3 shadow-carte ${sort ? 'demande-sort pointer-events-none' : ''}`}>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2.5">
                      <div className="flex min-w-[8.25rem] grow-[999] basis-0 items-center gap-2.5">
                        <Avatar m={d} size={44} />
                        <div className="min-w-0 flex-1">
                          <h3 className="wrap-break-word font-rond text-corps font-bold leading-tight">{d.display_name}</h3>
                          <p className="mt-0.5 whitespace-nowrap text-note text-brume">{Ago(d.created_at)}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 grow gap-2">{boutons(d, true)}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {/* le planning de garde : qui entre dans la maison ne le voit pas, sauf si son parent l'a montré (Elisa, 24 déc.) */}
            {plannings.map(({ prive, noms, n }) => (
              <p key={String(prive)} className="mt-3 flex items-start gap-2 rounded-[14px] bg-teinte-doux px-3 py-2.5 text-sous font-semibold text-teinte-fonce">
                {prive ? <Lock size={16} strokeWidth={2.6} className="mt-[3px] shrink-0" aria-hidden="true" /> : <Users size={16} strokeWidth={2.6} className="mt-[3px] shrink-0" aria-hidden="true" />}
                <span>{prive ? `${n > 1 ? 'Les plannings' : 'Le planning'} de garde ${elideDe(noms)} ${n > 1 ? 'restent privés' : 'reste privé'} : personne d’autre que toi ne ${n > 1 ? 'les' : 'le'} voit.` : `Tu as montré ${n > 1 ? 'les plannings' : 'le planning'} de garde ${elideDe(noms)} à ta maison : ${n > 1 ? 'ils seront visibles' : 'il sera visible'} aussi.`}</span>
              </p>
            ))}
            {carte && <>
              <div className="mt-4 flex gap-2.5">{boutons(carte, false)}</div>
              {inconnu(carte)}
            </>}
          </>)}

          {etape.k === 'reconnaitre' && <Texte haut={portrait(etape.r)} texte="Le nom et le personnage ont été choisis par cette personne. En cas de doute, contacte‑la avant de lui ouvrir les portes de ta maison.">
            <Btn disabled={enCours || !places} onClick={() => void accepter(etape.r)}>{enCours ? 'La porte s’ouvre…' : `Oui, je reconnais ${nom}`}</Btn>
            {annuler()}
          </Texte>}

          {etape.k === 'refuser' && <Texte haut={portrait(etape.r)} texte="Cette personne ne rejoindra pas la maison. Elle pourra toutefois envoyer une nouvelle demande.">
            <button type="button" data-haptique="alerte" disabled={enCours} onClick={() => void refuser(etape.r)} className="presse flex min-h-[50px] w-full items-center justify-center rounded-full bg-rouge px-5 text-corps font-bold text-white disabled:opacity-60">{enCours ? 'Un instant…' : 'Refuser la demande'}</button>
            {annuler()}
            {liste && inconnu(etape.r)}
          </Texte>}

          {etape.k === 'inconnu' && <Texte haut={portrait(etape.r)} texte="Pour protéger votre maison, tu peux bloquer cette personne et renouveler votre code d’invitation.">
            <div className="groupe mb-4 border border-trait text-left shadow-carte">
              <Case on={bloquer} onChange={setBloquer}>Empêcher cette personne d’envoyer de nouvelles demandes</Case>
              <Case on={changerCode} onChange={setChangerCode} last>Désactiver l’ancien code d’invitation et en créer un nouveau</Case>
            </div>
            <button type="button" data-haptique="alerte" disabled={enCours} onClick={() => void proteger(etape.r)} className="presse flex min-h-[50px] w-full items-center justify-center rounded-full bg-rouge px-5 text-corps font-bold text-white disabled:opacity-60">{enCours ? 'Un instant…' : bloquer ? 'Refuser et bloquer' : changerCode ? 'Refuser et changer le code' : 'Refuser la demande'}</button>
            {annuler()}
          </Texte>}

          {etape.k === 'protegee' && <Texte
            haut={<span className="protegee" aria-hidden="true"><img src="./art/porte-panda.webp" alt="" draggable={false} /><i><ShieldCheck size={34} strokeWidth={2.1} /></i></span>}
            texte={etape.bloque
              ? `Cette personne ne pourra plus envoyer de demande avec ce compte. ${etape.code ? 'Ton ancien code d’invitation a également été désactivé.' : 'Ton code d’invitation n’a pas changé.'}`
              : 'Ton ancien code d’invitation a été désactivé. Cette personne n’est pas bloquée : avec le nouveau code, elle pourrait refaire une demande.'}>
            {etape.code && <NouveauCode code={etape.code} />}
            <button type="button" onClick={() => (tap(), etape.reste ? setEtape({ k: 'voir' }) : onClose())} className="presse mt-1 min-h-11 w-full rounded-full text-sous font-semibold text-teinte-fonce">Terminer</button>
          </Texte>}
        </div>
      </HauteurDouce>
      {accueilli && (
        <ArriveeProche
          membre={nouveau ?? accueilli.r}
          maison={state.family.name}
          onBienvenue={() => (tap(), setAccueilli(null), onBienvenue(nouveau?.id ?? null))}
          onContinuer={() => {
            tap()
            const fini = accueilli.derniere
            setAccueilli(null)
            if (fini) onClose()
            else setEtape({ k: 'voir' })
          }}
        />
      )}
    </Sheet>
  )
}

/** « Partager le nouveau code », après avoir bloqué quelqu'un ; copié, le bouton le dit. */
export function NouveauCode({ code }: { code: string }) {
  const { state } = useHome()
  const [copie, setCopie] = useState(false)
  const partager = async () => {
    tap()
    if ((await shareInvite(state.family.name, code, state.me.display_name)) !== 'copie') return
    success()
    setCopie(true)
    window.setTimeout(() => setCopie(false), 2200)
  }
  return (
    <Btn onClick={() => void partager()}>
      <span className="bascule" data-on={copie}>
        <span className="bascule-off inline-flex items-center gap-2" aria-hidden={copie}><Share size={18} aria-hidden="true" /> Partager le nouveau code</span>
        <span className="bascule-on inline-flex items-center gap-2" aria-hidden="true"><Check size={19} strokeWidth={3} /> Invitation copiée</span>
      </span>
    </Btn>
  )
}

/** Une étape : l'image, une phrase, puis ses boutons, toujours dans le même ordre. */
export function Texte({ haut, texte, children }: { haut: ReactNode; texte: string; children: ReactNode }) {
  return (
    <div className="text-center">
      {haut}
      <p className="mx-auto mb-5 max-w-[320px] text-sous text-brume">{texte}</p>
      {children}
    </div>
  )
}

/** Une case à cocher sur toute la ligne : lilas pâle quand elle est cochée (le plein reste au bouton qui valide). */
export function Case({ on, onChange, last, children }: { on: boolean; onChange: (v: boolean) => void; last?: boolean; children: ReactNode }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} onClick={() => (select(), onChange(!on))} className={`presse-ligne flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2.5 text-left ${last ? '' : 'border-b border-trait'}`}>
      <span className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[9px] transition-colors duration-200 ${on ? 'bg-[#ebe2ff] text-[#5a35bd]' : 'shadow-[inset_0_0_0_2px_#CFC9DC]'}`} aria-hidden="true">{on && <Check size={16} strokeWidth={3.4} className="coche-saut" />}</span>
      <span className="min-w-0 flex-1 text-sous font-semibold leading-snug">{children}</span>
    </button>
  )
}
