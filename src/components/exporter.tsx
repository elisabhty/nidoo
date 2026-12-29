// « Exporter » (Elisa, 26 déc. : « on peut pas exporter les agendas… export ICS, liste recette, impression de l'agenda ») : l'agenda
// d'un coup dans le calendrier de l'iPhone, dans un fichier pour Google ou Outlook, ou un mois à imprimer ; et, dans les réglages, les
// courses, les choses à faire, le menu de la semaine et le budget. (Pas de livre des recettes : « ça sert à rien », Elisa, 26 déc.) Tout se prépare sur le téléphone.
//
// Une feuille imprimée, toute la maison la voit : ce qui est privé n'y est pas (et on le dit).
import { CalendarPlus, CookingPot, FileDown, ListChecks, Printer, ReceiptText, ShoppingCart } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Capacitor } from '@capacitor/core'
import { familial } from '../lib/accesAgenda'
import { lireSync } from '../lib/agendaTelephone'
import { tr, useLangue } from '../langues'
import { baseDuSite, surIos } from '../lib/calendrier'
import { aExporter, fichierAgenda, pageAgenda } from '../lib/exportAgenda'
import { tap } from '../lib/haptic'
import { prechargerPdf } from '../lib/pdfBase'
import { useCuisine } from '../lib/cuisine'
import { lundiDe, useMenus } from '../lib/menus'
import { partagerFichier } from '../lib/pdfPartage'
import { useHome } from '../lib/store'
import { dort } from '../lib/tachesRepetees'
import { useBudget } from '../lib/useBudget'
import { ExporterBudget } from './exporterBudget'
import { choisir, nuance, Sheet } from './ui'

const s = (n: number) => (n > 1 ? 's' : '')
const moisDit = (d: Date) => { const t = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1) }

export function Choix({ icone, teinte, nom, dit, occupe, onClick, dernier }: { icone: ReactNode; teinte: string; nom: string; dit: string; occupe?: string | false; onClick: () => void; dernier?: boolean }) {
  return (
    <button type="button" disabled={!!occupe} aria-busy={!!occupe} onClick={onClick} className="presse-ligne flex w-full items-center gap-3.5 pl-4 text-left">
      <span className="vignette flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]" style={{ background: nuance(teinte, 0.84), color: nuance(teinte, -0.24) }}>{icone}</span>
      <span className={`min-w-0 flex-1 py-3.5 pr-4 ${dernier ? '' : 'border-b border-trait'}`}>
        <span className="block text-corps font-bold leading-snug">{nom}</span>
        <span className="mt-0.5 block text-note text-brume" role={occupe ? 'status' : undefined}>{occupe || dit}</span>
      </span>
    </button>
  )
}

