// La clé de la maison (Elisa, 22 déc. : « continuer avec Apple, continuer avec Google », puis « tous les cas possibles »). La
// maison est dessous (components/scene.tsx) ; ici, ce qu'on dit à chacun : celui qui commence, celui qui revient, le
// responsable qui a tapé son propre code, celui qui s'est trompé de bouton… (les décisions : lib/casCompte.ts)
import { Check, ChevronRight, LockKeyhole } from 'lucide-react'
import { Avatar } from '../components/ui'
import { Titre } from '../components/parcours'
import type { But, EtatCompte } from '../lib/casCompte'
import { NOMS, type Fournisseur } from '../lib/connexionRegles'
import type { Dernier } from '../lib/dernierCompte'
import { ago, familyLabel } from '../lib/util'

// (les espaces insécables : un guillemet ne part pas seul à la ligne)
const nom = (n: string) => `«\u00a0${familyLabel(n)}\u00a0»`
const depuis = (d: string) => ago(d).replace(/ (\S+)$/, '\u00a0$1')

function dire(etat: EtatCompte, but: But, dernier: Dernier | null): { titre: React.ReactNode; sous: React.ReactNode } {
  switch (etat.la) {
    case 'pret': return { titre: <>Voilà la clé<br />de ta maison</>, sous: 'Tu pourras rentrer chez toi depuis n’importe quel iPhone.' }
    case 'retrouve': {
      const { me, family } = etat.maisons[0]
      if (etat.but === 'rejoindre') return {
        titre: <>C’est déjà chez toi, <em>{me.display_name}</em>&nbsp;!</>,
        sous: me.role === 'responsable' ? `Tu es responsable de ${nom(family.name)}. C’est toi qui ouvres la porte aux autres.` : `Tu habites ${nom(family.name)}. Pas besoin d’invitation.`,
      }
      return {
        titre: <>Te revoilà, <em>{me.display_name}</em>&nbsp;!</>,
        sous: etat.maisons.length > 1 ? 'Où veux-tu rentrer ?'
          : etat.but === 'creer' ? `Tu as déjà ${nom(family.name)}.${etat.peutCreer ? '' : ' La version gratuite permet de créer une seule maison.'}`
          : `${nom(family.name)} t’attendait.`,
      }
    }
    case 'ailleurs': return { titre: <>Tu as déjà une maison</>, sous: `${nom(etat.maisons[0].family.name)}. Tu peux habiter les deux, et passer de l’une à l’autre.` }
    case 'demande': return {
      titre: 'Ta demande est déjà partie',
      sous: `${nom(etat.demande.family_name)} l’a reçue ${depuis(etat.demande.created_at)}. Un responsable doit encore t’ouvrir.`,
    }
    case 'sans':
      if (etat.autre) return { titre: 'Ta maison n’est pas ici', sous: `La dernière fois, c’était avec ${NOMS[etat.autre]}, pas avec ${NOMS[etat.chez]}.` }
      if (etat.perdue) return { titre: 'Tu n’es plus dans cette maison', sous: `Un responsable de ${nom(etat.perdue)} a pu te retirer, ou la maison a été supprimée.` }
      return { titre: 'Pas encore de maison', sous: `Ton compte ${NOMS[etat.chez]} est prêt. Crée ta maison, ou rejoins celle de ta famille.` }
    case 'pas-ici': return {
      titre: 'Ce compte n’habite pas ici',
      sous: etat.autre ? `La dernière fois, c’était avec ${NOMS[etat.autre]}.` : 'Essaie un autre compte, ou demande à entrer.',
    }
    default:
      if (but === 'creer' || but === 'rejoindre') return { titre: <>Garde la clé<br />de ta maison</>, sous: 'Avec elle, tu rentres chez toi même si tu changes d’iPhone.' }
      return { titre: 'Retrouve ta maison', sous: dernier ? <>La dernière fois, c’était avec <strong>{NOMS[dernier.chez]}</strong>.</> : 'Choisis le compte auquel tu l’as reliée.' }
  }
}

export function PageCompte({ etat, but, dernier, souci, rentrer, off }: {
  etat: EtatCompte; but: But; dernier: Dernier | null
  /** un message est affiché au-dessus des boutons : il prend la place de la note */ souci: boolean
  /** plusieurs maisons : on touche celle où l'on rentre */ rentrer: (id: string) => void; off: boolean
}) {
  const { titre, sous } = dire(etat, but, dernier)
  const liste = etat.la === 'retrouve' && etat.maisons.length > 1 ? etat.maisons : null
  return <>
    <Titre key={etat.la} sous={sous}>{titre}</Titre>
    <div className="pc-scene" data-vue="" />
    {liste && (
      <div className="pc-choix cx-maisons" role="group" aria-label="Tes maisons">
        {liste.slice(0, 4).map(({ family, me }) => (
          <button key={family.id} type="button" disabled={off} onClick={() => rentrer(family.id)}>
            <span className="flex min-w-0 items-center gap-3"><Avatar m={me} size={36} ring /><span className="min-w-0">{familyLabel(family.name)}<small>{me.role === 'responsable' ? 'Responsable' : 'Membre'}</small></span></span>
            <ChevronRight size={20} strokeWidth={2.5} className="shrink-0" aria-hidden="true" />
          </button>
        ))}
      </div>
    )}
    {!souci && !liste && <p className="pc-note" style={{ visibility: etat.la === 'choix' ? undefined : 'hidden' }}><LockKeyhole size={15} strokeWidth={2.2} aria-hidden="true" />Ta famille ne voit pas ton adresse e-mail.</p>}
  </>
}

/** À la place des boutons, une fois relié. */
export const Relie = ({ chez }: { chez: Fournisseur }) => (
  <p role="status" className="cx-pret anim-entre"><span><Check aria-hidden="true" /></span>Relié à {NOMS[chez]}</p>
)
