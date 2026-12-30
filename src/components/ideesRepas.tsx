// « Idées de recettes pour la semaine » (Elisa, 27 déc., une vidéo TikTok lue comme une seule recette de quatorze ingrédients) : ce sont
// des repas. On les coche, et chacun prend le prochain repas libre de la semaine ; un jour dit dans la vidéo (« Mardi : tacos ») est gardé.
import { Check, ExternalLink, Link2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { isoJour, plusJours } from '../lib/cours'
import { choc, select, success } from '../lib/haptic'
import { nomDuSite, type LectureLien } from '../lib/lienImport'
import { creneauEnClair, creneauxLibres, EVT_MENUS, idMenu, lireCreneaux, placerRepas, premierJourOuvert, type Creneau, type Menu } from '../lib/menus'
import { recetteDe } from '../lib/recettes'
import { useHome } from '../lib/store'
import { useTraduction } from '../lib/traduction'
import { useMaintenant } from './nuits'
import { Vignette } from './menus'
import { LigneTraduction } from './traduite'
import { Btn, Sheet } from './ui'

/** « Ce soir », « Demain midi », « Mardi soir » */
const quandDe = (c: Creneau, d: Date) => { const t = creneauEnClair(c, d); return t.charAt(0).toUpperCase() + t.slice(1) }

export function IdeesRepasSheet({ lien, onClose, onGardee }: { lien: string; onClose: () => void; onGardee?: (jour?: string) => void }) {
  const { api, state } = useHome()
  const fid = state.family.id
  const maintenant = useMaintenant()
  const [l, setL] = useState<LectureLien | null>(null)
  const [libres, setLibres] = useState<Creneau[] | null>(null)
  const [sans, setSans] = useState<Set<number>>(new Set())
  const [envoi, setEnvoi] = useState<'non' | 'envoi' | 'fait'>('non')
  const [echec, setEchec] = useState(false)
  const [imageEnErreur, setImageEnErreur] = useState(false)
  const vivant = useRef(true)
  useEffect(() => {
    vivant.current = true
    // le lien vient d'être lu : il revient tout de suite
    void api.lireLien(lien, 'courses').then((x) => vivant.current && setL(x), () => vivant.current && setEchec(true))
    const du = premierJourOuvert(maintenant)
    void api.menus(fid, isoJour(du), isoJour(plusJours(du, 27))).then((m) => vivant.current && setLibres(creneauxLibres(m, lireCreneaux(fid), maintenant, 28)), () => vivant.current && setLibres([]))
    return () => { vivant.current = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // des plats dits dans une autre langue : l'iPhone les traduit
  const reste = [...(l?.titreBrut ? [{ texte: l.titreBrut, quoi: 'nom' as const }] : []), ...(l?.plats ?? []).flatMap((p) => (p.brut ? [{ texte: p.brut, quoi: 'nom' as const }] : []))]
  const traduction = useTraduction(l ? 1 : 0, l?.langue, reste, (dits) => setL((x) => {
    if (!x) return x
    const d = new Map(reste.map((r, k) => [r.texte, dits[k]]))
    return { ...x, titre: d.get(x.titreBrut ?? '') ?? x.titre, plats: x.plats?.map((p) => ({ ...p, nom: (d.get(p.brut ?? '') ?? p.nom).slice(0, 80) })) }
  }))
  const plats = useMemo(() => (l?.plats ?? []).map((p) => ({ ...p, r: recetteDe(p.nom) })), [l])
  const ou = useMemo(() => placerRepas(plats.map((p, i) => (sans.has(i) ? null : p)), libres ?? []), [plats, libres, sans])
  const n = plats.length - sans.size
  const places = ou.filter(Boolean).length
  const sansPlace = n - places
  const basculer = (i: number) => {
    select()
    setSans((s) => { const x = new Set(s); if (x.has(i)) x.delete(i); else x.add(i); return x })
  }
  const poser = async () => {
    if (envoi !== 'non' || !places) return
    setEnvoi('envoi')
    setEchec(false)
    try {
      const neufs = plats.flatMap((p, i): Menu[] => { const c = ou[i]; return c ? [{ id: idMenu(), family_id: fid, jour: c.jour, repas: c.repas, recette: p.r?.id ?? null, titre: p.r ? null : p.nom.slice(0, 80), ordre: 0, portions: null, batch: false, added_by: state.me.id }] : [] })
      await api.poserMenus(fid, neufs)
      if (!vivant.current) return
      success()
      setEnvoi('fait')
      window.dispatchEvent(new Event(EVT_MENUS))
      window.setTimeout(() => vivant.current && (onGardee ? onGardee(neufs[0]?.jour) : onClose()), 900)
    } catch {
      if (!vivant.current) return
      choc()
      setEnvoi('non')
      setEchec(true)
    }
  }
  const site = nomDuSite(l?.site ?? '')
  return (
    <Sheet title="Idées de repas" onClose={onClose} tall sansFilet
      footer={<Btn disabled={!places || !libres || envoi === 'envoi'} onClick={() => void poser()}>
        {envoi === 'fait' ? <><Check size={19} strokeWidth={3} className="anim-pop" aria-hidden="true" /> Dans le menu</> : envoi === 'envoi' ? 'Ajout…' : !n ? 'Coche au moins un repas' : !places ? 'Aucun créneau libre' : places > 1 ? `Mettre ${places} repas au menu` : 'Mettre 1 repas au menu'}
      </Btn>}>
      {l && (
        <div className="anim-entre pb-2">
          <div className="flex items-center gap-3 rounded-groupe bg-carte p-3 shadow-carte">
            {l.image && !imageEnErreur ? <img src={l.image} alt="" onError={() => setImageEnErreur(true)} className="h-16 w-16 shrink-0 rounded-[14px] bg-doux object-cover" /> : <span className="grid h-16 w-16 shrink-0 place-items-center rounded-[14px] bg-doux text-brume" aria-hidden="true"><Link2 size={24} /></span>}
            <span className="min-w-0 flex-1">
              {l.titre && <span className="line-clamp-2 block text-sous font-extrabold leading-snug">{l.titre}</span>}
              <a href={l.lien} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex min-h-8 items-center gap-1 text-note font-semibold text-teinte-fonce">{site} <ExternalLink size={13} aria-hidden="true" /></a>
            </span>
          </div>
          <LigneTraduction etat={traduction.etat} de={l.langue} lancer={traduction.lancer} />
          <div className="mb-2 mt-5 flex items-baseline justify-between px-1">
            <h3 className="text-note font-bold text-brume">{`${plats.length} repas`}</h3>
            <button type="button" onClick={() => (select(), setSans(sans.size ? new Set() : new Set(plats.map((_, i) => i))))} className="presse min-h-9 px-1 text-note font-bold text-teinte-fonce">{sans.size ? 'Tout cocher' : 'Tout décocher'}</button>
          </div>
          <ul className="cascade rounded-groupe bg-carte py-1.5 shadow-carte">
            {plats.map((p, i) => {
              const pris = !sans.has(i), c = ou[i]
              return (
                <li key={i}>
                  <button type="button" role="checkbox" aria-checked={pris} onClick={() => basculer(i)} className="presse-ligne flex min-h-[64px] w-full items-center gap-3 px-3 py-2 text-left">
                    <span className={`shrink-0 transition-opacity duration-200 ${pris ? '' : 'opacity-45'}`}><Vignette r={p.r} titre={p.nom} taille={42} /></span>
                    <span className="min-w-0 flex-1">
                      <span className={`line-clamp-2 block text-corps font-semibold leading-snug transition-colors duration-200 ${pris ? 'text-encre' : 'text-brume'}`}>{p.nom}</span>
                      {/* (la place du jour est toujours là : cocher ne fait pas bouger la liste) */}
                      <span className="block min-h-[18px] text-note font-semibold text-brume">{pris && c ? <span key={`${c.jour}${c.repas}`} className="anim-fondu">{quandDe(c, maintenant)}</span> : null}</span>
                    </span>
                    <span className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full transition-[background-color,box-shadow] duration-200 ${pris ? 'bg-teinte text-white' : 'bg-transparent text-transparent shadow-[inset_0_0_0_2px_#CFCBDA]'}`} aria-hidden="true"><Check key={String(pris)} size={15} strokeWidth={3.2} className={pris ? 'coche-saut' : ''} /></span>
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="mt-3 px-1 text-note text-brume">Chacun prend le prochain repas libre. Tu peux les déplacer dans le menu.</p>
        </div>
      )}
      {libres && sansPlace > 0 && <p role="status" className="mt-3 rounded-[18px] bg-peche-doux px-4 py-3 text-sous font-semibold text-peche-fonce">{sansPlace === 1 ? '1 repas sélectionné n’a pas de créneau libre.' : `${sansPlace} repas sélectionnés n’ont pas de créneau libre.`} Aucun repas déjà prévu ne sera remplacé.</p>}
      {echec && <p role="alert" className="mt-3 rounded-[18px] bg-peche-doux px-4 py-3 text-sous font-semibold text-peche-fonce">Vérifie ta connexion et réessaie.</p>}
    </Sheet>
  )
}
