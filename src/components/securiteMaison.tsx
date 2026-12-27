// « Confidentialité et sécurité » de la maison (Elisa, 25 déc.) : qui invite, qui répond aux demandes, et ce qui s'est passé à la
// porte. Tout est vérifié par la base (20261225174043_demandes_securite.sql) ; l'écran ne montre que ce qu'on peut régler.
import { History, KeyRound, ShieldCheck, ShieldOff, UserRoundCheck } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { select, success, tap } from '../lib/haptic'
import { accepteDemandes } from '../lib/invitation'
import { useHome } from '../lib/store'
import type { DemandePassee, Member, PersonneBloquee, ReglagesAcces, ReglagesNotifications } from '../lib/types'
import { errorText } from '../lib/util'
import { Avatar, confirmer, HauteurDouce, Row, Segments, Sheet, Switch, Volet } from './ui'
import { Repli } from './gestes'

type Vue = 'reglages' | 'bloquees' | 'historique'
const jour = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', ...(new Date(d).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' as const }) })

/** Nommer quelqu'un responsable, ou lui retirer ce rôle : on dit d'abord ce que ça change. Au même endroit pour cette page et la fiche du proche. */
export function useRole() {
  const { run } = useHome()
  return async (m: Member): Promise<void> => {
    const boss = m.role === 'responsable', role = boss ? 'membre' as const : 'responsable' as const
    if (!(await confirmer(boss
      ? { title: `${m.display_name} ne sera plus responsable ?`, message: 'Cette personne reste dans la maison, sans gérer les demandes ni le code.', confirm: 'Retirer ce rôle', icone: <ShieldOff size={24} strokeWidth={2.3} /> }
      : { title: `Nommer ${m.display_name} responsable ?`, message: 'Cette personne pourra, comme toi, accepter ou retirer quelqu’un, et gérer le code et les réglages de la maison.', confirm: 'Nommer responsable', icone: <ShieldCheck size={24} strokeWidth={2.3} /> }))) return
    if (await run((a) => a.setRole(m.id, role), undefined, (s) => ({ ...s, members: s.members.map((x) => (x.id === m.id ? { ...x, role } : x)) }))) success()
  }
}

