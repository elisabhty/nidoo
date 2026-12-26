// Nidoo en haut des liens envoyés à quelqu'un qui n'a pas l'appli (Elisa, 26 déc. : « comme si le lien de l'appli était intégré,
// comme pour le site de Requête »). Sur Requête, c'est le bandeau d'Apple : il ne s'affiche que pour une appli déjà sur l'App
// Store. En attendant, le nôtre est au même endroit, avec la même forme ; il mène au site. Dès que src/lib/appStore.json a le
// numéro de l'appli, l'iPhone montre celui d'Apple (la balise est posée par vite.config.ts) et celui-ci s'efface.
import { X } from 'lucide-react'
import { useLayoutEffect, useState } from 'react'
import appStore from '../lib/appStore.json'

const CLE = 'nidoo.bandeau.ferme'
const ferme = () => { try { return localStorage.getItem(CLE) === '1' } catch { return false } }
/** Safari sur iPhone : c'est lui qui sait montrer le bandeau d'Apple. */
const appleLeMontre = () => !!appStore.id && /iPhone|iPad|iPod/.test(navigator.userAgent) && /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent)

export function BandeauAppli() {
  const [etat, setEtat] = useState<'la' | 'part' | 'non'>(() => (ferme() || appleLeMontre() ? 'non' : 'la'))
  // le logo de la page est déjà dans le bandeau : pas deux fois
  useLayoutEffect(() => { document.documentElement.toggleAttribute('data-bandeau', etat === 'la') }, [etat])
  if (etat === 'non') return null
  return (
    <aside className="pe-bandeau" data-part={etat === 'part' || undefined} aria-label="L’appli Nidoo" onTransitionEnd={(e) => { if (e.target === e.currentTarget && etat === 'part') setEtat('non') }}>
      <div>
        <button type="button" aria-label="Fermer" onClick={() => { try { localStorage.setItem(CLE, '1') } catch { /* il reviendra */ } setEtat(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'non' : 'part') }}><X size={17} strokeWidth={2.4} /></button>
        <img src="./apple-touch-icon.png" alt="" width={44} height={44} draggable={false} />
        <p><b>Nidoo</b>La maison de famille</p>
        <a href={appStore.id ? `https://apps.apple.com/app/id${appStore.id}` : './index.html'} target="_blank" rel="noopener noreferrer" className="presse">Voir</a>
      </div>
    </aside>
  )
}
