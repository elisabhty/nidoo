// Les notes d'un événement, où tout ce qui mène quelque part se touche (Elisa, 17 déc.) : le site d'un billet, une carte,
// un numéro, un e-mail. La même chose dans la liste de l'agenda et dans la fiche.
import { Clapperboard, Globe, Link2, Mail, Map as Carte, Phone, type LucideIcon } from 'lucide-react'
import { tap } from '../lib/haptic'
import type { LienNote, Morceau } from '../lib/liensNotes'

export const ICONES_LIEN: Record<LienNote['genre'], LucideIcon> = { carte: Carte, site: Globe, tel: Phone, mail: Mail }
export const libelleLien = (l: LienNote) => (l.genre === 'tel' ? `Appeler le ${l.nom}` : l.genre === 'mail' ? `Écrire à ${l.nom}` : l.video ? `Voir la vidéo sur ${l.nom}` : `Ouvrir ${l.nom}`)
/** L'icône d'un lien : une vidéo a son clap */
export const iconeLien = (l: LienNote): LucideIcon => (l.video ? Clapperboard : ICONES_LIEN[l.genre])
/** Un numéro ou un e-mail passe la main à Téléphone ou à Mail ; le reste s'ouvre à côté de Nidoo. */
export const versLien = (l: LienNote) => (l.genre === 'tel' || l.genre === 'mail' ? { href: l.url } : { href: l.url, target: '_blank', rel: 'noopener noreferrer' })

/** Le texte, ses liens en violet à leur place dans la phrase. */
export function TexteNotes({ morceaux }: { morceaux: Morceau[] }) {
  return (
    <>
      {morceaux.map((m, k) =>
        typeof m === 'string' ? m : (
          <a key={k} {...versLien(m)} onClick={(e) => (e.stopPropagation(), tap())} aria-label={libelleLien(m)} className={`doigt font-semibold text-teinte-fonce ${m.genre === 'tel' ? 'whitespace-nowrap' : 'wrap-anywhere'}`}>{m.nom}</a>
        ),
      )}
    </>
  )
}

/** Un lien seul, en pastille, à côté de « Billet » et « Album ». `sobre` (le calendrier) : l'icône en violet, le mot en gris, sans fond. */
export function PuceLien({ lien, sobre = false }: { lien: LienNote; sobre?: boolean }) {
  const Icone = lien.video ? Clapperboard : lien.genre === 'site' ? Link2 : ICONES_LIEN[lien.genre]
  if (sobre) return <a {...versLien(lien)} onClick={() => tap()} aria-label={libelleLien(lien)} className="presse doigt agir-sobre"><Icone size={17} strokeWidth={2.2} aria-hidden="true" /><span>{lien.genre === 'tel' ? 'Appeler' : lien.nom}</span></a>
  return (
    <a {...versLien(lien)} onClick={() => tap()} aria-label={libelleLien(lien)} className="presse cible flex min-h-8 min-w-0 max-w-full items-center gap-1.5 rounded-full bg-teinte-doux px-2.5 text-note font-semibold text-teinte-fonce">
      <Icone size={14} strokeWidth={2.4} className="shrink-0" aria-hidden="true" /> <span className="truncate">{lien.genre === 'tel' ? 'Appeler' : lien.nom}</span>
    </a>
  )
}
