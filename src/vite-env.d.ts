/// <reference types="vite/client" />

/** La version de l'appli web (l'heure du commit, 20261121104430) et son commit : voir vite.config.ts. */
declare const __NIDOO_VERSION__: number
declare const __NIDOO_COMMIT__: string
/** L'empreinte de ce que Siri lit pour comprendre (siri/cerveau.js). */
declare const __NIDOO_CERVEAU__: string

// pdf.js, sa version pour les navigateurs plus anciens (iOS 15)
declare module 'pdfjs-dist/legacy/build/pdf.min.js' {
  export * from 'pdfjs-dist'
}
