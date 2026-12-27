// Une animation qui tourne sans fin (une étoile, la neige, une respiration) ne coûte presque rien : le téléphone la joue tout seul. Sauf si
// quelqu'un veut savoir quand elle recommence : à chaque tour, il réveille alors toute la page. React s'abonne à tout, à ça aussi, et sur
// l'accueil il y a plus de soixante de ces petites animations : l'écran se refaisait cinquante fois par seconde, sans que rien n'ait changé
// (mesuré le 27 déc. ; Elisa : « l'appli est lente en général »). Personne ici ne s'en sert : on ne s'y abonne plus.
// À importer avant React.
if (typeof EventTarget !== 'undefined') {
  const abonner = EventTarget.prototype.addEventListener
  EventTarget.prototype.addEventListener = function (this: EventTarget, type: string, ...reste: [EventListenerOrEventListenerObject | null, (boolean | AddEventListenerOptions)?]) {
    if (type !== 'animationiteration') abonner.call(this, type, ...reste)
  }
}
export {}
