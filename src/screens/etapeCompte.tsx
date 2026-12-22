// « La clé de ta maison » (Elisa, 22 déc. : « oui, continuer avec Apple, continuer avec Google »). Le compte était
// invisible : l'iPhone perdu, la maison l'était aussi. On relie maintenant Apple ou Google juste avant d'entrer, et la même
// page ramène chez soi ceux qui ont déjà une maison (« J'ai déjà un compte », sur le film).
import { Check, LockKeyhole } from 'lucide-react'
import { Habitant, IleNid, MochiALaCle } from '../components/ileNid'
import { Titre } from '../components/parcours'
import { NOMS, type Fournisseur } from '../lib/connexionRegles'
import type { Circle, HouseType } from '../lib/types'
import { familyLabel } from '../lib/util'

export type EtatCompte =
  | { la: 'choix' }
  /** relié à l'instant : la clé est à lui */ | { la: 'pret'; chez: Fournisseur }
  /** ce compte a déjà une ou plusieurs maisons */ | { la: 'retrouve'; maisons: Circle[] }
  /** il a bien un compte, mais pas de maison */ | { la: 'sans'; chez: Fournisseur }

export function PageCompte({ etat, revenir, type, avatar, souci }: {
  etat: EtatCompte
  /** « J'ai déjà un compte » : on rentre chez soi, on ne crée rien */ revenir: boolean
  type: HouseType
  avatar?: string
  /** un message est affiché au-dessus des boutons : il prend la place de la note */ souci: boolean
}) {
  const chez = etat.la === 'retrouve' ? etat.maisons[0] : null
  const plusieurs = etat.la === 'retrouve' && etat.maisons.length > 1
  return <>
    {chez ? <Titre key="retrouve" sous={plusieurs ? 'Tes maisons t’attendaient.' : <>« {familyLabel(chez.family.name)} » t’attendait.</>}>Te revoilà, <em>{chez.me.display_name}</em>&nbsp;!</Titre>
      : etat.la === 'pret' ? <Titre key="pret" sous="Tu pourras rentrer chez toi depuis n’importe quel iPhone.">Voilà la clé<br />de ta maison</Titre>
      : etat.la === 'sans' ? <Titre key="sans" sous={`Ton compte ${NOMS[etat.chez]} est prêt. Crée ta maison, ou rejoins celle de ta famille.`}>Pas encore de maison</Titre>
      : revenir ? <Titre key="revenir" sous="Choisis le compte auquel tu l’as reliée.">Retrouve ta maison</Titre>
      : <Titre key="choix" sous="Avec elle, tu rentres chez toi même si tu changes d’iPhone.">Garde la clé<br />de ta maison</Titre>}
    <div className="pc-scene">
      <IleNid key={chez ? 'chez' : 'ici'} type={chez?.family.house_type ?? type}>
        {chez ? <Habitant avatar={chez.me.avatar} /> : avatar && <Habitant avatar={avatar} />}
        <MochiALaCle />
        {/* Mochi m'en donne un double : la clé vole de sa main jusqu'à moi */}
        {etat.la === 'pret' && <span className="cx-cle" aria-hidden="true"><img src="./art/accueil/cle-or.webp" alt="" draggable={false} /></span>}
      </IleNid>
    </div>
    {!souci && <p className="pc-note" style={{ visibility: etat.la === 'choix' ? undefined : 'hidden' }}><LockKeyhole size={15} strokeWidth={2.2} aria-hidden="true" />Ta famille ne voit pas ton adresse e-mail.</p>}
  </>
}

/** À la place des boutons, une fois relié. */
export const Relie = ({ chez }: { chez: Fournisseur }) => (
  <p role="status" className="cx-pret anim-entre"><span><Check aria-hidden="true" /></span>Relié à {NOMS[chez]}</p>
)
