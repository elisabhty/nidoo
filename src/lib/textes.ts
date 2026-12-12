// Les textes de l'arrivée dans l'appli (accueil, rejoindre, créer une maison), au même endroit
// pour les relire et les ajuster facilement. Les longueurs sont pensées pour un iPhone.

export const ONBOARDING = {
  home: {
    headline: 'Plus proches,',
    headline_accent: 'même à distance.',
    description: 'Partage tes petits et grands moments, joue avec tes proches et garde le lien au quotidien, où que tu sois.',
    create_cta: 'Créer mon espace familial',
    create_hint: 'Invite tes proches à te rejoindre.',
    join_cta: 'Rejoindre ma famille',
    join_hint: 'Utilise ton code d’invitation.',
    access_hint: 'Sans e-mail, sans mot de passe.',
  },
  join: {
    title: 'Rejoindre ma famille',
    description: 'Entre les 6 lettres ou chiffres envoyés par un proche.',
    field_label: 'Code d’invitation',
    placeholder: 'Ex. ABC123',
    submit: 'Vérifier le code',
    helper: 'Tu peux aussi coller le lien ou le message d’invitation ici.',
    empty_code: 'Entre ton code pour continuer.',
    incomplete_code: 'Le code doit contenir 6 caractères.',
    invalid_code: 'Code introuvable. Vérifie-le ou demande un nouveau code à ton proche.',
    network_error: 'Impossible de vérifier le code pour le moment. Réessaie.',
    loading: 'Vérification…',
  },
  create: {
    title: 'Ta maison',
    description: 'Choisis son nom et son décor. Tu pourras les modifier plus tard.',
    field_label: 'Nom de la maison',
    placeholder: 'Ex. Notre petit cocon',
    decor: 'Décor de la maison',
    submit: 'Créer la maison',
    empty_name: 'Ajoute un nom pour continuer.',
    name_too_long: 'Le nom ne peut pas dépasser 32 caractères.',
    create_error: 'La maison n’a pas pu être créée. Réessaie.',
    loading: 'Création…',
  },
  invite: {
    description: 'Entre dans ta maison ou invite tes proches dès maintenant.',
    code_hint: 'Envoie ce code à tes proches. Tu pourras accepter leurs demandes dans l’onglet Famille.',
    code_validite: 'Code valable 7 jours.',
    share: 'Inviter mes proches',
    enter: 'Découvrir ma maison',
    later: 'Tu pourras aussi les inviter plus tard depuis l’onglet Famille.',
  },
} as const
