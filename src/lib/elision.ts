// « Au tour d'Olivier », « l'emploi du temps d'Enzo », « ce qu'Inès a répondu » (les 20 familles, 22 déc.) : l'appli
// écrivait « de Olivier » presque partout. Sans dépendance : les règles de lib/ s'en servent dans leurs tests.

/** Le mot commence-t-il par un son de voyelle ? Olivier, Élise, Yves, Hugo ; pas Yassine, Yann, Hafsa. */
const voyelle = (nom: string) => /^(?:[aeiouàâäéèêëîïôöûüœæ]|h[eéèêiîoôuy]|y[^aeiouéè])/i.test(nom.trim())
/** « d’Olivier », « de Papa » */
export const elideDe = (nom: string) => (/^un proche$/i.test(nom.trim()) ? 'd’un proche' : voyelle(nom) ? `d’${nom}` : `de ${nom}`)
/** « qu’Olivier », « que Papa » */
export const elideQue = (nom: string) => (voyelle(nom) ? `qu’${nom}` : `que ${nom}`)

/** La place d'un prénom sous une tête : un mot de plus de 8 lettres (« Clémentine », « Barthélemy ») prend la largeur qu'il lui
 *  faut au lieu de se couper au milieu ; « Jean-Baptiste » passe à la ligne après son trait d'union. */
export const placePrenom = (nom: string, court: string, long: string) => (nom.split(/[\s-]/).some((mot) => mot.length > 8) ? long : court)
