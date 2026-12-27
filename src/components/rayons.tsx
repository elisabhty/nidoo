import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Plus } from 'lucide-react'
import { nombreArticles, chercherArticles, coinsDuRayon, comprendre, iconeDuRayon, RAYONS, type Rayon } from '../lib/courses'
import { COULEUR_RAYON } from '../lib/coursesCouleurs'
import { tr } from '../langues/parole'
import { select, tap } from '../lib/haptic'
import { IconeArticle } from './iconeArticle'
import { SearchField, Sheet } from './ui'


/** L'image d'une icône de courses, par le nom de son fichier. */
const Image = ({ icone, taille, tout = false }: { icone: string; taille: number; tout?: boolean }) => (
  <img src={`./art/courses/${icone}.webp`} alt="" width={taille} height={taille} loading={tout ? 'eager' : 'lazy'} decoding={tout ? 'sync' : 'async'} draggable={false} className="pointer-events-none shrink-0 select-none object-contain" style={{ width: taille, height: taille }} />
)

/** L'icône d'un rayon (en feutrine, comme ses articles), dans sa pastille de couleur. */
export function PastilleRayon({ rayon, taille = 30 }: { rayon: string; taille?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center" style={{ width: taille, height: taille, borderRadius: Math.round(taille * 0.32), background: COULEUR_RAYON[rayon] ?? '#EFEDF5' }} aria-hidden="true">
      <Image tout icone={iconeDuRayon(rayon)} taille={Math.round(taille * 0.8)} />
    </span>
  )
}

/** Un mot ne se coupe pas en deux sur une tuile (« champignon-s », « hot- dog ») : les longs s'écrivent un peu plus serré, et
 *  seuls les très longs (« hydroalcoolique ») prennent un vrai trait d'union, s'il le faut. */
const ecriture = (t: string) => { const n = Math.max(...t.split(/[ -]/).map((m) => m.length)); return n > 11 ? 'hyphens-auto text-[11px] tracking-[-0.045em]' : n > 10 ? 'text-[11px] tracking-[-0.035em]' : 'text-[11.5px] tracking-[-0.01em]' }
const entier = (t: string) => t.replace(/\S*-\S+/g, (m) => (m.length < 12 ? m.replace(/-/g, '-\u2060') : m))
const Tuile = memo(function Tuile({ nom, icone, pris, onToucher }: { nom: string; icone: string; pris: boolean; onToucher: (nom: string, pris: boolean) => void }) {
  const dit = nom.includes('-') ? entier(tr(nom)) : nom
  return (
    <button type="button" aria-pressed={pris} aria-label={pris ? `${nom}, dans la liste. Retirer` : `Ajouter ${nom}`} onClick={() => onToucher(nom, pris)}
      className={`presse relative flex min-h-[92px] min-w-0 flex-col items-center justify-start rounded-[16px] px-1 pb-2 pt-2 text-center transition-[background-color,box-shadow] duration-200 ${pris ? 'bg-teinte-doux shadow-[inset_0_0_0_1.5px_#6840cc]' : 'bg-carte shadow-carte'}`}>
      <Image icone={icone} taille={46} />
      <span className={`-mx-0.5 mt-1 line-clamp-3 w-[calc(100%+4px)] pb-0.5 text-pretty wrap-break-word font-semibold leading-[1.18] text-encre ${ecriture(tr(nom))}`}>{dit}</span>
      <span className={`absolute right-1 top-1 flex h-[19px] w-[19px] items-center justify-center rounded-full ${pris ? 'bg-teinte text-white' : 'bg-doux text-teinte'}`} aria-hidden="true">
        {pris ? <Check key="oui" size={11} strokeWidth={3.6} className="anim-pop" /> : <Plus size={11} strokeWidth={3.2} />}
      </span>
    </button>
  )
})

/** Tous les rayons (Elisa, 23 décembre : « une page sur les courses ») : on choisit un rayon, on touche ce qu'il faut. Un
 *  deuxième toucher l'enlève. La recherche parcourt tout le référentiel, et ajoute même ce qu'on ne connaît pas. */
