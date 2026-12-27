// Les photos du jour, dans la carte du défi (Elisa, 25 déc. : « toutes les photos seront dans la carte, mais pas forcément
// publiées dans le fil […] on peut passer d'une photo à l'autre, qu'elle soit jolie, on voit les cœurs, les gens qui ont aimé,
// mais on peut aussi aimer »). Des tirages, comme sur le widget « Photos et dessins » : on glisse de l'un à l'autre.
import { Heart, Pencil } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { elideDe } from '../lib/elision'
import { tap } from '../lib/haptic'
import { noms, origine, verbe } from '../lib/photosDuJour'
import { reaction } from '../lib/reactions'
import { useHome } from '../lib/store'
import type { Moment } from '../lib/types'
import { Ago, ago } from '../lib/util'
import { PhotoEnGrand } from './photoEnGrand'
import { QuiAReagi, ReactionImg, useReagir } from './reactions'
import { Avatar } from './ui'

/** Entre un portrait et un paysage : au-delà, la photo est un peu rognée, et se voit entière en grand. */
const forme = (r: number) => Math.max(0.74, Math.min(1.34, r || 1))

export function PhotosDuJour({ photos, depart, onRepondre }: { photos: Moment[]; depart?: string; /** répondre à celui qui l'a prise */ onRepondre?: (to: string) => void }) {
  const { state } = useHome()
  const { me, members, reactions } = state
  const [ici, setIci] = useState(() => Math.max(0, photos.findIndex((m) => m.id === depart)))
  const [formes, setFormes] = useState<Record<string, number>>({})
  const [plein, setPlein] = useState(false)
  const [qui, setQui] = useState(false)
  const rail = useRef<HTMLDivElement>(null)
  const reagir = useReagir()
  const i = Math.min(ici, photos.length - 1)
  const photo = photos[i]
  const allerA = (k: number, doux = true) => {
    const r = rail.current, c = r?.children[k] as HTMLElement | undefined
    if (r && c) r.scrollTo({ left: c.offsetLeft - (r.clientWidth - c.offsetWidth) / 2, behavior: doux ? 'smooth' : 'instant' })
  }
  // on ouvre sur la photo touchée (depuis le widget), sans glisser jusqu'à elle
  useLayoutEffect(() => allerA(ici, false), []) // eslint-disable-line react-hooks/exhaustive-deps
  // une photo arrive pendant qu'on regarde : on reste sur la même
  const vue = useRef(photo?.id)
  useEffect(() => {
    const k = photos.findIndex((m) => m.id === vue.current)
    if (k >= 0 && k !== i) allerA(k, false)
  }, [photos.map((m) => m.id).join()]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!photo) return null

  const nom = (id: string) => (id === me.id ? 'Toi' : members.find((m) => m.id === id)?.display_name ?? 'Un proche')
  const rs = reactions.filter((r) => r.moment_id === photo.id && reaction(r.emoji)).sort((a, b) => Number(b.member_id === me.id) - Number(a.member_id === me.id))

  return (
    <section aria-label="Les photos du jour" className="-mx-5">
      <div
        ref={rail}
        className="jour-rail no-bar"
        data-seule={photos.length === 1 || undefined}
        onScroll={(e) => {
          const r = e.currentTarget, milieu = r.scrollLeft + r.clientWidth / 2
          let k = 0, d = Infinity
          for (const [j, c] of [...r.children].entries()) {
            const x = Math.abs((c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth / 2 - milieu)
            if (x < d) { d = x; k = j }
          }
          vue.current = photos[k]?.id
          setIci(k)
        }}
      >
        {photos.map((m, k) => {
          const auteur = members.find((x) => x.id === m.member_id)
          const ma = reactions.find((r) => r.moment_id === m.id && r.member_id === me.id)?.emoji
          const mienne = reaction(ma)
          const n = reactions.filter((r) => r.moment_id === m.id && reaction(r.emoji)).length
          const mienneAussi = m.member_id === me.id
          const mot = m.body?.trim() || origine(m)
          return (
            <article key={m.id} className="jour-tirage" data-ici={k === i || undefined} aria-label={mienneAussi ? 'Ta photo' : `La photo ${elideDe(nom(m.member_id))}`} style={{ ['--forme' as string]: forme(formes[m.id] ?? 1) }}>
              <button type="button" className="jour-image" onClick={() => { tap(); if (k === i) setPlein(true); else allerA(k) }} aria-label={k === i ? 'Voir la photo en grand' : `Aller à la photo ${elideDe(nom(m.member_id))}`}>
                <img
                  src={m.image_url!} alt="" draggable={false}
                  onLoad={(e) => { const im = e.currentTarget, r = im.naturalWidth / im.naturalHeight; if (r && formes[m.id] !== r) setFormes((x) => ({ ...x, [m.id]: r })) }}
                />
              </button>
              <div className="flex items-center gap-2 px-0.5 pt-2">
                {auteur && <Avatar m={auteur} size={34} />}
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sous font-extrabold text-encre">{mienneAussi ? 'Toi' : nom(m.member_id)}</span>
                  <span className="block truncate text-note text-brume">{mot ? `${mot} · ${ago(m.created_at).replace('il y a ', '')}` : Ago(m.created_at)}</span>
                </span>
                {/* mon cœur, ou ma réaction si j'en avais mis une autre dans le fil ; sur la mienne, seulement ceux des autres */}
                {mienneAussi ? n > 0 && (
                  <span className="flex h-11 items-center gap-1 rounded-full bg-[#FFE9F0] px-3 text-sous font-extrabold text-[#B52656]"><Heart size={18} strokeWidth={2.6} fill="currentColor" aria-hidden="true" /> {n}</span>
                ) : (
                  <button type="button" onClick={() => reagir(m, ma ? null : 'coeur')} aria-pressed={!!ma} aria-label={ma ? 'Retirer mon cœur' : 'Aimer la photo'} className="jour-coeur presse" data-plein={ma === 'coeur' || undefined}>
                    <span key={ma ?? 'non'} className={`flex ${ma ? 'coeur-touche' : ''}`}>
                      {mienne && ma !== 'coeur' ? <ReactionImg r={mienne} size={26} /> : <Heart size={22} strokeWidth={2.6} fill={ma ? 'currentColor' : 'none'} />}
                    </span>
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {/* qui a aimé : la place est gardée, rien ne saute d'une photo à l'autre (personne encore, sur aucune : pas de vide) */}
      <div className={`flex items-center justify-center px-4 ${photos.some((m) => reactions.some((r) => r.moment_id === m.id && reaction(r.emoji))) ? 'min-h-11' : 'min-h-2.5'}`}>
        {rs.length > 0 && (
          <button type="button" key={photo.id} onClick={() => (tap(), setQui(true))} className="presse anim-fondu flex min-h-11 min-w-0 items-center gap-2 rounded-full px-2">
            <span className="flex shrink-0 -space-x-2">
              {rs.slice(0, 3).map((r) => {
                const m = members.find((x) => x.id === r.member_id)
                return m ? <span key={r.member_id} className="flex rounded-full ring-2 ring-white"><Avatar m={m} size={24} /></span> : null
              })}
            </span>
            <span className="truncate text-note font-semibold text-encre/80">{noms(rs.map((r) => nom(r.member_id)))} {verbe(rs, me.id)}</span>
          </button>
        )}
      </div>
      {/* lui répondre, comme pour une attention (Elisa, 27 déc. : « la page de réponse à la personne ») ; sur la mienne, sa place reste */}
      {onRepondre && photos.some((m) => m.member_id !== me.id) && (
        <div className="flex min-h-11 items-center justify-center px-4 pb-2.5">
          {photo.member_id !== me.id && (
            <button type="button" key={photo.member_id} onClick={() => (tap(), onRepondre(photo.member_id))} className="presse anim-fondu flex min-h-11 min-w-0 items-center gap-2 rounded-full bg-teinte-doux px-5 text-sous font-bold text-teinte-fonce">
              <Pencil size={16} strokeWidth={2.5} className="shrink-0" aria-hidden="true" /> <span className="truncate">Répondre à {nom(photo.member_id)}</span>
            </button>
          )}
        </div>
      )}
      {photos.length > 1 && (
        <div className="flex justify-center gap-1.5 pb-1" role="img" aria-label={`Photo ${i + 1} sur ${photos.length}`}>
          {photos.map((m, k) => <span key={m.id} className={`h-1.5 rounded-full transition-all duration-200 ${k === i ? 'w-5 bg-teinte' : 'w-1.5 bg-teinte/25'}`} />)}
        </div>
      )}
      {plein && <PhotoEnGrand urls={photos.map((m) => m.image_url!)} depart={i} onClose={() => setPlein(false)} />}
      {qui && <QuiAReagi momentId={photo.id} onClose={() => setQui(false)} />}
    </section>
  )
}
