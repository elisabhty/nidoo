// Le guide du Fil et des Courses, derrière leur « ? » (Elisa, 27 déc.) : les mêmes petites vidéos que « Comment ça marche »
// dans Compte. Celle de la page d'où l'on vient est la première, déjà ouverte ; les autres suivent.
import { MessageCircleHeart, ShoppingBasket, HeartHandshake } from 'lucide-react'
import { BoutonGuide } from './boutonGuide'
import { ListeGuides, type Guide } from './listeGuides'
import { surEcran } from './surEcran'
import { Page } from './ui'
import { useState } from 'react'

const I = { size: 19, strokeWidth: 2.3 }
const GUIDES: Guide[] = [
  { k: 'fil', titre: 'Partager avec toute la maison', icone: <MessageCircleHeart {...I} />, demo: 'guide-fil' },
  { k: 'courses', titre: 'Une seule liste de courses', icone: <ShoppingBasket {...I} />, demo: 'guide-courses' },
  { k: 'geste', titre: 'Un petit geste pour un proche', icone: <HeartHandshake {...I} />, demo: 'guide-geste' },
]
export function GuideMaison({ sujet }: { sujet: 'fil' | 'courses' }) {
  const [ouvert, setOuvert] = useState(false)
  // (depuis les Courses, on y est déjà : sa première étape, « ouvre les Courses », est passée)
  const guides = [...GUIDES].sort((a, b) => Number(b.k === sujet) - Number(a.k === sujet)).map((g) => (sujet === 'courses' && g.k === sujet ? { ...g, des: 1 } : g))
  return (
    <>
      <BoutonGuide onClick={() => setOuvert(true)} />
      {/* sur tout l’écran : dans la barre du haut, la page y resterait enfermée ; de l’air en bas, pour que le dernier guide monte lui aussi
          jusqu’en haut */}
      {ouvert && surEcran(
        <Page title="Comment ça fonctionne" onClose={() => setOuvert(false)}>
          <div className="pb-[60px] pt-1"><ListeGuides guides={guides} sujet={sujet} /></div>
        </Page>,
      )}
    </>
  )
}
