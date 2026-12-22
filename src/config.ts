// Clés publiques Supabase (la clé « publishable » est faite pour être embarquée dans l'app).
// Tant qu'elles sont vides, NIDOO tourne en mode démo : tout reste sur l'appareil.
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? ''
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_KEY ?? ''

// « Continuer avec Google » : l'identifiant public du client iOS (Google Cloud › Clients, « …apps.googleusercontent.com »).
// Vide : le bouton dit que la connexion n'est pas encore activée.
export const GOOGLE_CLIENT_IOS: string = ''
// « Passer pour le test », sous les boutons Apple et Google de l'arrivée (Elisa, 22 déc.). À mettre à false pour
// l'App Store : une simple mise en ligne du site suffit, sans nouveau build.
export const PASSER_POUR_LE_TEST: boolean = true

// Adresse publique utilisée dans les liens d'invitation (utile depuis l'app iOS).
export const PUBLIC_URL = 'https://elisabhty.github.io/nidoo/'
