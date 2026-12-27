// « Partager vers Nidoo » : comment envoyer ici un lien vu ailleurs (une recette, une vidéo, un produit). Sur iPhone, NIDOO
// est dans le menu Partager (l'extension NidooPartager ; Elisa, 26 déc. : avant, la page parlait d'Android et d'un raccourci
// à fabriquer). Une appli installée avant n'a pas encore l'extension : on le dit, avec la façon de faire en attendant.
import { Check, Ellipsis, Mail, MessageCircle, Share, StickyNote } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { NATIF_IOS, pont } from '../lib/pont'
import { Sheet } from './ui'

const DEMO = import.meta.env.MODE === 'demo'

/** NIDOO est-il dans le menu Partager de cet iPhone ? null : on ne sait pas encore. */
function useDansLeMenu(): boolean | null {
  const [oui, setOui] = useState<boolean | null>(DEMO ? !new URLSearchParams(location.search).has('coque-avant') : null)
  useEffect(() => {
    if (!DEMO) void pont?.ecouteDirecte().then((r) => setOui(r.partager === true), () => setOui(false))
  }, [])
  return oui
}

const Appli = ({ nom, children, ici = false }: { nom: string; children: ReactNode; ici?: boolean }) => (
  <span className="flex min-w-0 flex-col items-center gap-1.5">
    <span className={`grid aspect-square w-[52px] max-w-full place-items-center overflow-hidden rounded-[14px] ${ici ? 'outline-2 outline-offset-[3px] outline-teinte' : 'bg-doux text-pale'}`}>{children}</span>
    <span className={`max-w-full truncate text-mini ${ici ? 'font-bold text-encre' : 'text-brume'}`}>{nom}</span>
  </span>
)

const Pas = ({ icone, titre, children, dernier = false }: { icone: ReactNode; titre: string; children: ReactNode; dernier?: boolean }) => (
  <li className="flex gap-3 pl-3.5">
    <span className="mt-3 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" aria-hidden="true">{icone}</span>
    <span className={`min-w-0 flex-1 py-3 pr-3.5 ${dernier ? '' : 'border-b border-trait'}`}>
      <span className="block text-corps font-semibold text-encre">{titre}</span>
      <span className="mt-0.5 block text-sous text-brume text-pretty">{children}</span>
    </span>
  </li>
)

const Coller = () => <>copie le lien, puis va dans Organiser, Courses, touche « + » et « Importer une recette ».</>

export function PartagerVersNidooSheet({ onClose }: { onClose: () => void }) {
  const dansLeMenu = useDansLeMenu()
  const iphone = NATIF_IOS || DEMO
  return (
    <Sheet title="Partager vers Nidoo" onClose={onClose}>
      <div className="pb-5">
        <p className="mb-4 text-sous text-brume text-pretty">Une recette, un resto, une sortie ou un cadeau vus ailleurs arrivent ici, sans copier le lien.</p>
        {iphone && dansLeMenu === false ? (
          <div className="groupe px-4 py-3.5 shadow-carte">
            <p className="text-corps font-semibold text-encre">Mets d’abord Nidoo à jour</p>
            <p className="mt-1 text-sous text-brume text-pretty">Avec la nouvelle version, NIDOO est dans le menu Partager de ton iPhone.</p>
            <p className="mt-3 border-t border-trait pt-3 text-sous text-brume text-pretty"><span className="font-semibold text-encre">En attendant : </span><Coller /></p>
          </div>
        ) : iphone ? (
          <>
            {/* le menu Partager de l'iPhone, en petit : on sait ce qu'on cherche */}
            <div className="groupe mb-3 grid grid-cols-5 gap-2.5 px-3 pb-3 pt-4 shadow-carte" role="img" aria-label="Dans la rangée des applis du menu Partager, NIDOO">
              <Appli nom="SMS"><MessageCircle size={24} strokeWidth={2} /></Appli>
              <Appli nom="NIDOO" ici><img src="./icon-192.png" alt="" draggable={false} className="h-full w-full" /></Appli>
              <Appli nom="Mail"><Mail size={24} strokeWidth={2} /></Appli>
              <Appli nom="Notes"><StickyNote size={24} strokeWidth={2} /></Appli>
              <Appli nom="Plus"><Ellipsis size={24} strokeWidth={2.4} /></Appli>
            </div>
            <ol className="groupe shadow-carte">
              <Pas icone={<Share size={18} strokeWidth={2.3} />} titre="Touche Partager">Dans TikTok, Instagram, Safari ou une autre appli.</Pas>
              <Pas icone={<Ellipsis size={19} strokeWidth={2.6} />} titre="Choisis NIDOO">Il n’est pas dans la rangée ? Touche les trois points tout au bout : tu peux l’ajouter pour la prochaine fois.</Pas>
              <Pas icone={<Check size={18} strokeWidth={2.8} />} titre="Garde ce qui te plaît" dernier>Nidoo lit la page et la range au bon endroit : courses, recettes, restos, sorties, wishlist ou agenda.</Pas>
            </ol>
          </>
        ) : (
          <div className="space-y-3">
            <div className="groupe px-4 py-3.5 shadow-carte">
              <p className="text-corps font-semibold text-encre">Sur iPhone</p>
              <p className="mt-1 text-sous text-brume text-pretty">Avec l’appli, NIDOO est dans le menu Partager. Ici, dans le navigateur : <Coller /></p>
            </div>
            <div className="groupe px-4 py-3.5 shadow-carte">
              <p className="text-corps font-semibold text-encre">Sur Android</p>
              <p className="mt-1 text-sous text-brume text-pretty">Installe Nidoo depuis Chrome. Ensuite, dans TikTok, Instagram ou ton navigateur, touche Partager puis NIDOO.</p>
            </div>
          </div>
        )}
      </div>
    </Sheet>
  )
}