export function SecuriteMaisonSheet({ onClose, onCode }: { onClose: () => void; /** le code d'invitation, dans sa feuille */ onCode: () => void }) {
  const { state, api, run } = useHome()
  const { family, me, members } = state
  const [vue, setVue] = useState<Vue>('reglages')
  const [bloquees, setBloquees] = useState<PersonneBloquee[] | null>(null)
  const [passees, setPassees] = useState<DemandePassee[] | null>(null)
  const [notifs, setNotifs] = useState<ReglagesNotifications | null>(null)
  const [souci, setSouci] = useState('')
  const reponds = accepteDemandes(me, family, members)
  const createur = members.find((m) => m.user_id === family.created_by && m.role === 'responsable')
  // (un enfant sans téléphone n'a pas de compte : il ne peut pas l'être)
  const comptes = members.filter((m) => m.user_id && m.id !== me.id), seul = !comptes.some((m) => m.role === 'responsable'), changerRole = useRole()
  useEffect(() => {
    if (!reponds) return
    let vivant = true
    const dire = (e: unknown) => { if (vivant) setSouci(errorText(e)) }
    api.personnesBloquees(family.id).then((l) => vivant && setBloquees(l)).catch(dire)
    api.historiqueDemandes(family.id).then((l) => vivant && setPassees(l)).catch(dire)
    api.reglagesNotifications().then((r) => vivant && setNotifs(r)).catch(() => undefined)
    return () => { vivant = false }
  }, [api, family.id, reponds])
  // réglé d'avance à l'écran ; si la base refuse, « run » le dit et tout revient
  const regler = (r: ReglagesAcces) => void run((a) => a.reglerAcces(family.id, r), undefined, (s) => ({ ...s, family: { ...s.family, ...r } }))
  const prevenir = (v: boolean) => {
    if (!notifs) return
    const avant = notifs
    setNotifs({ ...notifs, demandes: v })
    void api.reglerNotifications({ ...notifs, demandes: v }).catch(() => setNotifs(avant))
  }

  return (
    <Sheet title={vue === 'bloquees' ? 'Personnes bloquées' : vue === 'historique' ? 'Historique des demandes' : 'Confidentialité et sécurité'} onClose={onClose} retour={vue === 'reglages' ? undefined : () => setVue('reglages')}>
      <HauteurDouce className="-mx-5 px-5 pb-1">
        <div key={vue} className={vue === 'reglages' ? '' : 'anim-fondu'}>
          {vue === 'reglages' && <>
            {/* (Elisa, 27 déc. : « Il n'y a qu'un responsable, non ? » : on pouvait en nommer un autre, au fond de sa fiche) */}
            <Groupe titre="Responsables">
              <Personne m={me} toi last={!comptes.length} />
              {comptes.map((m, i) => <Personne key={m.id} m={m} last={i === comptes.length - 1} onChange={() => void changerRole(m)} />)}
              {!comptes.length && <p className="border-t border-trait px-4 py-3 text-note text-brume">Quand un proche aura rejoint la maison avec son téléphone, tu pourras le nommer responsable ici.</p>}
            </Groupe>
            <Groupe titre="Inviter">
              <Row icon={<KeyRound size={16} strokeWidth={2.4} />} label="Code d’invitation" value={family.invite_code} onClick={onCode} />
              <Choix titre="Qui peut inviter un proche ?" detail={family.qui_invite === 'tous' ? 'Tous ceux qui ont un compte ici voient le code. Chaque demande attend toujours une réponse.' : undefined}>
                <Segments value={family.qui_invite ?? 'responsables'} onChange={(v) => regler({ qui_invite: v })} options={[{ key: 'responsables', label: seul ? 'Moi uniquement' : 'Les responsables' }, { key: 'tous', label: 'Toute la maison' }]} />
              </Choix>
              <Interrupteur titre="Montrer nos personnages" detail="Sur l’invitation ouverte, sans les prénoms ni les enfants sans téléphone" on={family.invitation_proches !== false} onChange={(v) => regler({ invitation_proches: v })} last />
            </Groupe>
            <Groupe titre="Accepter">
              {/* la personne qui a créé la maison est la seule à pouvoir se le réserver, ou le rendre aux autres ; seule responsable, rien à choisir */}
              {seul ? null : me.user_id === family.created_by ? (
                <Choix titre="Qui peut accepter les demandes ?" last={!reponds}>
                  <Segments value={family.qui_accepte ?? 'responsables'} onChange={(v) => regler({ qui_accepte: v })} options={[{ key: 'responsables', label: 'Les responsables' }, { key: 'createur', label: 'Moi uniquement' }]} />
                </Choix>
              ) : (
                <Row icon={<UserRoundCheck size={17} strokeWidth={2.4} />} label="Qui peut accepter" value={family.qui_accepte === 'createur' && createur ? createur.display_name : 'Les responsables'} last={!reponds} />
              )}
              {reponds && <>
                {notifs?.demandes !== undefined && <Interrupteur titre="Me prévenir d’une demande" detail="Une notification sur ton iPhone, même l’appli fermée" on={notifs.demandes} onChange={prevenir} />}
                <Row icon={<History size={17} strokeWidth={2.4} />} label="Historique des demandes" onClick={() => (tap(), setVue('historique'))} />
                <Row icon={<ShieldOff size={17} strokeWidth={2.4} />} label="Personnes bloquées" value={bloquees ? (bloquees.length ? String(bloquees.length) : 'Aucune') : undefined} onClick={() => (tap(), setVue('bloquees'))} last />
              </>}
            </Groupe>
            {souci && <p role="alert" className="mt-3 px-1 text-note font-semibold text-peche-fonce">{souci}</p>}
          </>}
          {vue === 'bloquees' && <Bloquees liste={bloquees ?? []} retirer={async (p) => {
            if (!(await run((a) => a.debloquerPersonne(p.id)))) return false
            success()
            return true
          }} parti={(p) => setBloquees((l) => (l ?? []).filter((x) => x.id !== p.id))} />}
          {vue === 'historique' && (passees?.length ? <>
            <ul className="groupe shadow-carte">
              {passees.map((d, i) => (
                <li key={d.id} className="flex items-center gap-3 pl-3.5">
                  <Avatar m={d} size={42} />
                  <span className={`flex min-h-[62px] min-w-0 flex-1 flex-col justify-center py-2 pr-3.5 ${i < passees.length - 1 ? 'border-b border-trait' : ''}`}>
                    <span className="wrap-break-word text-corps font-semibold leading-snug">{d.display_name}</span>
                    <span className="text-note text-brume"><span className={d.issue === 'acceptee' ? 'font-semibold text-vert-fonce' : d.issue === 'bloquee' ? 'font-semibold text-peche-fonce' : 'font-semibold'}>{d.issue === 'acceptee' ? 'Acceptée' : d.issue === 'bloquee' ? 'Bloquée' : 'Refusée'}</span>{d.repondu_par ? ` par ${d.repondu_par}` : ''} · {jour(d.repondu_le)}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2.5 px-1 text-note text-brume">Une demande s’efface d’ici au bout d’un an.</p>
          </> : <Rien icone={<History size={24} strokeWidth={2.2} />}>{passees ? 'Aucune demande pour l’instant.' : 'Un instant…'}</Rien>)}
        </div>
      </HauteurDouce>
    </Sheet>
  )
}

function Bloquees({ liste, retirer, parti }: { liste: PersonneBloquee[]; retirer: (p: PersonneBloquee) => Promise<boolean>; parti: (p: PersonneBloquee) => void }) {
  const [demande, setDemande] = useState<string | null>(null)
  const [part, setPart] = useState<string | null>(null)
  if (!liste.length) return <Rien icone={<ShieldOff size={24} strokeWidth={2.2} />}>Personne n’est bloqué.</Rien>
  const debloquer = async (p: PersonneBloquee) => {
    setDemande(null)
    if (!(await retirer(p))) return
    setPart(p.id)
    window.setTimeout(() => (parti(p), setPart(null)), 460)
  }
  return <>
    <ul className="groupe shadow-carte">
      {liste.map((p, i) => (
        <li key={p.id}>
          <Repli ferme={part === p.id} depart>
            <div className={i < liste.length - 1 ? 'trait-ligne' : 'trait-ligne trait-ligne-fin'}>
              <div className="flex min-h-[64px] items-center gap-3 px-3.5 py-2">
                <Avatar m={p} size={42} />
                <span className="min-w-0 flex-1">
                  <span className="block wrap-break-word text-corps font-semibold leading-snug">{p.display_name}</span>
                  <span className="block text-note text-brume">{p.bloque_par ? `Par ${p.bloque_par}, le` : 'Le'} {jour(p.created_at)}</span>
                </span>
                <button type="button" aria-expanded={demande === p.id} aria-label={`Débloquer ${p.display_name}`} onClick={() => (tap(), setDemande(demande === p.id ? null : p.id))} className="presse min-h-10 shrink-0 rounded-full bg-remplissage px-3.5 text-sous font-semibold text-encre">Débloquer</button>
              </div>
              <Volet ouvert={demande === p.id} guider="contenu">
                <div className="mx-3.5 mb-3 rounded-[18px] bg-doux px-3.5 pb-3 pt-2.5">
                  <p className="text-note text-brume">Avec un code valable, cette personne pourra de nouveau demander à entrer.</p>
                  <div className="mt-2.5 flex gap-2">
                    <button type="button" onClick={() => (tap(), setDemande(null))} className="presse min-h-11 flex-1 rounded-full bg-carte text-sous font-semibold text-brume">Annuler</button>
                    <button type="button" onClick={() => void debloquer(p)} style={{ boxShadow: 'none' }} className="presse ios-primary min-h-11 flex-1 rounded-full text-sous font-bold text-white">Débloquer</button>
                  </div>
                </div>
              </Volet>
            </div>
          </Repli>
        </li>
      ))}
    </ul>
    <p className="mt-2.5 px-1 text-note text-brume">Changer de pseudo ou de personnage ne suffit pas pour revenir. Rien ne dit à la personne qu’elle est bloquée.</p>
  </>
}

/** Une personne qui a un compte : responsable ou non. Soi-même, ça se lit seulement (quelqu'un d'autre peut le changer). */
const Personne = ({ m, toi, last, onChange }: { m: Member; toi?: boolean; last?: boolean; onChange?: () => void }) => {
  const on = m.role === 'responsable'
  return (
    <div className={`flex min-h-[62px] items-center gap-3 px-4 py-2 ${last ? '' : 'border-b border-trait'}`}>
      <Avatar m={m} size={40} />
      <span className="min-w-0 flex-1 wrap-break-word text-corps font-semibold">{m.display_name}{toi && <span className="font-normal text-brume"> (toi)</span>}</span>
      {onChange ? <Switch on={on} label={`${m.display_name}, responsable`} onChange={() => (select(), onChange())} /> : on && <span className="shrink-0 text-sous text-brume">Responsable</span>}
    </div>
  )
}
const Rien = ({ icone, children }: { icone: ReactNode; children: ReactNode }) => (
  <div className="flex flex-col items-center pb-6 pt-4 text-center">
    <span className="grid h-14 w-14 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" aria-hidden="true">{icone}</span>
    <p className="mt-3 text-sous text-brume" role="status">{children}</p>
  </div>
)
const Groupe = ({ titre, children }: { titre: string; children: ReactNode }) => (
  <section className="mb-5 last:mb-1">
    <h3 className="mb-2 px-1 font-rond text-titre3">{titre}</h3>
    <div className="groupe shadow-carte">{children}</div>
  </section>
)
const Choix = ({ titre, detail, last, children }: { titre: string; detail?: string; last?: boolean; children: ReactNode }) => (
  <div className={`px-4 py-3 ${last ? '' : 'border-b border-trait'}`}>
    <p className="mb-2 text-corps">{titre}</p>
    {children}
    {detail && <p className="anim-fondu mt-2 text-note text-brume">{detail}</p>}
  </div>
)
const Interrupteur = ({ titre, detail, on, onChange, last }: { titre: string; detail: string; on: boolean; onChange: (v: boolean) => void; last?: boolean }) => (
  <div className={`flex items-center gap-3 px-4 py-3 ${last ? '' : 'border-b border-trait'}`}>
    <div className="min-w-0 flex-1">
      <p className="text-corps">{titre}</p>
      <p className="text-note text-brume">{detail}</p>
    </div>
    <Switch on={on} label={titre} onChange={(v) => (select(), onChange(v))} />
  </div>
)
