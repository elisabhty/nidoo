// Toujours la dernière version : Safari (et l'appli posée sur l'écran d'accueil) garde parfois l'ancienne page
// en mémoire. Au lancement seulement, on regarde quelle version est en ligne ; si elle a changé, on recharge
// (une seule fois par version, jamais en boucle). Jamais au retour dans l'appli (Elisa, 27 déc. : « quand on
// revient sur l'application ça clignote ») : un soir de mises en ligne, chaque retour rechargeait la page.

const fichier = (s: string) => s.match(/index-[A-Za-z0-9_-]+\.js/)?.[0] ?? null

export function surveillerMiseAJour() {
  // dans l'appli iPhone (Capacitor), la page est dans l'appli elle-même : rien à faire
  if (!/^https?:$/.test(location.protocol) || /^(localhost|127\.|\[::1\])/.test(location.hostname)) return
  const actuel = fichier([...document.scripts].map((s) => s.src).find((s) => fichier(s)) ?? '')
  if (!actuel) return

  // l'adresse de rechargement (…?maj=…) ne reste pas dans la barre d'adresse
  const u = new URL(location.href)
  if (u.searchParams.has('maj')) {
    u.searchParams.delete('maj')
    history.replaceState(history.state, '', u.pathname + u.search + u.hash)
  }

  // Un premier geste suffit pour reporter la mise à jour au prochain lancement,
  // même si le champ a déjà perdu le focus au moment où le réseau répond.
  let utilisee = false
  const toucher = () => { utilisee = true }
  const gestes = ['pointerdown', 'keydown', 'input', 'pagehide']
  for (const type of gestes) window.addEventListener(type, toucher, true)
  const terminer = () => {
    for (const type of gestes) window.removeEventListener(type, toucher, true)
  }
  const libre = () => !utilisee && document.visibilityState === 'visible' &&
    !document.activeElement?.matches('input, textarea, [contenteditable="true"]')
  const verifier = async () => {
    let programme = false
    try {
      if (!libre()) return
      const r = await fetch(`./index.html?v=${Date.now()}`, { cache: 'no-store' })
      if (!r.ok) return
      const enLigne = fichier(await r.text())
      if (!enLigne || enLigne === actuel || !libre()) return
      const cle = 'nidoo.maj'
      if (sessionStorage.getItem(cle) === enLigne) return // déjà rechargé pour cette version
      const neuf = new URL(location.href)
      neuf.searchParams.set('maj', enLigne.slice(6, 14))
      // pas de page blanche : l'écran d'attente (le même que celui d'index.html) recouvre l'appli en fondu,
      // puis la nouvelle version démarre dessus
      const voile = document.createElement('div')
      const nuit = 'nuit' in document.documentElement.dataset
      voile.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:${nuit ? 'linear-gradient(#2a1a6b,#38258a)' : '#f8f7fc'};opacity:0;transition:opacity .18s ease-out`
      voile.innerHTML = '<img src="./panda.webp" alt="" width="120" height="120" style="border-radius:28px;box-shadow:0 24px 50px -18px rgba(102,70,204,.55)">'
      document.body.appendChild(voile)
      requestAnimationFrame(() => (voile.style.opacity = '1'))
      window.setTimeout(() => {
        terminer()
        if (!libre()) return voile.remove()
        try {
          sessionStorage.setItem(cle, enLigne)
          location.replace(neuf.toString())
        } catch { voile.remove() }
      }, 220)
      programme = true
    } catch {
      /* hors ligne : on réessaiera au prochain lancement */
    } finally {
      if (!programme) terminer()
    }
  }
  // au lancement seulement : ni au retour dans l'appli, ni en cours d'utilisation (ça clignotait, Elisa 27 déc.)
  window.setTimeout(verifier, 1200)
}
