import { useRef, useState } from 'react'
import { tap } from '../lib/haptic'
import { marquerScene } from '../lib/scenesAccueil'
import { useHome } from '../lib/store'
import type { JoinRequest } from '../lib/types'
import { Ago } from '../lib/util'
import { Avatar, confirmer } from './ui'
import { EcranPanda } from './victoire'

// Les mots des demandes (Elisa, 21 déc.) : une seule, on parle de la personne (« On accueille Ely ? ») ; plusieurs, de
// la maison (« Qui rejoint la maison ? »), avec leurs prénoms sur le bandeau de Notre famille.

/** « Ely », « Ely et Inès », « Ely, Inès, Noé et Lina », puis « Ely, Inès, Noé et 3 autres » au-delà de quatre. */
export function nomsDemandes(demandes: Pick<JoinRequest, 'display_name'>[]): string {
  const noms = demandes.map((d) => d.display_name)
  if (noms.length <= 1) return noms[0] ?? ''
  if (noms.length <= 4) return `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`
  return `${noms.slice(0, 3).join(', ')} et ${noms.length - 3} autres`
}

/** Le titre de la fenêtre des demandes. */
export function titreDemandes(demandes: Pick<JoinRequest, 'display_name'>[]): string {
  return demandes.length === 1 ? `On accueille ${demandes[0].display_name} ?` : 'Qui rejoint la maison ?'
}

/** Demandes d’entrée, réservées aux responsables de la maison. */
export function JoinRequests({ places }: { places: number }) {
  const { state, run } = useHome()
  const [enCours, setEnCours] = useState<string | null>(null)
  // accepté : Panda lui fait un gros câlin de bienvenue (Elisa, 6 déc. : « le proche qui rejoint la maison »)
  const [accueilli, setAccueilli] = useState<string | null>(null)
  const traitement = useRef(false)

  async function repondre(demande: JoinRequest, accepter: boolean) {
    if (traitement.current || (accepter && !places)) return
    traitement.current = true
    setEnCours(demande.id)
    try {
      if (!accepter && !(await confirmer({
        title: `Refuser la demande de ${demande.display_name} ?`,
        message: 'Cette personne n’aura pas accès à la maison.',
        confirm: 'Refuser la demande',
        destructive: true,
      }))) return
      if ((await run((api) => api.answerRequest(demande.id, accepter))) && accepter) {
        // l'accueil ne refera pas la fête : je viens de la vivre
        marquerScene(`accueilli:${demande.display_name}`)
        setAccueilli(demande.display_name)
      }
    } finally {
      traitement.current = false
      setEnCours(null)
    }
  }

  const fete = accueilli && (
    <EcranPanda
      nom="bienvenue"
      tag="Bienvenue !"
      titre={
        <>
          <em>{accueilli.split(' ')[0]}</em> fait partie de la maison !
        </>
      }
      sous="Toute la famille peut lui dire bonjour"
      onOk={() => (tap(), setAccueilli(null))}
      mots={['Un gros câlin !', 'Plus on est de fous…', 'La maison s’agrandit !']}
    />
  )

  if (!state.requests.length)
    return (
      <>
        <p className="rounded-[16px] bg-carte px-4 py-3 text-sous text-brume" role="status">Toutes les demandes ont été examinées.</p>
        {fete}
      </>
    )

  const seule = state.requests.length === 1
  const boutons = (r: JoinRequest, compact: boolean) => (
    <>
      <button type="button" onClick={() => (tap(), void repondre(r, false))} disabled={!!enCours} aria-label={`Refuser la demande de ${r.display_name}`} className={`presse rounded-full bg-remplissage text-sous font-semibold text-encre disabled:opacity-50 ${compact ? 'min-h-10 flex-1 px-3' : 'min-h-11 flex-1 px-3'}`}>
        Refuser
      </button>
      <button type="button" onClick={() => (tap(), void repondre(r, true))} disabled={!!enCours || !places} aria-label={`Accepter la demande de ${r.display_name}`} className={`presse rounded-full bg-teinte text-sous font-semibold text-white disabled:bg-remplissage disabled:text-brume ${compact ? 'min-h-10 flex-1 px-3' : 'min-h-11 flex-1 px-3'}`}>
        {enCours === r.id ? (compact ? '…' : 'En cours…') : 'Accepter'}
      </button>
    </>
  )

  return (
    <>
      <p className="mb-3 px-1 text-sous text-brume">
        {seule
          ? `Si tu acceptes, ${state.requests[0].display_name} rejoindra la maison et pourra voir les humeurs, le fil et l’agenda.`
          : 'Chaque personne que tu acceptes pourra voir les humeurs, le fil et l’agenda de la maison.'}
      </p>
      {!places && <p className="mb-3 rounded-[14px] bg-peche-doux px-3 py-2.5 text-sous font-semibold text-peche-fonce">Toutes les places sont prises. Une place doit se libérer pour accepter une demande.</p>}
      {seule ? (
        // une seule demande : la grande carte, ses deux boutons en bas
        <div className="groupe border border-trait p-3.5 shadow-carte">
          <div className="flex items-center gap-3">
            <Avatar m={state.requests[0]} size={52} />
            <div className="min-w-0 flex-1">
              <h3 className="wrap-break-word font-rond text-titre3 leading-tight">{state.requests[0].display_name}</h3>
              <p className="mt-0.5 text-note text-brume">Demande reçue {Ago(state.requests[0].created_at).toLowerCase()}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">{boutons(state.requests[0], false)}</div>
        </div>
      ) : (
        // plusieurs : une ligne chacun, Refuser / Accepter à droite ; sur un écran trop étroit (ou en texte agrandi),
        // les boutons passent dessous et prennent toute la largeur (sur la même ligne, le nom garde presque toute la
        // place libre : grow-[999] contre grow)
        <ul className="space-y-2.5">
          {state.requests.map((r) => (
            <li key={r.id} className="groupe border border-trait px-3 py-3 shadow-carte">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2.5">
                <div className="flex min-w-[8.25rem] grow-[999] basis-0 items-center gap-2.5">
                  <Avatar m={r} size={44} />
                  <div className="min-w-0 flex-1">
                    <h3 className="wrap-break-word font-rond text-corps font-bold leading-tight">{r.display_name}</h3>
                    <p className="mt-0.5 whitespace-nowrap text-note text-brume">{Ago(r.created_at)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 grow gap-2">{boutons(r, true)}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {fete}
    </>
  )
}
