// La fiche telle que la lit la personne à qui on l'a confiée : la page web (partage.html) et l'aperçu dans l'appli montrent
// exactement la même chose. Lecture seule. Ce qui n'a pas été partagé n'est pas mentionné… sauf les allergies : leur absence
// se dit, pour que personne n'en conclue qu'il n'y en a pas.
import { Heart, NotebookPen, Phone } from 'lucide-react'
import type { ReactNode } from 'react'
import { GRAVITES, parGravite } from '../lib/allergies'
import { initiale } from '../lib/contactsUrgence'
import { nomAllergie } from '../lib/cuisine'
import { pronom } from '../lib/deuxMots'
import { elideDe } from '../lib/elision'
import { direHabitude } from '../lib/habitudes'
import { LIGNE } from '../lib/nouveautes'
import { direMaj, jusqua, type Lecture } from '../lib/partages'
import { lienAppel, numeroValable } from '../lib/telephone'
import { Tete } from './deuxBase'
import { ICONES_HABITUDES, Nounours } from './habitudesIcones'

const Bloc = ({ icone, titre, ton, children }: { icone: ReactNode; titre: string; ton?: 'rose'; children: ReactNode }) => (
  <section className={`rounded-[24px] px-4 pb-4 pt-3.5 ${ton ? 'bg-[#FFF5F4] shadow-[0_0_0_1px_rgba(214,73,60,0.16),0_8px_22px_-18px_rgba(150,50,40,0.5)]' : 'bg-white/90 shadow-[0_0_0_1px_rgba(150,122,235,0.17),0_12px_26px_-22px_rgba(96,66,180,0.6)]'}`}>
    <h2 className="mb-1.5 flex items-center gap-2 font-rond text-[18px] font-extrabold leading-tight"><span className={`${ton ? 'text-[#B03A2E]' : 'text-teinte-fonce'} [&>svg]:h-[19px] [&>svg]:w-[19px]`} aria-hidden="true">{icone}</span>{titre}</h2>
    {children}
  </section>
)
const Texte = ({ children }: { children: string }) => <p className="whitespace-pre-line text-[17px] leading-snug wrap-anywhere">{children}</p>

