import './lib/veille'
import { StrictMode, useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { Filet } from './components/filet'
import './index.css'
import './touches.css'
import { StoreProvider, useStore } from './lib/store'
import { surveillerMiseAJour } from './lib/miseAJour'
import { preparerClavier } from './lib/useKeyboardViewport'
import { installerAuLancement } from './lib/majDistance'
import { appliquerConfort } from './lib/confort'
import { installerHaptiques } from './lib/haptic'
import { installerSonsNatifs } from './lib/sons'
import { pont, pontSait } from './lib/pont'
import { suivreLaBandeDuHaut } from './lib/bandeDuHaut'
import { installerCurseurAuBout } from './lib/curseur'
import { animerLesApparitions } from './lib/apparitions'
import { suivreLesDeplis } from './lib/suivreDepli'
import { aiderLesVieuxIphone } from './lib/vieilIphone'
import { ouvrirAtelier } from './lib/atelier'

aiderLesVieuxIphone()
import { preparerLangue, suivre } from './langues'
import './langues/comprendre'
import { languesDuTelephone, suivreLaLangue } from './lib/langueIphone'

surveillerMiseAJour()
preparerClavier()
appliquerConfort()
if (pontSait('sonCourt')) installerSonsNatifs((o) => pont!.sonCourt(o))
installerHaptiques()
suivreLaBandeDuHaut()
installerCurseurAuBout()
animerLesApparitions()
suivreLesDeplis()
ouvrirAtelier()

// Dans les réglages, on reconstruit les pages traduites. À l'accueil on garde le même
// lecteur vidéo (image, pause et son) et on renouvelle uniquement les mots.
function DansSaLangue() {
  const dansLaMaison = !!useStore().state
  const [cle, reconstruire] = useState(0)
  useLayoutEffect(() => {
    if (dansLaMaison) return suivre(() => reconstruire(n => n + 1))
  }, [dansLaMaison])
  return <App key={cle} />
}

let affichee = false
const afficher = () => {
  if (affichee) return
  affichee = true
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <StoreProvider>
        <Filet><DansSaLangue /></Filet>
      </StoreProvider>
    </StrictMode>,
  )
}

// Dans l'appli iPhone, une version plus récente déjà téléchargée s'installe avant tout affichage (la page est remplacée,
// sous l'écran d'attente) ; si elle n'a pas pu l'être, l'appli démarre normalement (src/lib/majDistance.ts).
const langueLue = preparerLangue(languesDuTelephone).then(suivreLaLangue)
installerAuLancement().then((remplacee) => langueLue.then(() => remplacee)).then(
  (remplacee) => (remplacee ? window.setTimeout(afficher, 5000) : afficher()),
  afficher,
)
