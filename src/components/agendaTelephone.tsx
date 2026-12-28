// « Synchroniser mon agenda » (Elisa, 17 déc.) : choisir les calendriers de l'iPhone à suivre, et les relire à chaque
// ouverture de l'appli (lib/agendaTelephone.ts). Dans l'accueil d'une maison et dans Famille › Réglages.
import { MochiVide } from './mochiVide'
import { CalendarSync, Check } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { agendaPossible, arreterSync, lireSync, mesCalendriers, synchroniser, type Calendrier } from '../lib/agendaTelephone'
import { select, success, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { Acces } from '../lib/accesTaches'
import { ChoixAcces } from './choixAcces'
import { Btn, Sheet } from './ui'

/** Rien à l'écran : les calendriers suivis sont relus à l'ouverture et au retour dans l'appli (toutes les 10 min au plus). */
export function SuiviAgenda() {
  const { state, api, reload } = useHome()
  const fid = state.family.id
  const vu = useRef(state)
  vu.current = state
  useEffect(() => {
    if (!agendaPossible()) return
    const relire = async () => {
      const g = lireSync(fid, vu.current.me.id)
      if (!g || document.visibilityState !== 'visible' || Date.now() - g.lu < 10 * 60000 || vu.current.family.id !== fid) return
      try {
        if ((await synchroniser(api, fid, vu.current.me.id)).change) await reload()
      } catch {
        /* pas de réseau, ou l'accès retiré dans les Réglages : l'agenda reste comme il est */
      }
    }
    void relire()
    const retour = () => void relire()
    document.addEventListener('visibilitychange', retour)
    return () => document.removeEventListener('visibilitychange', retour)
  }, [fid, api, reload])
  return null
}

type Etat = 'lecture' | 'choix' | 'refuse' | 'envoi' | 'fait'

/** Les calendriers de l'iPhone, à cocher. iOS demande l'accès dès l'ouverture de la feuille (elle ne sert qu'à ça). */
export function AgendaTelephoneSheet({ onClose, onFait }: { onClose: () => void; onFait?: (n: number) => void }) {
  const { state, api, reload } = useHome()
  const fid = state.family.id
  const [etat, setEtat] = useState<Etat>('lecture')
  const [liste, setListe] = useState<Calendrier[]>([])
  const [acces, setAcces] = useState<Acces>(() => lireSync(fid, state.me.id)?.acces ?? { visibilite: 'prive', visible_par: [] })
  const [choix, setChoix] = useState<string[]>(() => lireSync(fid, state.me.id)?.calendriers ?? [])
  const [suivi] = useState(() => !!lireSync(fid, state.me.id))
  const [arrives, setArrives] = useState(0)
  const [erreur, setErreur] = useState(false)
  const lire = useCallback(() => {
    setEtat('lecture')
    mesCalendriers().then(
      (r) => (setListe(r.liste), setEtat(r.refuse ? 'refuse' : 'choix')),
      () => setEtat('refuse'),
    )
  }, [])
  useEffect(lire, [lire])
  const comptes = [...new Set(liste.map((c) => c.compte))]

  const valider = async () => {
    setErreur(false)
    setEtat('envoi')
    try {
      const r = await synchroniser(api, fid, state.me.id, choix, acces)
      await reload()
      setArrives(r.ajoutes)
      setEtat('fait')
      success()
      onFait?.(r.ajoutes)
      window.setTimeout(onClose, 1100)
    } catch {
      setErreur(true)
      setEtat('choix')
    }
  }

  return (
    <Sheet
      title="Synchroniser mon agenda"
      onClose={onClose}
      footer={etat === 'refuse' ? undefined : (
        <Btn disabled={etat === 'lecture' || etat === 'envoi' || !choix.length} onClick={() => etat === 'choix' && void valider()}>
          {etat === 'fait' ? <><Check size={19} strokeWidth={3} className="anim-pop" aria-hidden="true" /> {arrives > 1 ? `${arrives} rendez-vous ajoutés` : arrives === 1 ? 'Un rendez-vous ajouté' : 'Ton agenda est à jour'}</>
            : etat === 'envoi' ? 'Synchronisation en cours…' : 'Synchroniser'}
        </Btn>
      )}
    >
      {etat === 'refuse' ? (
        <>
          <p className="text-sous text-brume">Nidoo n’a pas accès à ton calendrier. Dans ses réglages, touche Calendriers et choisis « Accès complet ».</p>
          <a href="app-settings:" onClick={() => tap()} className="presse mt-3 inline-flex min-h-11 items-center rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce">Ouvrir les réglages</a>
        </>
      ) : (
        <>
          <p className="text-sous text-brume">Choisis les calendriers à synchroniser. Les événements des trois prochains mois et leurs modifications seront importés dans Nidoo.</p>
          {!!liste.length && (
            <section className="mt-4">
              <h3 className="text-sous font-semibold">Qui verra les nouveaux rendez-vous ?</h3>
              <ChoixAcces evenement grand surFond acces={acces} onChange={setAcces} members={state.members} moi={state.me.id} pour={null} disabled={etat !== 'choix'} />
              <p className="mt-1 text-note text-brume">Les rendez-vous déjà importés gardent leur visibilité.</p>
            </section>
          )}
          {etat === 'lecture' && <p className="py-8 text-center text-sous text-brume" role="status">Recherche de tes calendriers…</p>}
          {comptes.map((compte) => (
            <section key={compte} className="mt-4" aria-label={compte}>
              <h3 className="mb-1.5 px-1 text-note font-semibold text-brume">{compte || 'Sur cet iPhone'}</h3>
              <div className="groupe shadow-carte" role="group">
                {liste.filter((c) => c.compte === compte).map((c, i, l) => {
                  const on = choix.includes(c.id)
                  return (
                    <button key={c.id} type="button" role="checkbox" aria-checked={on} onClick={() => (select(), setChoix((x) => (on ? x.filter((y) => y !== c.id) : [...x, c.id])))}
                      className={`presse-ligne flex min-h-[54px] w-full items-center gap-3 px-3.5 text-left ${i < l.length - 1 ? 'border-b border-trait' : ''}`}>
                      <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: c.couleur }} />
                      <span className="min-w-0 flex-1 truncate text-corps font-semibold">{c.nom}</span>
                      <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors duration-200 ${on ? 'bg-teinte text-white' : 'shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.25)]'}`}>
                        {on && <Check size={14} strokeWidth={3.2} />}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          ))}
          {etat === 'choix' && !liste.length && <MochiVide petit pose="ici" texte="Aucun calendrier disponible sur cet iPhone." />}
          {etat !== 'lecture' && (
            <p className="mt-4 flex gap-2.5 px-1 text-note leading-snug text-brume">
              <CalendarSync size={17} strokeWidth={2.3} className="mt-px shrink-0" aria-hidden="true" />
              <span>Ton Google Agenda n’est pas là ? Ajoute ton compte dans les Réglages de l’iPhone (Calendrier, puis Comptes), et reviens.</span>
            </p>
          )}
          {erreur && <p role="alert" className="mt-3 rounded-2xl bg-peche-doux px-3.5 py-2.5 text-sous text-peche-fonce">La synchronisation n’a pas abouti. Réessaie.</p>}
          {suivi && etat === 'choix' && (
            <button type="button" onClick={() => (tap(), arreterSync(fid, state.me.id), onClose())} className="presse mt-3 flex min-h-11 w-full items-center justify-center text-sous font-semibold text-rouge">Arrêter la synchronisation</button>
          )}
        </>
      )}
    </Sheet>
  )
}
