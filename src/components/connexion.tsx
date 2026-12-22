// Les deux boutons « Continuer avec Apple » et « Continuer avec Google » (Elisa, 22 déc.) : la même taille, Apple en premier,
// comme Apple le demande. Dans le ciel de l'arrivée comme dans les Réglages.
import { LoaderCircle } from 'lucide-react'
import { NOMS, type Fournisseur } from '../lib/connexionRegles'
import './connexion.css'

const LOGOS: Record<Fournisseur, JSX.Element> = {
  apple: <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.37 12.62c-.03-2.6 2.13-3.86 2.22-3.92-1.21-1.77-3.1-2.01-3.77-2.04-1.6-.16-3.13.95-3.95.95-.82 0-2.07-.93-3.41-.9-1.75.03-3.37 1.02-4.27 2.59-1.82 3.16-.47 7.83 1.31 10.39.87 1.25 1.9 2.66 3.26 2.61 1.31-.05 1.8-.85 3.38-.85 1.58 0 2.02.85 3.4.82 1.41-.02 2.3-1.27 3.16-2.53 1-1.45 1.41-2.86 1.43-2.93-.03-.01-2.74-1.05-2.76-4.19ZM13.78 4.98c.72-.88 1.21-2.09 1.08-3.31-1.04.04-2.3.69-3.05 1.57-.67.77-1.26 2.01-1.1 3.2 1.16.09 2.35-.59 3.07-1.46Z"/></svg>,
  google: <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.23c0-.72-.06-1.41-.19-2.07H12v3.91h5.38a4.6 4.6 0 0 1-2 3.02v2.54h3.24c1.9-1.75 2.98-4.33 2.98-7.4Z"/><path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.62-2.37l-3.24-2.54c-.9.6-2.05.96-3.38.96-2.61 0-4.82-1.76-5.61-4.13H3.04v2.62A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.39 13.92A6.02 6.02 0 0 1 6.08 12c0-.67.11-1.31.31-1.92V7.46H3.04A10 10 0 0 0 2 12c0 1.61.38 3.14 1.04 4.54l3.35-2.62Z"/><path fill="#EA4335" d="M12 5.95c1.47 0 2.79.5 3.83 1.5l2.87-2.87A9.64 9.64 0 0 0 12 2a10 10 0 0 0-8.96 5.46l3.35 2.62C7.18 7.71 9.39 5.95 12 5.95Z"/></svg>,
}

export function BoutonsConnexion({ attente, off, dernier, choisir }: {
  /** celui qu'on vient de toucher : sa feuille s'ouvre */ attente: Fournisseur | null
  off?: boolean
  /** par où il est entré la dernière fois, sur cet iPhone */ dernier?: Fournisseur
  choisir: (f: Fournisseur) => void
}) {
  return (
    <div className="cx">
      {(['apple', 'google'] as const).map((f) => (
        <button key={f} type="button" className="cx-bouton" data-chez={f} disabled={off || !!attente} data-attente={attente === f || undefined} aria-busy={attente === f || undefined} onClick={() => choisir(f)}>
          {attente === f ? <LoaderCircle className="cx-tourne" aria-hidden="true" /> : LOGOS[f]}Continuer avec {NOMS[f]}
          {dernier === f && <span className="cx-dernier">La dernière fois</span>}
        </button>
      ))}
    </div>
  )
}

export const LogoCompte = ({ de }: { de: Fournisseur }) => LOGOS[de]
