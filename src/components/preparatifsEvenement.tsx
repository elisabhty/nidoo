import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Check, ChevronDown, ListChecks, Plus } from 'lucide-react'
import { montrerDans, Nombre, Sheet, Volet } from './ui'
import { ChoixQui, SigneTache } from './choixQui'
import { cleLigne, Idees, LigneAEcrire } from './listeEcrite'
import { accesAgenda, familial } from '../lib/accesAgenda'
import { accesDe, quiVoitTache } from '../lib/accesTaches'
import { assignes, versAssignes } from '../lib/ajoutTache'
import { endroitNomme, nomDuLieu } from '../lib/endroits'
import { bravo } from '../lib/fete'
import { select, success, tap } from '../lib/haptic'
import { enGlissant, suivre } from '../lib/mouvement'
import { lieuDansListe, lieuSousTitre } from '../lib/lieuEvenement'
import { lirePhrase } from '../lib/phrase'
import { heureDite, jourTitre } from '../lib/joursAccueil'
import { motsPreparatifs } from '../lib/lienTaches'
import { useMaintenant } from '../lib/maintenant'
import { ideesPreparatifs } from '../lib/preparatifs'
import { useHome } from '../lib/store'
import { uneParSerie } from '../lib/tachesRepetees'
import type { FamEvent, ListItem, Member } from '../lib/types'

/** « Préparatifs » (Elisa, 3 déc.) : une carte qui se replie, repliée à l'ouverture de la fiche. Toute la ligne du titre
 *  l'ouvre ; « 1/3 » et sa petite barre restent visibles repliée ; tout fait : « Tout est prêt », en vert.
 *  Elisa, 9 déc. : la dernière tâche cochée, des confettis jaillissent de « Tout est prêt ✓ » et la carte se range toute
 *  seule.
 *  Elisa, 21 déc. (« c'est pas naturel cette façon d'ajouter une tâche ») : on écrit dans la liste elle-même, comme dans
 *  Rappels (components/listeEcrite.tsx). Ce qu'on tape devient la ligne, sur place ; la suivante sort de dessous. */
