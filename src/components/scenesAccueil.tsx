import type { SceneAccueil } from '../lib/scenesAccueil'
import type { Member } from '../lib/types'
import { EcranPanda } from './victoire'

// Les grands moments de l'accueil (lib/scenesAccueil.ts) : l'anniversaire du jour, mon arrivée dans la maison, celle d'un
// proche. Panda en vidéo : il souffle les bougies, ou fait un gros câlin de bienvenue (Elisa, 6 déc.).

const premier = (nom: string) => nom.split(' ')[0]

export function SceneAccueilPanda({ s, prenom, onCarte, onBisou, onClose }: { s: SceneAccueil; prenom: string; onCarte: (to: string | null) => void; onBisou: (m: Member) => void; onClose: () => void }) {
  if (s.k === 'anniv-moi')
    return (
      <EcranPanda
        nom="anniv"
        tag="Joyeux anniversaire !"
        titre={
          <>
            Bon anniversaire <em>{prenom}</em> !
          </>
        }
        sous="Toute la maison fait la fête pour toi"
        ok="Merci Panda !"
        onOk={onClose}
        mots={['Fais un vœu !', 'Encore un gâteau ?', 'Hihi, joyeux anniversaire !', 'Tu as soufflé combien de bougies ?']}
      />
    )
  if (s.k === 'anniv')
    return (
      <EcranPanda
        nom="anniv"
        tag="Joyeux anniversaire !"
        titre={
          <>
            C’est l’anniversaire de <em>{premier(s.nom)}</em> !
          </>
        }
        sous="Envoie-lui une carte toute prête"
        ok="Envoyer une carte"
        onOk={() => onCarte(s.m?.id ?? null)}
        autre={{ label: 'Plus tard', onClick: onClose }}
        mots={['Une part de gâteau ?', 'Hihi, c’est la fête !', 'On lui chante une chanson ?']}
      />
    )
  if (s.k === 'bienvenue')
    return (
      <EcranPanda
        nom="bienvenue"
        tag={`Coucou ${prenom} !`}
        titre={
          <>
            Bienvenue dans <em>la maison</em> !
          </>
        }
        sous="Toute la famille est contente de t’accueillir"
        ok="Merci Panda !"
        onOk={onClose}
        mots={['Un gros câlin !', 'Fais comme chez toi !', 'Je suis Panda, enchanté !']}
      />
    )
  return (
    <EcranPanda
      nom="bienvenue"
      tag="Bienvenue !"
      titre={
        <>
          <em>{premier(s.m.display_name)}</em> a rejoint la maison !
        </>
      }
      sous="Fais-lui un petit coucou"
      ok="Lui faire un bisou"
      onOk={() => onBisou(s.m)}
      autre={{ label: 'Plus tard', onClick: onClose }}
      mots={['Un gros câlin !', 'Plus on est de fous…', 'La maison s’agrandit !']}
    />
  )
}
