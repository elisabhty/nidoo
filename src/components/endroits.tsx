// « Nos lieux » (Elisa, 26 novembre ; « Nos adresses » au début) : la fiche pour en ajouter un ou le modifier. Un nom (École, Travail…),
// une adresse (cherchée dans la liste, déjà utilisée dans l'agenda, ma position ou celle d'un proche), la taille de la zone.
// En haut, le lieu lui-même (Elisa, 26 novembre : « améliore l'UI UX de cette page ») : son image et son nom, puis, dès que
// l'adresse est trouvée, la carte avec sa zone, qui suit la taille choisie.
import { Check, ChevronDown, Info, LocateFixed, RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { GeoJSONSource, Map as CarteML } from 'maplibre-gl'
import { trouverPoint, type Suggestion } from '../lib/adresses'
import { cercle, cle, ENDROITS_MAX, lieuComplet, memeAdresse, nomDuLieu, nomPris, nomPropre, nomsLibres, NOMS_COURANTS, RAYON, rayonSuggere, renommerLieu, TAILLES, voisinDe } from '../lib/endroits'
import { composerLieu, lireLieu } from '../lib/lieuEvenement'
import { chargerMapLibre, creditsReplies, urlStyleCarte, zoomPourRayon } from '../lib/fondCarte'
import { choc, select, success, tap } from '../lib/haptic'
import { retirerConfirme } from '../lib/retirer'
import { lirePosition, messagePosition, POSITION_DEMO, libelle, ancienne } from '../lib/localisation'
import { useHome } from '../lib/store'
import type { Endroit, FamilyState, Member } from '../lib/types'
import { ChampLieu } from './champLieu'
import { ChampNumero } from './appeler'
import { numeroCanonique, numeroPropre, numeroValable } from '../lib/telephone'
import { PastilleEndroit } from './iconeEndroit'
import { Avatar, Btn, ChampRequis, CHAMP_REQUIS, confirmer, Sheet, Volet, Etage } from './ui'

/** L'événement d'un proche qu'on n'a pas le droit de changer : on passe au suivant (comme avant, sans bruit). */
const sautAuteur = (e: unknown) => {
  if (!(e instanceof Error && e.message === 'AUTEUR_SEUL')) throw e
}

/** Le dernier connu : ce qu'un volet montre encore pendant qu'il se referme. */
function useDernier<T>(x: T | null): T | null {
  const r = useRef<T | null>(x)
  if (x !== null) r.current = x
  return r.current
}

type Point = { lat: number; lon: number; texte: string; de: string; /** le numéro n'est pas dans les cartes : le milieu de la rue */ approche?: boolean }

/** La fiche d'un lieu. `endroit` absent : un nouveau. `onFait` : le nom enregistré (null : retiré). */
export function EndroitSheet({ endroit, onClose, onFait }: { endroit?: Endroit; onClose: () => void; onFait?: (nom: string | null) => void }) {
  const { state, run, api } = useHome()
  const fid = state.family.id
  const [nom, setNom] = useState(endroit?.nom ?? '')
  const [adresse, setAdresse] = useState(endroit?.adresse ?? '')
  // le point : celui de l'adresse choisie dans la liste, ou la position de quelqu'un (« de » : qui, ou « liste »)
  const [point, setPoint] = useState<Point | null>(endroit ? { lat: endroit.lat, lon: endroit.lon, texte: endroit.adresse ?? '', de: 'garde' } : null)
  const [rayon, setRayon] = useState(endroit?.rayon_m ?? RAYON)
  // son numéro (la crèche, l'école), facultatif (Elisa, 1ᵉʳ déc.)
  const [tel, setTel] = useState(numeroCanonique(endroit?.telephone) ?? '')
  const telFaux = !!tel.trim() && !numeroValable(tel)
  const rayonTouche = useRef(false)
  const [optionsOuvertes, setOptionsOuvertes] = useState(!!endroit)
  const optionsId = useId()
  const [busy, setBusy] = useState(false)
  const [cherche, setCherche] = useState<string | null>(null)
  const [introuvable, setIntrouvable] = useState(false)
  // « Utiliser ma position actuelle » qui n'aboutit pas : dit juste sous le bouton (pas de bannière)
  const [sansPosition, setSansPosition] = useState<{ texte: string; n: number } | null>(null)
  // la taille d'avant : le nombre de mètres roule vers le haut ou vers le bas
  const rayonAvant = useRef(rayon)
  const nomId = useId()
  const champNom = useRef<HTMLInputElement>(null)

  const propre = nomPropre(nom)
  // pendant l'enregistrement, nos lieux sont ceux d'avant : le nouveau y est déjà, et « Maison existe déjà » s'affichait
  // une seconde, juste avant que la fiche se ferme (Elisa, 17 déc. : « un message que j'arrive pas à lire »)
  const [fige, setFige] = useState<readonly Endroit[] | null>(null)
  const endroits = fige ?? state.endroits
  const pris = !!propre && nomPris(propre, endroits, endroit?.id)
  const doublon = pris ? endroits.find((e) => e.id !== endroit?.id && cle(e.nom) === cle(propre)) : undefined
  // un nouveau lieu au nom d'un lieu qu'on a déjà (« Crèche » une 2ᵉ fois) : on propose de mettre celui-là à jour
  // (Elisa, 1ᵉʳ déc. : « quand on a le même nom de lieu, demander si on veut update ») plutôt que de bloquer
  const maj = !endroit ? doublon : undefined
  const cible = endroit ?? maj
  const libres = nomsLibres(endroits.filter((e) => e.id !== endroit?.id))
  // les lieux déjà écrits dans l'agenda (« 15 Rue André Lalande, 91000 Évry ») : souvent l'adresse qu'on veut nommer
  const lieuxConnus = useMemo(
    () => [...new Set([...state.events].sort((a, b) => b.starts_at.localeCompare(a.starts_at)).map((e) => lireLieu(e.lieu).adresse).filter((x): x is string => !!x && !state.endroits.some((n) => cle(n.nom) === cle(x))))],
    [state.events, state.endroits],
  )
  // ceux qui partagent leur position : « là où est Papa » (moi d'abord)
  const gens = useMemo(() => {
    const parId = new Map(state.positions.map((p) => [p.member_id, p]))
    return state.members.filter((m) => m.id !== state.me.id && parId.has(m.id)).map((m) => ({ m, p: parId.get(m.id)! }))
  }, [state.positions, state.members, state.me.id])
  const pointValable = !!point && memeAdresse(point.texte, adresse)
  const de = pointValable ? point!.de : null
  // ce que montrent les volets pendant qu'ils se referment
  const pointVu = useDernier(pointValable ? point : null)
  const majVue = useDernier(maj ?? null)
  // un autre de nos lieux au même endroit (Maison et École à la même adresse) : on le dit, sans bloquer
  const voisin = pointValable ? voisinDe(point!, rayon, endroits, cible?.id) : null
  // en le mettant à jour, sa zone reste la sienne tant qu'on n'en choisit pas une autre
  useEffect(() => {
    if (maj && !rayonTouche.current) setRayon(maj.rayon_m)
  }, [maj?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const prendre = (p: Omit<Point, 'texte'>, texte: string) => {
    select()
    setPoint({ ...p, texte })
    setAdresse(texte)
    setIntrouvable(false)
  }
  const maPosition = async () => {
    if (cherche) return
    tap()
    setCherche('moi')
    setSansPosition(null)
    try {
      const p = api.mode === 'local' ? POSITION_DEMO : await lirePosition()
      prendre({ lat: p.lat, lon: p.lon, de: 'moi' }, libelle({ lieu: p.lieu ?? null, ville: p.ville ?? null }))
    } catch (e) {
      setSansPosition((x) => ({ texte: messagePosition(e), n: (x?.n ?? 0) + 1 }))
    } finally {
      setCherche(null)
    }
  }

  const manque = !propre ? 'le nom' : pris && !maj ? 'un autre nom' : !adresse.trim() && !pointValable ? 'l’adresse' : telFaux ? 'un numéro complet' : null
  const enregistrer = async () => {
    if (busy || manque) return
    setBusy(true)
    let pt: { lat: number; lon: number } | null = pointValable ? point : null
    if (!pt) {
      setCherche('adresse')
      pt = await trouverPoint(adresse)
      setCherche(null)
    }
    if (!pt) {
      setBusy(false)
      setIntrouvable(true)
      return
    }
    const texte = adresse.trim() || null
    const ancien = cible?.nom
    const lat = pt.lat
    const lon = pt.lon
    const nomFinal = maj ? maj.nom : propre
    // mis à jour sans numéro tapé : il garde le sien
    const telephone = numeroPropre(tel) ?? (maj ? (maj.telephone ?? null) : null)
    setFige(state.endroits)
    const provisoire: Endroit = { id: cible?.id ?? `nouveau-${Date.now()}`, family_id: fid, nom: nomFinal, adresse: texte, lat, lon, rayon_m: rayon, created_at: cible?.created_at ?? new Date().toISOString(), telephone }
    const ok = await run(
      async (a) => {
        await a.enregistrerEndroit(fid, { id: cible?.id, nom: nomFinal, adresse: texte, lat, lon, rayon_m: rayon, telephone })
        // renommée : les événements qui avaient son ancien nom pour lieu prennent le nouveau
        if (ancien && cle(ancien) !== cle(propre)) {
          for (const e of state.events.filter((x) => x.lieu && cle(nomDuLieu(x.lieu)) === cle(ancien))) await a.updateEvent(e.id, { lieu: renommerLieu(e.lieu!, propre) }).catch(sautAuteur)
        }
      },
      undefined,
      (st: FamilyState) => ({ ...st, endroits: cible ? st.endroits.map((x) => (x.id === cible.id ? provisoire : x)) : [...st.endroits, provisoire] }),
    )
    if (!ok) {
      setBusy(false)
      setFige(null)
      return
    }
    success()
    onFait?.(nomFinal)
    onClose()
  }

  const retirer = async () => {
    if (!endroit) return
    const avecLui = state.events.filter((x) => x.lieu && cle(nomDuLieu(x.lieu)) === cle(endroit.nom))
    if (!(await confirmer({
      title: `Supprimer « ${endroit.nom} » ?`,
      message: state.endroitsPartages ? 'Il disparaît de « Nos lieux » pour toute la famille. Les événements gardent leur adresse.' : 'Il disparaît de « Nos lieux » sur ce téléphone. Les événements gardent leur adresse.',
      confirm: 'Supprimer le lieu',
      destructive: true,
    }))) return
    // la fiche redescend, puis le lieu se replie dans « Nos lieux » (Elisa, 17 déc. : « c'est brutal »)
    choc()
    onFait?.(null)
    onClose()
    void retirerConfirme(`lieu-maison:${endroit.id}`, () => run(
      async (a) => {
        await a.supprimerEndroit(fid, endroit.id)
        // les événements qui y avaient lieu gardent l'adresse en entier : rien ne se perd
        const complet = lieuComplet(endroit.nom, [endroit])
        for (const e of avecLui) {
          const l = lireLieu(e.lieu)
          // en trois parties (« École », un complément) : l'adresse vient remplir la sienne
          const garde = !l.nom && !l.complement ? (complet !== endroit.nom ? complet.slice(0, 200) : null) : composerLieu({ ...l, adresse: l.adresse || endroit.adresse || '' })
          if (garde && garde !== e.lieu) await a.updateEvent(e.id, { lieu: garde }).catch(sautAuteur)
        }
      },
      undefined,
      (st) => ({ ...st, endroits: st.endroits.filter((x) => x.id !== endroit.id) }),
    ))
  }

  const plein = !cible && endroits.length >= ENDROITS_MAX
  // « trop violet » (Elisa, 1ᵉʳ déc.) : choisi = blanc, liseré violet ; le violet plein reste au seul bouton du bas
  const puce = (on: boolean, surFond = false) =>
    `presse btn-fondu choix-pop flex shrink-0 items-center gap-1.5 rounded-full py-[7px] text-[14.5px] font-semibold transition-[background-color,box-shadow,color] duration-200 ${on ? 'bg-carte text-teinte-fonce shadow-[inset_0_0_0_1.5px_#6840CC]' : surFond ? 'bg-carte text-encre shadow-[0_0_0_1px_rgba(80,50,130,0.07)]' : 'bg-doux text-encre'}`
  const tuile = 'flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-doux text-encre'
  const taille = TAILLES.find((t) => t.rayon === rayon)
  const indexTaille = TAILLES.findIndex((t) => t.rayon === rayon)

  return (
    <Sheet
      title={endroit ? 'Modifier le lieu' : 'Nouveau lieu'}
      tall
      cacherBasAuClavier
      onClose={() => !busy && onClose()}
      footer={
        <Btn onClick={() => void enregistrer()} disabled={busy || plein || !!manque || !!cherche} neutreDesactive>
          {cherche === 'adresse' ? 'Je cherche l’adresse…' : busy ? 'Enregistrement…' : endroit ? 'Enregistrer' : maj ? (maj.nom.length <= 14 ? `Mettre à jour « ${maj.nom} »` : 'Mettre à jour le lieu') : 'Ajouter le lieu'}
        </Btn>
      }
    >
      <ChampRequis id={nomId} className="mt-1" label="Nom" aide="Ce nom apparaîtra sur la carte et dans l’agenda." erreur={doublon && !maj ? `Un de vos lieux s’appelle déjà « ${doublon.nom} ».` : null}>
        <input
          ref={champNom}
          id={nomId}
          aria-describedby={`${nomId}-aide`}
          aria-invalid={(pris && !maj) || undefined}
          aria-required="true"
          className={CHAMP_REQUIS}
          placeholder="Ex. : École, Travail, Chez Mamie"
          maxLength={40}
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          enterKeyHint="next"
          autoCapitalize="sentences"
        />
      </ChampRequis>
      {libres.length > 0 && (
        <div
          className="no-bar -mx-5 mt-2.5 overflow-x-auto scroll-px-[20px]"
          style={{
            maskImage: 'linear-gradient(to right, transparent, black 12px, black calc(100% - 12px), transparent)',
            WebkitMaskImage: 'linear-gradient(to right, transparent, black 12px, black calc(100% - 12px), transparent)',
          }}
          role="group"
          aria-label="Noms courants"
        >
          {/* Le padding sur la rangée elle-même garde une vraie marge après la dernière puce, même sur Safari. */}
          <div className="flex w-max min-w-full items-center gap-2 px-5 py-1.5">
            {NOMS_COURANTS.filter((n) => libres.includes(n)).map((n) => {
              const on = cle(n) === cle(nom)
              return (
                <button key={n} type="button" aria-pressed={on} onClick={() => {
                  select()
                  setNom(n)
                  if (!endroit && !rayonTouche.current) {
                    rayonAvant.current = rayon
                    setRayon(rayonSuggere(n))
                  }
                }} className={`${puce(on, true)} px-3.5`}>
                  {n}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* (elle s'ouvre en douceur : ce qui est dessous descend avec elle) */}
      <Volet ouvert={!!maj} deborde={6}>
        {majVue && <div role="status" className="carte-evt mb-1 mt-3 flex items-start gap-3 rounded-[18px] bg-carte p-3.5">
          <span className={`${tuile} mt-0.5`}><RefreshCw size={16} strokeWidth={2.4} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sous font-bold text-encre">« {majVue.nom} » existe déjà</p>
            <p className="mt-0.5 text-note text-brume">On le met à jour avec la nouvelle adresse ?{majVue.adresse ? ` Aujourd’hui : ${majVue.adresse.replace(/\b\d{5}\s+/, '')}.` : ''}</p>
            <button
              type="button"
              onClick={() => {
                tap()
                champNom.current?.focus()
                champNom.current?.select()
              }}
              className="presse -ml-1 mt-1 min-h-9 px-1 text-note font-semibold text-teinte-fonce"
            >
              Non, choisir un autre nom
            </button>
          </div>
        </div>}
      </Volet>

      {/* l'adresse : à taper (la liste propose), ou là où je suis, ou là où est un proche. L'épingle n'est que dans le
          champ (Elisa, 1ᵉʳ déc. : « redondance de l'icône épingle ») ; les titres des deux cartes vont donc sans icône */}
      <section data-remonter="" className="carte-evt mt-5 rounded-groupe bg-carte p-4">
        <div className="mb-3 flex items-center gap-2.5">
          <h3 className="min-w-0 flex-1 text-corps font-bold">Adresse</h3>
          {/* l'adresse est sûre (choisie dans la liste, ma position, celle d'un proche) : on le voit ici, d'un pop */}
          {de ? (
            // sa ville ici : dans le champ, une longue adresse se coupe avant
            <span key={de === 'moi' ? 'moi' : 'ok'} className="anim-pop flex min-w-0 max-w-[62%] items-center gap-1 text-note font-semibold text-vert-fonce"><Check size={14} strokeWidth={3} className="icone-saute shrink-0" /> <span className="truncate">{de === 'moi' ? 'Ta position' : /\d{5}\s+([^,\d]+)$/.exec(adresse.trim())?.[1] ?? 'Trouvée'}</span></span>
          ) : <span className="text-note text-brume">Obligatoire</span>}
        </div>
        <ChampLieu
          value={adresse}
          onChange={(v) => {
            setAdresse(v)
            setIntrouvable(false)
          }}
          onChoisi={(s: Suggestion) => {
            if (s.lat != null && s.lon != null) setPoint({ lat: s.lat, lon: s.lon, texte: s.texte, de: 'liste', approche: s.approche })
          }}
          placeholder="Une adresse, une école, un lieu…"
          recents={lieuxConnus}
          label="Adresse"
          remonter
        />
        <Etage ouvert={!!introuvable}>{introuvable && (
          <p role="alert" className="mt-2 px-1 text-note font-semibold text-peche-fonce">
            Je ne trouve pas cette adresse. Choisis-la dans la liste en tapant, ou prends ta position juste en dessous.
          </p>
        )}</Etage>

        {/* on y est : l'adresse d'un toucher */}
        <button
          type="button"
          onClick={() => void maPosition()}
          disabled={!!cherche}
          aria-pressed={de === 'moi'}
          className={`presse btn-fondu mt-2.5 flex min-h-11 w-full items-center gap-2.5 rounded-[14px] px-3 text-left text-sous font-semibold disabled:opacity-60 ${de === 'moi' ? 'bg-vert-doux/60 text-encre' : 'text-teinte-fonce'}`}
        >
          {/* on cherche : la cible bat ; trouvée : la coche se pose d'un rebond */}
          {de === 'moi' ? <Check size={18} strokeWidth={3} className="icone-saute shrink-0 text-vert-fonce" /> : <LocateFixed size={18} strokeWidth={2.4} className={`shrink-0 ${cherche === 'moi' ? 'cible-cherche' : ''}`} />}
          <span className="min-w-0 flex-1">{cherche === 'moi' ? 'Je cherche ta position…' : de === 'moi' ? 'Là où tu es en ce moment' : 'Utiliser ma position actuelle'}</span>
        </button>
        {sansPosition && de !== 'moi' && (
          <p key={sansPosition.n} role="alert" className="secoue mt-1.5 px-3 text-note font-semibold text-peche-fonce">{sansPosition.texte}</p>
        )}
        {/* ou là où est un proche qui partage sa position (Papa à son bureau) */}
        {gens.length > 0 && (
          <>
            <p className="mb-2 mt-2.5 px-1 text-note font-semibold text-brume">Ou là où est…</p>
            <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 no-bar">
              {gens.map(({ m, p }) => (
                <PuceProche key={m.id} m={m} on={de === m.id} pale={ancienne(p)} classe={puce(de === m.id)} onClick={() => prendre({ lat: p.lat, lon: p.lon, de: m.id }, libelle(p))} />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Aperçu uniquement lorsque la position est connue. */}
      <Volet ouvert={pointValable} guider="contenu">
        {pointVu && (
          <div className="pt-3">
            <ApercuLieu nom={maj ? maj.nom : propre} point={pointVu} rayon={rayon} />
            {pointVu.approche && <p className="mt-2 px-1 text-note text-brume text-pretty">Ce numéro n’est pas encore dans les cartes : le point est au milieu de la rue. Sur place, « Utiliser ma position actuelle » le mettra juste.</p>}
          </div>
        )}
      </Volet>

      <div className="groupe mt-3 shadow-carte">
        <button type="button" aria-expanded={optionsOuvertes} aria-controls={optionsId}
          onClick={() => (tap(), setOptionsOuvertes((o) => !o))}
          className="presse-ligne flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left">
          <span className="min-w-0 flex-1">
            <span className="block text-corps font-semibold">Options du lieu</span>
            <span className="block text-note text-brume">Zone : {rayon} m · Téléphone {telFaux ? 'à corriger' : tel.trim() ? 'renseigné' : 'facultatif'}</span>
          </span>
          <ChevronDown size={18} strokeWidth={2.4} className={`shrink-0 text-brume transition-transform duration-300 ${optionsOuvertes ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        {/* elles s'ouvrent en glissant, et la fiche descend pour les montrer (Elisa, 17 déc. : « normalement ça doit nous
            pousser vers le bas ») */}
        <Volet id={optionsId} ouvert={optionsOuvertes} guider="cadre">
          {/* son numéro : on l'appelle d'un toucher depuis « Nos lieux » et l'événement qui s'y passe */}
          <section className="border-t border-trait p-4">
            <ChampNumero valeur={tel} onChange={setTel} label="Téléphone" facultatif surCarte placeholder="1 23 45 67 89" aide="Pour l’appeler d’un toucher, depuis « Nos lieux » et l’agenda." />
          </section>

          {/* la taille de la zone : elle se voit sur la carte, en haut */}
          <section className="border-t border-trait p-4">
            <div className="flex items-center gap-2.5">
              <h3 className="min-w-0 flex-1 text-corps font-bold">Taille de la zone</h3>
              {/* le nombre roule vers le haut quand la zone grandit, vers le bas quand elle rapetisse */}
              <span key={rayon} className={`${rayon >= rayonAvant.current ? 'chiffre-monte' : 'chiffre-descend'} inline-block text-note font-semibold tabular-nums text-brume`}>{rayon} m autour</span>
            </div>
            {/* un sélecteur à l'iOS : le choix en blanc sur un rail gris clair ; la pastille blanche glisse d'une taille à
                l'autre (la relecture du 6 déc.) */}
            <div className="relative mt-3 flex rounded-full bg-doux p-1" role="group" aria-label="Taille de la zone">
              {indexTaille >= 0 && (
                <span
                  aria-hidden="true"
                  className="zone-curseur pointer-events-none absolute bottom-1 left-1 top-1 rounded-full bg-carte shadow-[0_1px_4px_rgba(57,38,87,0.16)]"
                  style={{ width: `calc((100% - 8px) / ${TAILLES.length})`, transform: `translateX(${indexTaille * 100}%)` }}
                />
              )}
              {TAILLES.map((t) => {
                const on = rayon === t.rayon
                return (
                  <button
                    key={t.rayon}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      if (on) return
                      select()
                      rayonTouche.current = true
                      rayonAvant.current = rayon
                      setRayon(t.rayon)
                    }}
                    className={`presse btn-fondu relative flex min-h-9 flex-1 items-center justify-center rounded-full px-2 text-[14.5px] font-semibold ${on ? 'text-encre' : 'text-brume'} ${on && indexTaille < 0 ? 'bg-carte' : ''}`}
                  >
                    {t.label}
                  </button>
                )
              })}
            </div>
            <p key={rayon} className="anim-entre mt-2.5 text-note text-brume">{taille?.aide ?? 'Plus grande pour un campus ou une grande entreprise.'}</p>
          </section>
        </Volet>
      </div>
      <Etage ouvert={!!voisin}>{voisin && (
        <p className="mt-2.5 flex gap-2 rounded-[12px] bg-carte px-3 py-2 text-note text-encre">
          <Info size={15} strokeWidth={2.4} className="mt-[2px] shrink-0 text-brume" aria-hidden="true" />
          <span>
            {voisin.d < 40
              ? `Même adresse que « ${voisin.e.nom} » : quand quelqu’un y sera, on ne lira qu’un des deux noms.`
              : `Sa zone touche celle de « ${voisin.e.nom} » : entre les deux, on lira le lieu le plus proche.`}
          </span>
        </p>
      )}</Etage>

      {!state.endroitsPartages && (
        <p className="mt-3 px-1 text-note text-brume">Pour l’instant, vos lieux restent sur ce téléphone : les autres ne les voient pas encore.</p>
      )}
      {plein && <p className="mt-3 px-1 text-note font-semibold text-peche-fonce">Trente lieux au plus : retirez-en un d’abord.</p>}

      {/* supprimer : un vrai bouton, bien visible (Elisa, 1ᵉʳ déc.), et toujours une confirmation avant */}
      {endroit && (
        <button type="button" onClick={() => void retirer()} className="presse mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[18px] bg-rouge/8 text-corps font-semibold text-rouge">
          <Trash2 size={18} strokeWidth={2.3} /> Supprimer ce lieu
        </button>
      )}
    </Sheet>
  )
}

function PuceProche({ m, on, pale, classe, onClick }: { m: Member; on: boolean; pale: boolean; classe: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} aria-label={`Là où est ${m.display_name}`} className={`${classe} py-1 pl-1 pr-3 ${pale && !on ? 'opacity-70' : ''}`}>
      <span className="flex shrink-0 rounded-full">
        <Avatar m={m} size={26} />
      </span>
      {m.display_name}
    </button>
  )
}

/** La hauteur de l'aperçu, en pixels (la carte et l'image avant elle : rien ne saute quand l'adresse arrive). */
const HAUT_APERCU = 172
const zoneDe = (p: { lat: number; lon: number }, rayon: number) => ({
  type: 'FeatureCollection' as const,
  features: [{ type: 'Feature' as const, properties: {}, geometry: { type: 'Polygon' as const, coordinates: [cercle(p, rayon)] } }],
})

/** Le lieu en haut de sa fiche. Sans adresse : son image, grande, et son nom. L'adresse trouvée : la carte, centrée sur
 *  lui, avec sa zone (le disque suit la taille choisie) ; son image et son nom au milieu, comme sur la carte de
 *  « Où sont mes proches ? ». La carte ne se touche pas : c'est un aperçu (MapLibre n'est chargé qu'à la première adresse). */
function ApercuLieu({ nom, point, rayon }: { nom: string; point: { lat: number; lon: number } | null; rayon: number }) {
  const boite = useRef<HTMLDivElement>(null)
  const carte = useRef<CarteML | null>(null)
  const [chargee, setChargee] = useState(false)
  // les dernières valeurs, pour la carte qui arrive après coup
  const vu = useRef({ point, rayon })
  vu.current = { point, rayon }
  const trouve = !!point

  useEffect(() => {
    if (!trouve || carte.current) return
    let fini = false
    void (async () => {
      try {
        const maplibre = await chargerMapLibre()
        const p = vu.current.point
        if (fini || !boite.current || !p) return
        const c = new maplibre.Map({
          container: boite.current,
          style: urlStyleCarte(),
          center: [p.lon, p.lat],
          zoom: zoomPourRayon(vu.current.rayon, p.lat, HAUT_APERCU),
          interactive: false,
          attributionControl: { compact: true },
        })
        c.on('error', () => undefined)
        // les crédits sous leur « i », toujours
        creditsReplies(c)
        c.once('load', () => {
          if (fini) return
          try {
            const q = vu.current.point ?? p
            c.addSource('zone', { type: 'geojson', data: zoneDe(q, vu.current.rayon) })
            c.addLayer({ id: 'zone-fond', type: 'fill', source: 'zone', paint: { 'fill-color': '#7050D5', 'fill-opacity': 0.12 } })
            c.addLayer({ id: 'zone-bord', type: 'line', source: 'zone', paint: { 'line-color': '#7050D5', 'line-opacity': 0.55, 'line-width': 1.6 } })
          } catch {
            /* sans zone : l'image du lieu suffit */
          }
          setChargee(true)
        })
        carte.current = c
      } catch {
        /* pas de carte (hors ligne) : l'image et le nom restent */
      }
    })()
    return () => {
      fini = true
    }
  }, [trouve])
  useEffect(
    () => () => {
      carte.current?.remove()
      carte.current = null
    },
    [],
  )
  // une autre adresse, une autre taille : la carte y glisse, la zone suit
  useEffect(() => {
    const c = carte.current
    if (!c || !point) return
    c.easeTo({ center: [point.lon, point.lat], zoom: zoomPourRayon(rayon, point.lat, HAUT_APERCU), duration: 650 })
    ;(c.getSource('zone') as GeoJSONSource | undefined)?.setData(zoneDe(point, rayon))
  }, [point?.lat, point?.lon, rayon, chargee]) // eslint-disable-line react-hooks/exhaustive-deps

  const montre = trouve && chargee
  return (
    <div className="carte-apercu relative overflow-hidden rounded-[22px] bg-[#F4F0EA] ring-1 ring-inset ring-encre/6" style={{ height: HAUT_APERCU }}>
      {/* sans carte encore : un papier pointillé, comme une carte à venir */}
      <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(rgba(112, 80, 213, 0.16) 1.2px, transparent 1.4px)', backgroundSize: '15px 15px' }} aria-hidden="true" />
      <div ref={boite} className={`absolute inset-0 transition-opacity duration-500 ${montre ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" />
      {trouve ? (
        // le lieu, au milieu de sa zone : son image et son nom
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="rounded-full bg-white p-[3px] shadow-[0_4px_14px_rgba(29,26,43,0.28)]">
            <PastilleEndroit nom={nom || 'autre'} size={38} vivante />
          </span>
          <span className="mt-1.5 max-w-[220px] truncate rounded-full bg-white/95 px-2.5 py-[3px] text-note font-bold text-encre shadow-[0_2px_8px_-1px_rgba(29,26,43,0.22)]">{nom || 'Nouveau lieu'}</span>
        </div>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          {/* sans nom : la pastille respire doucement ; nommé, elle change d'image d'un pop et le nom s'écrit ici */}
          <span className={`flex ${nom ? '' : 'pastille-attend'}`}><PastilleEndroit nom={nom || 'autre'} size={60} vivante /></span>
          <p key={nom ? 'nomme' : 'vide'} className={`mt-2 max-w-full truncate text-titre3 text-encre ${nom ? 'anim-pop' : ''}`}>{nom || 'Un lieu à nommer'}</p>
          <p className="text-note text-brume">Choisis son adresse pour le voir sur la carte</p>
        </div>
      )}
    </div>
  )
}
