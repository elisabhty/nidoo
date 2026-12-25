// Les deux bouts d'une invitation (Elisa, 22 déc.) : la page de celui qui la reçoit (il écrit son code, ou le lien l'apporte
// toute cachetée), et celle de celui qui l'envoie. La même enveloppe, la même maison dedans.
import { Check, Copy } from 'lucide-react'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { LettresCode, useCopie } from '../components/copie'
import { Enveloppe, type EtatPli } from '../components/enveloppe'
import { CompagnonIci, IleNid, MochiALaCle } from '../components/ileNid'
import { Titre } from '../components/parcours'
import { quiAttend } from '../lib/arrivee'
import { CODE_LEN, normaliserCode } from '../lib/codeInvitation'
import { NOMS } from '../lib/connexionRegles'
import type { Dernier } from '../lib/dernierCompte'
import { ONBOARDING as T } from '../lib/textes'
import type { Apercu, HouseType } from '../lib/types'
import { familyLabel } from '../lib/util'

export type PliRecu = 'saisie' | 'scellee' | 'ouverte'
const NB = '\u00a0'

/** Les six cases, et le vrai champ par-dessus (invisible) : coller, dicter et le remplissage d'iOS marchent comme partout. */
export function SixCases({ code, changer, coller, valider, refus, cherche, aide, bloque }: {
  code: string; changer: (c: string) => void
  /** un message ou un lien collé : le code en est tiré */ coller: (texte: string) => void
  valider: () => void; refus: boolean; cherche: boolean; aide: string; bloque: boolean
}) {
  const champ = useRef<HTMLInputElement>(null)
  // on écrit toujours à la suite : le curseur ne se perd pas au milieu d'un champ qu'on ne voit pas
  const auBout = () => { const c = champ.current; if (c && (c.selectionStart !== c.value.length || c.selectionEnd !== c.value.length)) c.setSelectionRange(c.value.length, c.value.length) }
  useLayoutEffect(auBout, [code])
  return (
    <form noValidate onSubmit={(e) => (e.preventDefault(), valider())}>
      <div className="six" data-refus={refus || undefined} data-cherche={cherche || undefined}>
        {Array.from({ length: CODE_LEN }, (_, i) => (
          <span key={i} aria-hidden="true" className="six-case" data-la={i < code.length || undefined} data-ici={i === Math.min(code.length, CODE_LEN - 1) && code.length < CODE_LEN || undefined} style={{ '--i': i } as React.CSSProperties}>
            {code[i] && <span key={code[i]}>{code[i]}</span>}
          </span>
        ))}
        <input ref={champ} id="code-invitation" aria-label={T.join.field_label} inputMode="text" autoCapitalize="characters" autoComplete="one-time-code" autoCorrect="off" spellCheck={false}
          readOnly={bloque} enterKeyHint="go" aria-invalid={refus} aria-describedby={aide} value={code}
          onFocus={auBout} onSelect={auBout}
          onPaste={(e) => {
            if (bloque) return
            const texte = e.clipboardData.getData('text')
            if (texte.trim().length < CODE_LEN) return
            e.preventDefault()
            coller(texte)
          }}
          onChange={(e) => {
            // iOS colle parfois par ici (la suggestion au-dessus du clavier) : un message entier se lit aussi
            if (e.target.value.length > CODE_LEN + 4) return coller(e.target.value)
            changer(normaliserCode(e.target.value))
          }} />
      </div>
    </form>
  )
}