export function RayonsSheet({ onClose, dansLaListe, onPrendre, onRetirer }: {
  onClose: () => void
  dansLaListe: (nom: string) => boolean
  onPrendre: (nom: string) => void
  onRetirer: (nom: string) => void
}) {
  const [rayon, setRayon] = useState<Rayon | null>(null)
  const [tout, setTout] = useState(false)
  const [texte, setTexte] = useState('')
  const cherche = useDeferredValue(texte)
  // touché : la tuile répond tout de suite, la liste suit
  const [touches, setTouches] = useState<Record<string, boolean>>({})
  const haut = useRef<HTMLDivElement>(null)
  const parcours = rayon?.key ?? ''
  useEffect(() => { haut.current?.closest('.overflow-y-auto')?.scrollTo({ top: 0 }) }, [parcours])
  const pris = (nom: string) => touches[nom] ?? dansLaListe(nom)
  const toucher = (nom: string, deja: boolean) => {
    if (deja) (tap(), onRetirer(nom))
    else (select(), onPrendre(nom))
    setTouches((t) => ({ ...t, [nom]: !deja }))
  }
  const suivre = useRef(toucher)
  suivre.current = toucher
  const [fixe] = useState(() => (nom: string, deja: boolean) => suivre.current(nom, deja))

  const resultats = useMemo(() => chercherArticles(cherche), [cherche])
  const enRecherche = texte.trim().length >= 2
  const inconnu = enRecherche && cherche === texte && !resultats.length ? comprendre(texte).nom : null
  const coins = useMemo(() => (rayon ? coinsDuRayon(rayon.key) : []), [rayon])
  const total = coins.reduce((n, c) => n + c.articles.length, 0)
  const courants = coins.reduce((n, c) => n + c.articles.filter((a) => a.courant).length, 0)
  const nbDans = rayon ? 0 : Object.values(touches).filter(Boolean).length

  return (
    <Sheet title={rayon ? rayon.label : 'Tous les rayons'} tall onClose={onClose} retour={rayon ? () => (setRayon(null), setTout(false)) : undefined}>
      <div ref={haut} />
      {!rayon && (
        <>
          <div className="-mx-4 -mb-1"><SearchField value={texte} onChange={setTexte} placeholder="Paprika, mangue, piles…" label="Chercher un article" /></div>
          {enRecherche ? (
            resultats.length ? (
              <div className="groupe overflow-hidden shadow-carte">
                {resultats.map((x, n) => {
                  const la = pris(x.nom)
                  return (
                    <button key={x.nom} type="button" aria-pressed={la} aria-label={la ? `${x.nom}, dans la liste. Retirer` : `Ajouter ${x.nom}, ${x.rayon.label}`} onClick={() => toucher(x.nom, la)}
                      className={`presse-ligne flex min-h-[58px] w-full items-center gap-3 py-1.5 pl-3 pr-3 text-left ${n < resultats.length - 1 ? 'border-b border-trait' : ''}`}>
                      <IconeArticle nom={x.nom} taille={38} />
                      <span className="min-w-0 flex-1">
                        <span className="block wrap-break-word text-corps font-semibold leading-snug">{x.nom}</span>
                        <span className="block text-note text-brume">{x.rayon.label}</span>
                      </span>
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${la ? 'bg-teinte text-white' : 'bg-doux text-teinte'}`} aria-hidden="true">
                        {la ? <Check key="oui" size={16} strokeWidth={3.2} className="anim-pop" /> : <Plus size={17} strokeWidth={2.8} />}
                      </span>
                    </button>
                  )
                })}
              </div>
            ) : inconnu ? (
              <div className="flex flex-col items-center px-4 pt-6 text-center" role="status">
                <Image icone={iconeDuRayon('autres')} taille={84} />
                <p className="mt-3 text-corps font-bold">«{'\u00a0'}{inconnu}{'\u00a0'}» n’est dans aucun rayon</p>
                <p className="mt-1 text-note text-brume">Tu peux l’ajouter quand même : il ira dans «{'\u00a0'}Autres{'\u00a0'}».</p>
                <button type="button" disabled={pris(inconnu)} onClick={() => toucher(inconnu, false)} className="presse mt-4 flex min-h-11 items-center gap-1.5 rounded-full bg-teinte px-5 text-sous font-bold text-white disabled:opacity-60">
                  {pris(inconnu) ? <><Check size={16} strokeWidth={3} /> Dans la liste</> : <><Plus size={16} strokeWidth={3} /> Ajouter à la liste</>}
                </button>
              </div>
            ) : null
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                {RAYONS.map((r) => (
                  <button key={r.key} type="button" onClick={() => (tap(), setRayon(r))} className="presse relative flex min-h-[108px] flex-col justify-end overflow-hidden rounded-[20px] p-3 text-left" style={{ background: COULEUR_RAYON[r.key] }}>
                    <span className="absolute right-2 top-2"><Image icone={iconeDuRayon(r.key)} taille={56} /></span>
                    <span className="relative wrap-break-word text-sous font-bold leading-tight text-encre">{r.label}</span>
                  </button>
                ))}
              </div>
              <p className="px-1 pb-2 pt-4 text-center text-note text-brume" role="status">
                {nbDans ? `${nbDans} article${nbDans > 1 ? 's' : ''} ajouté${nbDans > 1 ? 's' : ''} à la liste` : `${nombreArticles().toLocaleString('fr-FR')} articles, chacun dans son rayon`}
              </p>
            </>
          )}
        </>
      )}
      {rayon && (
        <div key={rayon.key} className="anim-entre pb-2">
          {coins.map((c) => {
            const l = tout ? c.articles : c.articles.filter((a) => a.courant)
            return !!l.length && (
              <section key={c.titre} aria-label={c.titre || rayon.label} className="mb-5">
                {c.titre && <h3 className="mb-2 px-1 text-sous font-bold">{c.titre}</h3>}
                <div className="grid grid-cols-4 gap-1.5 max-[350px]:grid-cols-3">
                  {l.map((a) => <Tuile key={a.nom} nom={a.nom} icone={a.icone} pris={pris(a.nom)} onToucher={fixe} />)}
                </div>
              </section>
            )
          })}
          {total > courants && (
            <button type="button" onClick={() => (tap(), setTout((v) => !v))} aria-expanded={tout} className="presse mx-auto flex min-h-11 items-center gap-1.5 rounded-full bg-carte px-5 text-sous font-bold text-teinte-fonce shadow-carte">
              {tout ? 'Voir moins' : `Voir les ${total} articles du rayon`}
              <ChevronDown size={16} strokeWidth={2.6} className={`transition-transform duration-300 ${tout ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </Sheet>
  )
}
