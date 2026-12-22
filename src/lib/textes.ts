// Les textes de l'arrivée dans l'appli (rejoindre, créer une maison, inviter), au même endroit
// pour les relire et les ajuster facilement. Les longueurs sont pensées pour un iPhone.

export const ONBOARDING = {
  join: {
    title: 'Rejoindre ma famille',
    description: 'Entre les 6 lettres ou chiffres envoyés par un proche.',
    field_label: 'Code d’invitation',
    submit: 'Ouvrir l’invitation',
    helper: 'Tu peux aussi coller tout le message reçu : le code se lit tout seul.',
    expired_code: 'Cette invitation a plus de 7 jours : son code ne marche plus. Demande-en une nouvelle à ton proche.',
    paste_empty: 'Pas de code dans ce que tu as copié. Copie le message ou le lien reçu, puis réessaie.',
    empty_code: 'Entre ton code pour continuer.',
    incomplete_code: 'Le code doit contenir 6 caractères.',
    invalid_code: 'Code introuvable. Vérifie-le ou demande un nouveau code à ton proche.',
    network_error: 'Impossible de vérifier le code pour le moment. Réessaie.',
    loading: 'Vérification…',
  },
  create: {
    field_label: 'Nom de la maison',
    placeholder: 'Ex. Notre petit cocon',
    submit: 'Créer la maison',
    name_too_long: 'Le nom ne peut pas dépasser 40 caractères.',
    create_error: 'La maison n’a pas pu être créée. Réessaie.',
    loading: 'Création…',
  },
  invite: {
    code_validite: 'Code valable 7 jours.',
    enter: 'Découvrir ma maison',
  },
} as const