/** La page de celui qui arrive. */
export function PageRecue({ pli, direct, de, apercu, role, chezLui, habite, lueur, cherche, secoue, souci, expiree = false, ouvrir, saisie }: {
  pli: PliRecu
  /** on revient sur une invitation déjà ouverte */ direct: boolean
  de: string; apercu: Apercu | null
  /** mon rôle, si j'y habite déjà */ role?: 'responsable' | 'membre'
  /** la maison où ce téléphone habitait : il n'a plus qu'à se reconnecter */ chezLui?: Dernier | null
  /** « J'y habite déjà » (l'appli iPhone, pas encore connecté) */ habite?: () => void
  lueur: number; cherche: boolean; secoue: number
  /** un souci à dire sous l'enveloppe cachetée (pas de réseau) */ souci: string
  /** le code a plus de 7 jours */ expiree?: boolean
  ouvrir: () => void
  /** les cases et leur aide */ saisie: ReactNode
}) {
  const maison = apercu && 'maison' in apercu ? apercu : null
  const comp = maison && maison.etat !== 'dedans' ? maison.compagnon : null
  // Mochi tient déjà la clé : pas un deuxième panda roux à côté de lui
  const animal = comp && comp.espece !== 'panda' ? comp : null
  const personnes = maison && maison.etat !== 'dedans' ? maison.personnes : 0
  const proches = maison && maison.etat !== 'dedans' ? maison.proches : undefined
  return <>
    {pli === 'ouverte' && maison ? (
      <div key="ouverte" className={direct ? undefined : 'env-apres'}>
        <Titre sous={chezLui ? `La dernière fois, tu y entrais avec ${NOMS[chezLui.chez]}. Reconnecte-⁠toi, et te voilà chez toi.`
          : maison.etat === 'dedans' ? role === 'responsable' ? 'C’est ta maison, et tu en es responsable. Pas besoin d’invitation.' : 'Tu habites déjà ici. Pas besoin d’invitation.'
          : maison.etat === 'pleine' ? 'Il n’y a plus de place pour l’instant. Un responsable peut t’en faire une.'
            : quiAttend(maison.personnes, de, comp?.nom ?? null)}>
          {chezLui ? <>Mais c’est chez toi{chezLui.prenom ? <>, <em>{chezLui.prenom}</em></> : ''}{NB}!</> : maison.etat === 'pleine' ? <>La maison est complète</> : <em>{familyLabel(maison.nom)}</em>}
        </Titre>
      </div>
    ) : pli === 'scellee'
      ? <Titre key="scellee" sous="Une maison t’attend à l’intérieur. Touche l’enveloppe pour l’ouvrir.">{de ? `${de} t’invite${NB}!` : 'Une invitation pour toi'}</Titre>
      : expiree ? <Titre key="expiree" sous={T.join.expired_code}>{T.join.expired_title}</Titre>
      : <Titre key="saisie" sous={T.join.description}>{T.join.title}</Titre>}
    <div className="pc-scene">
      <Enveloppe etat={pli === 'ouverte' ? 'sortie' : 'scellee'} direct={direct} lueur={pli === 'scellee' ? 0.7 : lueur} cherche={cherche} secoue={secoue} personnes={personnes} proches={proches} expiree={expiree}
        onSceau={pli === 'scellee' ? ouvrir : undefined}>
        {maison && <IleNid type={maison.maison}><MochiALaCle />{animal && <CompagnonIci espece={animal.espece} nom={animal.nom} />}</IleNid>}
      </Enveloppe>
    </div>
    {habite && <button type="button" className="pc-lien env-habite" onClick={habite}>J’y habite déjà</button>}
    {pli === 'saisie' && !expiree && saisie}
    {pli === 'scellee' && souci && <p role="alert" className="pc-alerte">{souci}</p>}
  </>
}

/** La page de celui qui invite : sa maison dans l'enveloppe, et le code dessous. */
export function PageEnvoi({ etat, code, maison, compagnon }: { etat: Extract<EtatPli, 'dedans' | 'partie' | 'posee'>; code: string; maison: HouseType; compagnon: { espece: string; nom: string } | null }) {
  const { copie, vague, copier } = useCopie(2200)
  // envolée, puis « Inviter quelqu'un d'autre » : la maison, restée seule, rentre dans une nouvelle enveloppe
  const dehors = useRef(false)
  if (etat === 'posee') dehors.current = true
  return <>
    {etat === 'dedans'
      ? <Titre key="dedans" sous={code ? 'Ta maison est dans l’enveloppe. Envoie-⁠la à tes proches.' : 'Tu retrouveras ton invitation dans « Compte ».'}>Invite tes proches</Titre>
      : <Titre key="partie" sous="Dès qu’un proche l’ouvre, tu reçois sa demande. Tu choisis qui entre.">Invitation envoyée</Titre>}
    <div className="pc-scene">
      <Enveloppe etat={etat} rentre={dehors.current}>
        <IleNid type={maison}>{compagnon && <CompagnonIci muet espece={compagnon.espece} nom={compagnon.nom} />}</IleNid>
      </Enveloppe>
    </div>
    {code && <>
      <button type="button" onClick={(e) => void copier(code, e.currentTarget)} className="pc-ticket" aria-label={copie ? 'Code copié' : `Copier le code ${code}`}>
        <LettresCode code={code} vague={vague} className="pc-lettres" />
        {/* copié : la coche suffit (pas de bulle verte, Elisa, 3 déc.) */}
        {copie ? <Check strokeWidth={3} className="anim-pop" aria-hidden="true" /> : <Copy aria-hidden="true" />}
        <span className="sr-only" role="status">{copie ? 'Code copié' : ''}</span>
      </button>
      <p className="pc-note">{etat === 'dedans' ? `Tu pourras accepter ou refuser chaque demande. ${T.invite.code_validite}` : T.invite.code_validite}</p>
    </>}
  </>
}