/** « agenda » : ouverte depuis l'agenda, seulement lui. Sinon tout ce qu'on peut emporter. */
export function ExporterSheet({ agenda, onClose }: { agenda?: boolean; onClose: () => void }) {
  const { state, api, toast } = useHome()
  const { family, me, members, events } = state
  const [debut] = useState(() => lundiDe()), semaine = useMenus(api, family.id, debut), cuisine = useCuisine(api, family.id)
  const budget = useBudget(api, family.id, me.id), [budgetOuvert, setBudgetOuvert] = useState(false)
  const [occupe, setOccupe] = useState<{ quoi: string; dit: string } | null>(null)
  // ce qui vient déjà du calendrier de cet iPhone n'y repart pas
  const sauf = useMemo(() => new Set(Object.values(lireSync(family.id, me.id)?.suivis ?? {}).flatMap((x) => x.id ?? [])), [family.id, me.id])
  const aVenir = useMemo(() => aExporter(events, { aVenir: true, sauf }), [events, sauf])
  const prives = events.filter((e) => !familial(e)).length
  const courses = state.items.filter((i) => i.kind === 'course' && !i.done)
  const taches = state.items.filter((i) => i.kind === 'tache' && !i.done && !dort(i))
  const affichables = taches.filter(familial)
  const iphone = Capacitor.isNativePlatform() || surIos(), parlee = useLangue()

  // l'adresse se prépare d'avance : au toucher, Safari s'ouvre tout de suite
  const [page, setPage] = useState<Awaited<ReturnType<typeof pageAgenda>> | null>(null)
  useEffect(() => {
    void prechargerPdf().catch(() => {})
    if (!iphone || !aVenir.length) return
    let la = true
    void pageAgenda(baseDuSite(), aVenir, { membres: members, nom: family.name, dire: tr, langue: parlee }).then((p) => la && setPage(p), () => {})
    return () => void (la = false)
  }, [aVenir, members, family.name, iphone, parlee])

  const faire = async (quoi: string, dit: string, f: () => Promise<File>) => {
    if (occupe) return
    tap()
    setOccupe({ quoi, dit })
    try {
      await partagerFichier(await f())
    } catch {
      toast('Le fichier n’a pas pu être préparé. Vérifie ta connexion et réessaie.', 'err')
    } finally {
      setOccupe(null)
    }
  }
  const dit = (quoi: string) => occupe?.quoi === quoi && occupe.dit
  const versCalendrier = () => {
    if (!page) return
    tap()
    const w = window.open(page.url, '_blank')
    if (!w && !Capacitor.isNativePlatform()) location.href = page.url
  }
  const imprimer = async () => {
    if (occupe) return
    tap()
    const auj = new Date(), mois = [0, 1, 2].map((n) => new Date(auj.getFullYear(), auj.getMonth() + n, 1))
    const i = await choisir({ title: 'Quel mois ?', actions: mois.map((m) => ({ label: moisDit(m) })) })
    if (i < 0) return
    await faire('mois', 'Je dessine la page…', async () => {
      const { pdfAgenda } = await import('../lib/agendaPdf')
      return pdfAgenda(events.filter(familial), { annee: mois[i].getFullYear(), mois: mois[i].getMonth(), famille: family.name, membres: members })
    })
  }
  const titre = (t: string) => <h3 className="mb-2 mt-5 font-rond text-titre3 first:mt-0">{t}</h3>
  const autres = [
    semaine.menus.length > 0 && cuisine.connue && { cle: 'menu', nom: 'Le menu de la semaine', dit: 'Les repas de cette semaine, en PDF', icone: <CookingPot size={21} strokeWidth={2.2} aria-hidden="true" />, teinte: '#E9A21B', f: () => faire('menu', 'Un instant…', async () => (await import('../lib/menuPdf')).pdfMenu({ debut, jours: semaine.jours, menus: semaine.menus, allergies: cuisine.prefs.allergies, famille: family.name })) },
    courses.length > 0 && { cle: 'courses', nom: 'Les courses', dit: `${courses.length} article${s(courses.length)}, en PDF`, icone: <ShoppingCart size={21} strokeWidth={2.2} aria-hidden="true" />, teinte: '#4F9A73', f: () => faire('courses', 'Un instant…', async () => (await import('../lib/coursesPdf')).pdfCourses(courses.map((i) => i.title), { famille: family.name })) },
    affichables.length > 0 && { cle: 'taches', nom: 'Les choses à faire', dit: `${affichables.length} tâche${s(affichables.length)} à cocher, en PDF`, icone: <ListChecks size={21} strokeWidth={2.2} aria-hidden="true" />, teinte: '#7A5AE0', f: () => faire('taches', 'Un instant…', async () => (await import('../lib/tachesPdf')).pdfTaches(affichables, { membres: members, famille: family.name })) },
    !!budget.etat?.depenses.length && { cle: 'budget', nom: 'Le budget', dit: 'Les dates que tu veux, en PDF ou pour Excel', icone: <ReceiptText size={21} strokeWidth={2.2} aria-hidden="true" />, teinte: '#F0764A', f: () => (tap(), setBudgetOuvert(true)) },
  ].filter((x): x is Exclude<typeof x, false> => !!x)

  return (
    <Sheet title={agenda ? 'Exporter l’agenda' : 'Exporter mes données'} onClose={onClose}>
      {!agenda && titre('L’agenda')}
      <div className="groupe shadow-carte">
        {iphone && aVenir.length > 0 && (
          <Choix icone={<CalendarPlus size={21} strokeWidth={2.2} aria-hidden="true" />} teinte="#7A5AE0" nom="Dans le calendrier de l’iPhone" onClick={versCalendrier}
            dit={`${page?.nombre ?? aVenir.length} événement${s(page?.nombre ?? aVenir.length)} à venir, d’un seul coup`} />
        )}
        <Choix icone={<Printer size={21} strokeWidth={2.2} aria-hidden="true" />} teinte="#F0764A" nom="À imprimer pour le frigo" dit="Un mois sur une page, en PDF" occupe={dit('mois')} onClick={() => void imprimer()} />
        <Choix icone={<FileDown size={21} strokeWidth={2.2} aria-hidden="true" />} teinte="#4F9A73" nom="Pour Google Agenda ou Outlook" dit="Tout l’agenda dans un fichier, à ouvrir sur un ordinateur" occupe={dit('ics')} dernier
          onClick={() => void faire('ics', 'Un instant…', async () => fichierAgenda(events, { membres: members, nom: family.name, dire: tr }))} />
      </div>
      <p className="mx-1 mt-3 text-note text-brume">
        C’est une copie d’aujourd’hui : ce que tu changes ensuite dans Nidoo ne change pas dans l’autre agenda.
        {prives > 0 && ' La page à imprimer ne montre pas tes événements privés.'}
      </p>
      {!agenda && autres.length > 0 && (
        <>
          {titre('La maison')}
          <div className="groupe shadow-carte">
            {autres.map((x, n) => <Choix key={x.cle} icone={x.icone} teinte={x.teinte} nom={x.nom} dit={x.dit} occupe={dit(x.cle)} dernier={n === autres.length - 1} onClick={() => void x.f()} />)}
          </div>
        </>
      )}
      {budgetOuvert && <ExporterBudget b={budget} dans={null} choisir onClose={() => setBudgetOuvert(false)} />}
    </Sheet>
  )
}
