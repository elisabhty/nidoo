import { useState } from 'react'
import type { AventAction } from '../lib/avent'
import type { Shop } from '../lib/data'
import { AventPage } from './avent'
import { CentrePage, type AchatCible } from './centre'
import { CompagnonPage } from './compagnon'
import { JeuxPage } from './jeux'
import { PotagerPage } from './potager'

// Les lieux de la maison qui s'ouvrent en pages : le compagnon, le potager, le centre commercial, les jeux,
// le calendrier de l'Avent. Une page peut en ouvrir une autre (le potager envoie à la supérette) : elles s'empilent.

export type Lieu = { k: 'compagnon'; choisir?: boolean } | { k: 'potager' } | { k: 'centre'; shop?: Shop; achat?: AchatCible } | { k: 'jeux'; game?: string } | { k: 'avent' }

/** onAvent : ce que fait le bouton d'une case du calendrier (envoyer une attention, partager une photo…).
 *  versCourses : aller à l'onglet Organiser (depuis la Maison) ; sans lui, le potager ne propose pas ses recettes. */
export function useLieux({ onAvent, versCourses }: { onAvent?: (a: AventAction) => void; versCourses?: () => void } = {}) {
  const [stack, setStack] = useState<Lieu[]>([])
  const open = (l: Lieu) => setStack((s) => [...s, l])
  const closeAll = () => setStack([])
  const node = stack.map((l, i) => {
    const close = () => setStack((s) => s.slice(0, i))
    const shop = (sh: Shop, achat?: AchatCible) => setStack((s) => [...s.slice(0, i + 1), { k: 'centre', shop: sh, achat }])
    const key = `${l.k}${i}`
    if (l.k === 'compagnon') return <CompagnonPage key={key} onClose={close} choisir={l.choisir} />
    if (l.k === 'potager') return <PotagerPage key={key} onClose={close} onShop={shop} versCourses={versCourses && (() => (closeAll(), versCourses()))} />
    if (l.k === 'jeux') return <JeuxPage key={key} onClose={close} start={l.game} />
    if (l.k === 'avent') return <AventPage key={key} onClose={close} onAction={onAvent} />
    return <CentrePage key={key} onClose={close} start={l.shop} achat={l.achat} />
  })
  return { open, closeAll, node, isOpen: stack.length > 0 }
}