export function PreparationEvenement({ ev, taches, passe = false, tiroir = false }: { ev: FamEvent; taches: ListItem[]; /** c'est passé : plus d'idées */ passe?: boolean; /** dans son tiroir (PreparatifsSheet) : toujours ouverte */ tiroir?: boolean }) {
  const { state, run } = useHome()
  const { family, me, members } = state
  const acces = accesAgenda(ev, me.id)
  const deLaMaison = familial(ev)
  const [ouvert, setOuvert] = useState(tiroir)
  const [titre, setTitre] = useState('')
  const [actif, setActif] = useState(false)
  // pour qui : une ou plusieurs personnes (Elisa, 11 déc.) ; personne : toute la maison. Pas encore choisi du doigt
  // (null) : ce que dit la phrase (« Papa : apporter le dessert »)
  const [qui, setQui] = useState<string[] | null>(null)
  const [retour, setRetour] = useState('')
  const coches = useRef(new Set<string>())
  const champ = useRef<HTMLTextAreaElement>(null)
  const liste = useRef<HTMLDivElement>(null)
  const saisie = useRef<HTMLDivElement>(null)
  const membre = (id: string | null) => members.find((m) => m.id === id)
  const terminees = taches.filter((t) => t.done)
  const total = taches.length
  // l'ordre est pris à l'ouverture (à faire, puis faites) et ne bouge plus tant que la carte reste ouverte : une tâche
  // cochée ne file plus en bas sous le doigt (la relecture du 6 déc. : pas de saut) ; une nouvelle arrive au bout, et y
  // reste quand le serveur l'a enregistrée
  const ordre = useRef<string[]>([])
  if (!ouvert || !ordre.current.length) ordre.current = [...taches.filter((t) => !t.done), ...terminees].map((t) => cleLigne(t.title))
  const rang = (t: ListItem) => {
    const k = ordre.current.indexOf(cleLigne(t.title))
    return k < 0 ? Infinity : k
  }
  const affichees = [...taches].sort((a, b) => rang(a) - rang(b))
  // celles qu'on vient de cocher ici : la coche saute et le trait passe sur le texte
  const [vientDe, setVientDe] = useState<string[]>([])
  const pret = total > 0 && terminees.length === total
  const coche = useRef<HTMLSpanElement>(null)
  const rangement = useRef(0)
  const ecrit = useRef(false)
  ecrit.current = actif || !!titre
  useEffect(() => () => window.clearTimeout(rangement.current), [])

  const phrase = useMemo(() => (titre.trim() ? lirePhrase(titre, { membres: members, moi: me.id }, 'tache') : null), [titre, members, me.id])
  const pour = (qui ?? phrase?.qui ?? []).filter((id) => members.some((m) => m.id === id))
  const idees = passe ? [] : ideesPreparatifs(ev.title, ev.kind, taches.map((t) => t.title))
  // sous la ligne, une seule rangée à la fois : « pour qui », dès qu'on écrit ; sinon des idées
  const aide = titre.trim() && deLaMaison ? 'qui' : idees.length && (actif || !total) ? 'idees' : null
  const aideVue = useRef<'qui' | 'idees'>('idees')
  if (aide) aideVue.current = aide

  const enregistrer = (nom: string, a: string[], jour: string | null, tout_de_suite?: Parameters<typeof run>[2]) =>
    run((api) => api.addItem(family.id, me.id, 'tache', nom, a, ev.id, acces, jour), undefined, tout_de_suite)

  const ajouter = (texte: string, idee = false) => {
    const brut = texte.trim()
    if (!brut) return
    const p = idee ? null : lirePhrase(brut, { membres: members, moi: me.id }, 'tache')
    const nom = (p?.titre || brut).slice(0, 80)
    const cle = cleLigne(nom)
    // déjà dans la liste : elle fait signe, on ne la note pas deux fois
    if (taches.some((t) => !t.done && cleLigne(t.title) === cle)) {
      setTitre('')
      const el = liste.current?.querySelector<HTMLElement>(`[data-glisse="${CSS.escape(cle)}"]`)
      el?.classList.remove('ligne-signe')
      void el?.offsetWidth
      el?.classList.add('ligne-signe')
      setRetour(`${nom} est déjà dans la liste`)
      return
    }
    const provisoire: ListItem = {
      id: `attente-${Date.now()}-${Math.random()}`, family_id: family.id, kind: 'tache', title: nom, done: false, done_by: null, ...versAssignes(idee ? [] : pour),
      created_by: me.id, created_at: new Date().toISOString(), event_id: ev.id, echeance: p?.jour ?? null, visibilite: acces.visibilite, visible_par: acces.visible_par,
    }
    window.clearTimeout(rangement.current)
    tap()
    let fini: Promise<boolean> | null = null
    enGlissant(liste.current, () => {
      if (!ordre.current.includes(cle)) ordre.current = [...ordre.current, cle]
      if (!idee) {
        setTitre('')
        setQui(null)
      }
      fini = enregistrer(nom, idee ? [] : pour, p?.jour ?? null, (st) => ({ ...st, items: [...st.items, provisoire] }))
    }, idee ? {} : { poses: new Set([cle]), naissant: 'saisie' })
    // la ligne vide reste au-dessus du clavier : c'est la liste qui monte
    if (document.activeElement === champ.current) suivre(saisie.current)
    void (fini as Promise<boolean> | null)?.then((ok) => {
      if (ok) setRetour(`${nom} a été ajoutée aux préparatifs`)
      // pas enregistrée : on rend le texte plutôt que de le perdre
      else if (!idee) setTitre((t) => t || brut)
    })
  }

  // la fiche se ferme pendant qu'on écrit : la tâche est gardée
  const enSuspens = useRef(() => undefined as void)
  enSuspens.current = () => {
    const p = phrase
    if (titre.trim()) void enregistrer((p?.titre || titre.trim()).slice(0, 80), pour, p?.jour ?? null)
  }
  useEffect(() => () => enSuspens.current(), [])

  const basculer = () => {
    tap()
    window.clearTimeout(rangement.current)
    if (ouvert) {
      champ.current?.blur()
      return setOuvert(false)
    }
    if (total) return setOuvert(true)
    // rien à préparer encore : on écrit tout de suite (le clavier d'iOS ne s'ouvre que dans le geste)
    flushSync(() => setOuvert(true))
    champ.current?.focus({ preventScroll: true })
  }

  async function cocher(tache: ListItem) {
    if (coches.current.has(tache.id) || tache.id.startsWith('attente-')) return
    coches.current.add(tache.id)
    try {
      const fait = !tache.done
      tap()
      // le trait qui barre se pose dès le toucher, en même temps que la coche (Elisa, 8 déc. : « quand on coche ça barre
      // et ça revient normal ») : avant, la tâche se barrait d'un coup, se débarrait quand le serveur répondait, puis
      // se rebarrait lentement
      setVientDe((v) => (fait ? [...v, tache.id] : v.filter((x) => x !== tache.id)))
      const ok = await run(
        (a) => a.toggleItem(tache, me.id),
        undefined,
        (st) => ({ ...st, items: st.items.map((i) => i.id === tache.id ? { ...i, done: fait, done_by: fait ? st.me.id : null } : i) }),
      )
      window.clearTimeout(rangement.current)
      if (ok) {
        const toutFini = fait && taches.every((t) => t.id === tache.id || t.done)
        setRetour(toutFini ? 'Tout est prêt' : fait ? `Tâche terminée · ${tache.title}` : `À faire · ${tache.title}`)
        if (fait) success()
        if (toutFini) {
          // la coche de « Tout est prêt » vient d'apparaître : les confettis en partent, puis la carte se range
          window.setTimeout(() => bravo(coche.current), 120)
          // (dans son tiroir, elle reste : on a peut-être une ligne à relire)
          if (!tiroir) rangement.current = window.setTimeout(() => !ecrit.current && setOuvert(false), 850)
        }
      } else if (fait) setVientDe((v) => v.filter((x) => x !== tache.id))
    } finally {
      coches.current.delete(tache.id)
    }
  }

  const vues = new Map<string, number>()
  const reste = total - terminees.length
  return (
    <section className={`groupe relative ${tiroir ? 'mt-4' : 'mt-3'}`} aria-label="Préparatifs">
      {tiroir ? (
        <div className="flex min-h-11 items-center gap-1.5 px-3.5 pt-1 text-sous font-bold">
          {pret
            ? <span key="pret" className="pret-arrive flex items-center gap-1.5 text-vert-fonce">Tout est prêt <span ref={coche} className="grid place-items-center"><Check size={16} strokeWidth={3} aria-hidden="true" /></span></span>
            : <span key="compte" className="anim-entre text-teinte-fonce"><Nombre n={reste} /> {motsPreparatifs(reste)}</span>}
        </div>
      ) : <button
        type="button"
        onClick={basculer}
        aria-expanded={ouvert}
        aria-controls="fiche-preparatifs"
        aria-label={!total ? 'Préparatifs : ajouter une tâche' : `Préparatifs, ${pret ? 'tout est prêt' : `${terminees.length} sur ${total} ${total === 1 ? 'faite' : 'faites'}`}`}
        className="presse-ligne flex min-h-[52px] w-full items-center gap-2.5 px-3.5 py-2 text-left"
      >
        <ListChecks size={19} strokeWidth={2.4} className="shrink-0 text-teinte" aria-hidden="true" />
        <span className="min-w-0 flex-1 font-rond text-titre3 leading-tight">Préparatifs</span>
        {pret ? (
          <span key="pret" className="pret-arrive flex items-center gap-1 text-sous font-bold text-vert-fonce">
            Tout est prêt <span ref={coche} className="grid place-items-center"><Check size={16} strokeWidth={3} aria-hidden="true" /></span>
          </span>
        ) : total > 0 && (
          <span key="compte" className="anim-entre text-sous font-bold tabular-nums text-teinte-fonce">
            <Nombre n={terminees.length} />/<Nombre n={total} />
          </span>
        )}
        {/* rien encore : « + Ajouter », qui laisse sa place à la flèche quand la liste s'ouvre */}
        <span className="grid shrink-0 items-center justify-items-end">
          {!total && (
            <span className={`col-start-1 row-start-1 flex items-center gap-1 whitespace-nowrap rounded-full bg-teinte-doux px-3 py-1.5 text-note font-bold text-teinte-fonce transition-[opacity,transform] duration-200 ease-ressort ${ouvert ? 'scale-90 opacity-0' : ''}`}>
              <Plus size={15} strokeWidth={2.8} aria-hidden="true" /> Ajouter
            </span>
          )}
          <ChevronDown size={18} strokeWidth={2.4} className={`col-start-1 row-start-1 text-brume transition-[opacity,transform] duration-300 ${ouvert ? 'rotate-180' : ''} ${ouvert || total ? '' : 'opacity-0'}`} aria-hidden="true" />
        </span>
      </button>}
      {/* la progression, visible même repliée */}
      <Volet ouvert={total > 0}>
        <div className="mx-3.5 mb-3 h-1.5 overflow-hidden rounded-full bg-[#ECE7F6]" aria-hidden="true">
          <div className={`h-full rounded-full transition-[width,background-color] duration-500 ${pret ? 'bg-vert' : 'bg-teinte'}`} style={{ width: `${total ? (terminees.length / total) * 100 : 0}%` }} />
        </div>
      </Volet>
      <Volet ouvert={ouvert} guider={actif ? undefined : 'cadre'}>
        <div id="fiche-preparatifs" ref={liste}>
          {affichees.map((tache) => {
            const juste = vientDe.includes(tache.id)
            const confiee = assignes(tache).map(membre).filter((m): m is Member => !!m)
            const faitPar = tache.done ? membre(tache.done_by) : undefined
            const cle = cleLigne(tache.title)
            const n = vues.get(cle) ?? 0
            vues.set(cle, n + 1)
            const qui = (confiee.length ? `, pour ${confiee.map((m) => (m.id === me.id ? 'toi' : m.display_name)).join(', ')}` : '')
              + (!tache.done ? '' : faitPar?.id === me.id ? ', terminée par toi' : faitPar ? `, terminée par ${faitPar.display_name}` : ', terminée')
            return (
              <button
                key={n ? `${cle}:${n}` : cle}
                type="button"
                data-glisse={cle}
                onClick={() => void cocher(tache)}
                aria-pressed={tache.done}
                aria-label={`${tache.title}${qui}`}
                className="presse-ligne flex min-h-[52px] w-full items-center gap-3 border-t border-trait px-3.5 py-2 text-left"
              >
                <span key={String(tache.done)} className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${tache.done ? `border-vert-fonce bg-vert/10 text-vert-fonce ${juste ? 'coche-saut' : ''}` : 'border-[rgba(60,56,82,0.32)]'}`} aria-hidden="true">
                  {tache.done && <Check size={15} strokeWidth={3.2} />}
                </span>
                <span className="min-w-0 flex-1 wrap-break-word text-corps font-semibold leading-snug">
                  {tache.done && juste ? <span className="barre-lente">{tache.title}</span> : <span className={tache.done ? 'text-brume line-through' : ''}>{tache.title}</span>}
                </span>
                {/* au bout, une image plutôt qu'une ligne de texte : la maison ou les têtes, comme dans les Tâches ; une fois
                    faite, les mêmes, et une coche sur celle qui l'a faite */}
                <SigneTache pour={confiee} voient={quiVoitTache(tache, members)} acces={accesDe(tache)} taille={27} faitPar={faitPar} juste={juste} />
              </button>
            )
          })}
          {/* la ligne qui attend, et ce qui l'aide : elles descendent ensemble quand une tâche se pose */}
          <div ref={saisie} data-glisse="saisie" className="border-t border-trait">
            <LigneAEcrire
              champ={champ}
              nom={tiroir ? 'Ajouter un préparatif' : 'Ajouter une tâche'}
              dit="Une tâche pour cet événement"
              valeur={titre}
              max={140}
              onChange={setTitre}
              onValider={(t) => ajouter(t)}
              onActif={(oui) => {
                setActif(oui)
                // le clavier ouvert, la ligne et sa rangée d'aide se voient au-dessus
                if (oui) window.setTimeout(() => montrerDans(saisie.current, 'nearest'), 400)
              }}
              className="px-3.5"
              fin={deLaMaison && titre.trim() ? (
                <span key={pour.join() || 'maison'} className="anim-pop flex shrink-0"><SigneTache pour={pour.map(membre).filter((m): m is Member => !!m)} voient={[]} acces="famille" taille={27} /></span>
              ) : undefined}
            />
            <Volet ouvert={!!aide}>
              <div className="grid px-3.5 pb-3">
                <div className={`col-start-1 row-start-1 min-w-0 transition-opacity duration-200 ${aideVue.current === 'qui' ? '' : 'pointer-events-none opacity-0'}`} aria-hidden={aideVue.current !== 'qui' || undefined}>
                  <ChoixQui qui={pour} onChange={(ids) => setQui(ids)} members={members} moi={me.id} onPointerDown={(e) => e.preventDefault()} />
                </div>
                {idees.length > 0 && (
                  <div className={`col-start-1 row-start-1 min-w-0 transition-opacity duration-200 ${aideVue.current === 'idees' ? '' : 'pointer-events-none opacity-0'}`} aria-hidden={aideVue.current !== 'idees' || undefined}>
                    <Idees idees={idees} onChoisir={(t) => (select(), ajouter(t, true))} className="-mx-3.5 px-3.5" />
                  </div>
                )}
              </div>
            </Volet>
          </div>
        </div>
      </Volet>
      <span className="sr-only" role="status">{retour}</span>
    </section>
  )
}

/** Le tiroir des préparatifs (Elisa, 25 déc.) : depuis « 1 préparatif restant », sur la carte de l'accueil, on coche et on
 *  ajoute sans passer par la fiche. L'événement reste écrit en haut ; le compte de la carte suit, derrière. `image` : celle de
 *  l'événement (sheets.tsx, qui ouvre déjà cette liste dans la fiche). */
export function PreparatifsSheet({ ev, at, image, onClose }: { ev: FamEvent; at: Date; image: ReactNode; onClose: () => void }) {
  const { state } = useHome()
  const maintenant = useMaintenant()
  const taches = uneParSerie(state.items.filter((i) => i.kind === 'tache' && i.event_id === ev.id))
  const ou = ev.lieu ? endroitNomme(nomDuLieu(ev.lieu), state.endroits)?.nom ?? lieuDansListe(lieuSousTitre(ev.lieu, ev.title)) : ''
  return (
    <Sheet title="Préparatifs" onClose={onClose}>
      <div className="flex items-center gap-3 px-1">
        <span className="shrink-0" aria-hidden="true">{image}</span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-corps font-extrabold leading-snug">{ev.title}</span>
          <span className="mt-0.5 block truncate text-note text-brume">{[`${jourTitre(at, maintenant)[0]}, ${heureDite(ev, at, maintenant).replace(/^./, (c) => c.toLowerCase())}`, ou].filter(Boolean).join(' · ')}</span>
        </span>
      </div>
      <PreparationEvenement ev={ev} taches={taches} tiroir />
    </Sheet>
  )
}
