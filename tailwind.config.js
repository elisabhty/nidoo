/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Couleurs système façon iOS, teintées aux couleurs de NIDOO
        fond: '#F2F1F8', // fond groupé : un rien plus gris que le blanc des cartes, pour qu'elles se détachent (Elisa, 25 novembre)
        carte: '#FFFFFF',
        encre: '#1D1A2B', // label
        brume: 'rgba(52, 48, 74, 0.84)', // label secondaire, plus foncé (réunion UX du 29 novembre : 7:1 sur blanc)
        pale: 'rgba(60, 56, 82, 0.62)', // label tertiaire : chevrons, textes indicatifs des champs, ce qui est fait ou passé
        // (un texte à lire — heures, « Facultatif », mentions — prend « brume » : 4,5:1 au moins, revue façon Apple, 27 novembre)
        trait: 'rgba(60, 56, 82, 0.14)', // séparateur
        remplissage: 'rgba(118, 112, 148, 0.12)', // fill
        doux: '#F4F2F9', // le fond d'un champ ou d'une puce posés sur une carte blanche (sans trait)
        teinte: { DEFAULT: '#7050D5', doux: '#EEE8FC', fonce: '#6646CC' },
        // « fonce » sert surtout au texte et aux icônes : assez sombre pour 4,5:1 sur blanc, sur le fond et sur « doux »
        peche: { DEFAULT: '#F58B5C', doux: '#FFEDE2', fonce: '#C2410C' },
        rouge: '#D70015', // le rouge « contraste élevé » d'Apple : lisible en texte, même sur le fond gris (4,8:1), et sous un texte blanc
        vert: { DEFAULT: '#34C759', fonce: '#15803D' }, // le vert vif pour les interrupteurs ; « fonce » pour le texte
        or: '#F5B63B',
      },
      fontFamily: {
        // Nunito partout : des lettres arrondies, comme la maison et le panda (titres 800, textes 400, boutons 700).
        sans: ['"Nunito Variable"', 'Nunito', 'ui-rounded', '-apple-system', 'system-ui', 'sans-serif'],
        rond: ['"Nunito Variable"', 'Nunito', 'ui-rounded', '-apple-system', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Échelle typographique iOS (Dynamic Type, taille par défaut), en variables : « Grand texte » (Famille ›
        // Réglages) les agrandit toutes d'un coup (réunion UX du 29 novembre : lisible par les grands-parents)
        grand: ['var(--t-grand)', { lineHeight: 'var(--l-grand)', letterSpacing: '-0.6px', fontWeight: '800' }],
        titre1: ['var(--t-titre1)', { lineHeight: 'var(--l-titre1)', letterSpacing: '-0.3px', fontWeight: '800' }],
        titre2: ['var(--t-titre2)', { lineHeight: 'var(--l-titre2)', letterSpacing: '-0.2px', fontWeight: '800' }],
        titre3: ['var(--t-titre3)', { lineHeight: 'var(--l-titre3)', letterSpacing: '-0.1px', fontWeight: '700' }],
        corps: ['var(--t-corps)', { lineHeight: 'var(--l-corps)', letterSpacing: '-0.2px' }],
        appel: ['var(--t-appel)', { lineHeight: 'var(--l-appel)', letterSpacing: '-0.15px' }],
        sous: ['var(--t-sous)', { lineHeight: 'var(--l-sous)', letterSpacing: '-0.1px' }],
        note: ['var(--t-note)', { lineHeight: 'var(--l-note)' }],
        legende: ['var(--t-legende)', { lineHeight: 'var(--l-legende)' }],
        mini: ['var(--t-mini)', { lineHeight: 'var(--l-mini)', letterSpacing: '0.02px' }],
      },
      borderRadius: { groupe: '22px', feuille: '34px' },
      boxShadow: {
        carte: '0 1px 2px rgba(29, 26, 43, 0.04), 0 6px 20px -8px rgba(29, 26, 43, 0.10)',
        verre: '0 8px 32px -6px rgba(29, 26, 43, 0.18), inset 0 0 0 0.5px rgba(255, 255, 255, 0.7)',
        flottant: '0 10px 30px -8px rgba(102, 70, 204, 0.45)',
      },
    },
  },
  plugins: [],
}