export function FicheLecture({ l, apercu = false, neuves, signaler }: { l: Lecture; apercu?: boolean; /** les lignes qui viennent de changer (lib/nouveautes.ts), un instant en lumière */ neuves?: string[]; /** « Signaler une information à corriger » */ signaler?: ReactNode }) {
  const severe = !!l.allergies?.liste.some((x) => x.gravite === 'severe')
  const p = pronom(l.enfant)
  // « Tout ce qu'il faut savoir » (Elisa, 26 déc.), sauf quand les allergies n'y sont pas : la phrase dirait qu'il n'y en a pas
  const complet = l.allergies?.statut === 'liste' || l.allergies?.statut === 'aucune'
  const ligne = (id: string) => ({ 'data-ligne': id }), lumiere = (id: string) => (neuves?.includes(id) ? ' ligne-neuve' : '')
  return (
    <div className="flex flex-col gap-3">
      {/* le personnage en petit, à côté : l'important remonte (Elisa, 25 déc.) */}
      <header className="flex items-center justify-center gap-3.5 px-1.5 pb-1.5">
        <Tete m={l.enfant} size={58} ring />
        <div className="min-w-0"><h1 className="font-rond text-[27px] font-extrabold leading-[1.1] tracking-[-0.01em] wrap-anywhere">{l.enfant.prenom}</h1><p className="mt-0.5 text-[15.5px] leading-snug text-brume" style={{ textWrap: 'balance' }}>{complet ? 'Tout ce qu’il faut savoir' : 'L’essentiel'} pour prendre soin {p === 'il' ? 'de lui' : p === 'elle' ? 'd’elle' : elideDe(l.enfant.prenom)}.</p></div>
      </header>

      {l.allergies ? (
        <Bloc icone={<Heart strokeWidth={2.4} />} titre="Ses allergies" ton={severe ? 'rose' : undefined}>
          {l.allergies.statut === 'liste' ? (
            <ul>
              {parGravite(l.allergies.liste).map((x, i) => (
                <li key={x.k} {...ligne(LIGNE.allergie(x.k))} className={`flex min-h-[46px] items-center justify-between gap-3 py-1.5 ${i ? 'border-t border-trait' : ''}${lumiere(LIGNE.allergie(x.k))}`}>
                  <span className="min-w-0 text-[18px] font-bold leading-snug wrap-anywhere">{nomAllergie(x.k)}</span>
                  {x.gravite
                    ? <span className={`flex shrink-0 items-center gap-1.5 text-[15px] font-bold ${x.gravite === 'severe' ? 'text-[#B03A2E]' : 'text-[#8A5A08]'}`}><i className={`h-2 w-2 rounded-full ${x.gravite === 'severe' ? 'bg-[#D6493C]' : 'bg-[#E79A3C]'}`} aria-hidden="true" />Allergie {GRAVITES[x.gravite].toLowerCase()}</span>
                    : <span className="shrink-0 text-[15px] font-medium text-brume">Gravité non précisée</span>}
                </li>
              ))}
            </ul>
          ) : <p {...ligne(LIGNE.statut)} className={`text-[17px]${lumiere(LIGNE.statut)}`}>{l.allergies.statut === 'aucune' ? 'Aucune allergie connue' : 'Pas encore renseignées'}</p>}
        </Bloc>
      ) : <p className="rounded-[18px] bg-white/70 px-4 py-3 text-[15px] leading-snug text-brume">Ses allergies ne sont pas sur cette fiche. Demande à {l.de || 'la personne qui te l’a confiée'}.</p>}

      {l.savoir && <Bloc icone={<NotebookPen strokeWidth={2.3} />} titre="Bon à savoir"><div {...ligne(LIGNE.savoir)} className={`py-0.5${lumiere(LIGNE.savoir)}`}><Texte>{l.savoir}</Texte></div></Bloc>}
      {l.habitudes.length > 0 && (
        <Bloc icone={<Nounours strokeWidth={2.1} />} titre="Ses petites habitudes">
          <ul className="flex flex-col gap-2 pt-1">
            {l.habitudes.map(({ k, t }) => {
              const I = ICONES_HABITUDES[k] ?? Nounours
              return <li key={k} {...ligne(LIGNE.habitude(k))} className={`flex items-start gap-3 py-0.5${lumiere(LIGNE.habitude(k))}`}><I size={19} strokeWidth={2.2} className="mt-1 shrink-0 text-teinte-fonce" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold text-brume">{direHabitude(k)}</span><Texte>{t}</Texte></span></li>
            })}
          </ul>
        </Bloc>
      )}
      {l.contacts.length > 0 && (
        <Bloc icone={<Phone strokeWidth={2.4} />} titre="Qui contacter en cas de besoin ?">
          <ul>
            {l.contacts.map((c, i) => (
              <li key={`${c.nom}${i}`} {...ligne(LIGNE.contact(c.nom))} className={`flex min-h-[58px] items-center gap-3 py-2 ${i ? 'border-t border-trait' : ''}${lumiere(LIGNE.contact(c.nom))}`}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#EDE6F7] font-rond text-[17px] font-extrabold text-teinte-fonce" aria-hidden="true">{initiale(c.nom)}</span>
                <span className="min-w-0 flex-1 text-[17px] font-bold leading-snug wrap-anywhere">{c.nom}</span>
                {numeroValable(c.numero)
                  ? <a href={apercu ? undefined : lienAppel(c.numero!)} aria-label={`Appeler ${c.nom}`} className="presse flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-vert-doux px-4 text-[16px] font-bold text-vert-fonce"><Phone size={16} strokeWidth={2.6} aria-hidden="true" />Appeler</a>
                  : <span className="shrink-0 text-[14px] text-brume">Pas de numéro</span>}
              </li>
            ))}
          </ul>
        </Bloc>
      )}
      <footer className="px-3 pt-2 text-center text-[14px] leading-relaxed text-brume" style={{ textWrap: 'balance' }}>
        {l.de && <p>Fiche partagée par <b className="font-semibold text-encre">{l.de}</b></p>}
        <p>Accessible {jusqua(l.fin)}.</p>
        <p>Mise à jour {direMaj(l.maj_le)}.</p>
        {signaler}
      </footer>
    </div>
  )
}
