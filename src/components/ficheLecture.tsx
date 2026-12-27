// La fiche telle que la lit la personne à qui on l'a confiée : la page web (partage.html) et l'aperçu dans l'appli montrent
// exactement la même chose. Lecture seule. Ce qui n'a pas été partagé n'est pas mentionné… sauf les allergies : leur absence
// se dit, pour que personne n'en conclue qu'il n'y en a pas.
import { CalendarDays, Eye, Heart, NotebookPen, Phone, RefreshCw, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { GRAVITES, parGravite } from '../lib/allergies'
import { initiale } from '../lib/contactsUrgence'
import { nomAllergie } from '../lib/cuisine'
import { pronom } from '../lib/deuxMots'
import { elideDe } from '../lib/elision'
import { direHabitude } from '../lib/habitudes'
import { LIGNE } from '../lib/nouveautes'
import { direMaj, jusqua, type Lecture } from '../lib/partages'
import { afficherNational, lienAppel, numeroValable } from '../lib/telephone'
import { Tete } from './deuxBase'
import { ICONES_HABITUDES, Nounours } from './habitudesIcones'

/** Une rubrique : son titre dehors, discret ; dedans, ce qu'on est venu chercher, en grand (Elisa, 26 déc. : « avec un expert design »). */
const Rubrique = ({ titre, ton, children }: { titre: string; ton?: 'rose'; children: ReactNode }) => (
  <section>
    <h2 className="mb-1.5 px-2 text-[15.5px] font-bold leading-snug text-brume">{titre}</h2>
    <div className={`rounded-[24px] px-3.5 ${ton ? 'bg-[#FFF3F1] shadow-[0_0_0_1px_rgba(214,73,60,0.17),0_10px_24px_-20px_rgba(150,50,40,0.5)]' : 'bg-white/95 shadow-[0_0_0_1px_rgba(150,122,235,0.15),0_12px_26px_-22px_rgba(96,66,180,0.6)]'}`}>{children}</div>
  </section>
)
/** Une ligne : un repère à gauche, toujours au même endroit, et l'information. */
const RANG = 'flex items-center gap-3.5 py-3'
const Repere = ({ ton = 'bg-[#EFE9FB] text-teinte-fonce', children }: { ton?: string; children: ReactNode }) => <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[15px] ${ton}`} aria-hidden="true">{children}</span>
const TONS = { severe: 'bg-[#F9D3CD] text-[#B03A2E]', legere: 'bg-[#FFE9CC] text-[#8A5A08]' }
const Texte = ({ children }: { children: string }) => <p className="whitespace-pre-line text-[17px] leading-snug wrap-anywhere">{children}</p>
const Info = ({ icone: I, children }: { icone: LucideIcon; children: ReactNode }) => <li className="flex items-start gap-2.5"><I size={16} strokeWidth={2.2} className="mt-[3px] shrink-0 opacity-75" aria-hidden="true" /><span className="min-w-0">{children}</span></li>

export function FicheLecture({ l, apercu = false, neuves, invite, signaler }: { /** « Activer Face ID », une fois l'important lu */ invite?: ReactNode; l: Lecture; apercu?: boolean; /** les lignes qui viennent de changer (lib/nouveautes.ts), un instant en lumière */ neuves?: string[]; /** « Signaler une information à corriger » */ signaler?: ReactNode }) {
  const severe = !!l.allergies?.liste.some((x) => x.gravite === 'severe')
  const p = pronom(l.enfant)
  // « Tout ce qu'il faut savoir » (Elisa, 26 déc.), sauf quand les allergies n'y sont pas : la phrase dirait qu'il n'y en a pas
  const complet = l.allergies?.statut === 'liste' || l.allergies?.statut === 'aucune'
  const ligne = (id: string) => ({ 'data-ligne': id }), lumiere = (id: string) => (neuves?.includes(id) ? ' ligne-neuve' : '')
  return (
    <div data-boite="large" className="flex flex-col gap-[18px]" style={{ containerType: 'inline-size' }}>
      {/* le personnage en petit, à côté : l'important remonte (Elisa, 25 déc.) */}
      <header className="px-2 pt-1">
        <div className="flex items-center gap-3.5"><Tete m={l.enfant} size={56} ring /><h1 className="min-w-0 font-rond text-[32px] font-extrabold leading-[1.05] tracking-[-0.015em] wrap-anywhere">{l.enfant.prenom}</h1></div>
        {/* sur une ligne (Elisa, 26 déc.), sauf si le prénom ne tient pas */}
        <p className="mt-3 text-[clamp(13.5px,calc((100cqw-16px)/22.3),16.5px)] leading-snug text-brume">{complet ? 'Tout ce qu’il faut savoir' : 'L’essentiel'} pour prendre soin {p === 'il' ? 'de lui' : p === 'elle' ? 'd’elle' : elideDe(l.enfant.prenom)}.</p>
      </header>

      {l.allergies ? (
        <Rubrique titre="Ses allergies" ton={severe ? 'rose' : undefined}>
          {l.allergies.statut === 'liste' ? (
            <ul>
              {parGravite(l.allergies.liste).map((x, i) => (
                <li key={x.k} {...ligne(LIGNE.allergie(x.k))} className={`${RANG} ${i ? 'border-t border-trait' : ''}${lumiere(LIGNE.allergie(x.k))}`}>
                  <Repere ton={x.gravite ? TONS[x.gravite] : undefined}><Heart size={21} strokeWidth={2.4} fill={x.gravite === 'severe' ? 'currentColor' : 'none'} /></Repere>
                  <span className="min-w-0 flex-1"><b className="block font-rond [font-variant-ligatures:no-common-ligatures] text-[21px] font-extrabold leading-tight wrap-anywhere">{nomAllergie(x.k)}</b>
                    <span className={`mt-0.5 block text-[15.5px] leading-snug ${x.gravite === 'severe' ? 'font-bold text-[#B03A2E]' : x.gravite ? 'font-bold text-[#8A5A08]' : 'font-medium text-brume'}`}>{x.gravite ? `Allergie ${GRAVITES[x.gravite].toLowerCase()}` : 'Gravité non précisée'}</span></span>
                </li>
              ))}
            </ul>
          ) : <p {...ligne(LIGNE.statut)} className={`${RANG} text-[18px] font-semibold${lumiere(LIGNE.statut)}`}><Repere><Heart size={21} strokeWidth={2.4} /></Repere>{l.allergies.statut === 'aucune' ? 'Aucune allergie connue' : 'Pas encore renseignées'}</p>}
        </Rubrique>
      ) : <p className="rounded-[20px] bg-white/70 px-4 py-3 text-[15.5px] leading-snug text-brume">Ses allergies ne sont pas sur cette fiche. Demande à {l.de || 'la personne qui te l’a confiée'}.</p>}

      {l.savoir && <Rubrique titre="Bon à savoir"><div {...ligne(LIGNE.savoir)} className={`${RANG}${lumiere(LIGNE.savoir)}`}><Repere><NotebookPen size={20} strokeWidth={2.2} /></Repere><div className="min-w-0 flex-1"><Texte>{l.savoir}</Texte></div></div></Rubrique>}
      {l.habitudes.length > 0 && (
        <Rubrique titre="Ses petites habitudes">
          <ul>
            {l.habitudes.map(({ k, t }, i) => {
              const I = ICONES_HABITUDES[k] ?? Nounours
              return <li key={k} {...ligne(LIGNE.habitude(k))} className={`${RANG} ${i ? 'border-t border-trait' : ''}${lumiere(LIGNE.habitude(k))}`}><Repere><I size={21} strokeWidth={2.2} /></Repere><span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold leading-snug text-brume">{direHabitude(k)}</span><Texte>{t}</Texte></span></li>
            })}
          </ul>
        </Rubrique>
      )}
      {l.contacts.length > 0 && (
        <Rubrique titre="Qui contacter en cas de besoin ?">
          <ul>
            {l.contacts.map((c, i) => (
              <li key={`${c.nom}${i}`} {...ligne(LIGNE.contact(c.nom))} className={`${RANG} ${i ? 'border-t border-trait' : ''}${lumiere(LIGNE.contact(c.nom))}`}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#EFE9FB] font-rond text-[18px] font-extrabold text-teinte-fonce" aria-hidden="true">{initiale(c.nom)}</span>
                <span className="min-w-0 flex-1"><b className="block text-[18px] font-bold leading-tight wrap-anywhere">{c.nom}</b>{numeroValable(c.numero) && <span className="mt-0.5 block text-[14.5px] tabular-nums leading-snug text-brume">{afficherNational(c.numero)}</span>}</span>
                {numeroValable(c.numero)
                  ? <a href={apercu ? undefined : lienAppel(c.numero!)} aria-label={`Appeler ${c.nom}`} className="presse flex min-h-[46px] shrink-0 items-center gap-2 rounded-full bg-vert-doux px-[18px] text-[16.5px] font-bold text-vert-fonce"><Phone size={17} strokeWidth={2.6} aria-hidden="true" />Appeler</a>
                  : <span className="shrink-0 text-[14.5px] text-brume">Pas de numéro</span>}
              </li>
            ))}
          </ul>
        </Rubrique>
      )}
      {invite}
      <footer className="mt-1 px-2 text-brume">
        <p className="mb-2 text-[15.5px] font-bold leading-snug">{l.de ? `Fiche partagée par ${l.de}` : 'À propos de cette fiche'}</p>
        <ul className="flex flex-col gap-1.5 text-[clamp(14px,calc((100cqw-42px)/22.6),15px)] leading-snug">
          <Info icone={CalendarDays}>Accessible {jusqua(l.fin)}.</Info>
          <Info icone={RefreshCw}>Mise à jour {direMaj(l.maj_le)}.</Info>
          <Info icone={Eye}>{l.de || 'La personne qui te l’a confiée'} peut voir quand tu consultes cette fiche.</Info>
        </ul>
        {signaler}
      </footer>
    </div>
  )
}
