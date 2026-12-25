// Les textes de l'arrivée dans l'appli (rejoindre, créer une maison, inviter), au même endroit
// pour les relire et les ajuster facilement. Les longueurs sont pensées pour un iPhone.

export const ONBOARDING = {
  join: {
    title: 'Une invitation pour toi ?',
    description: 'Entre le code à 6 caractères envoyé par ton proche.',
    field_label: 'Code d’invitation',
    submit: 'Ouvrir mon invitation',
    helper: 'Tu peux aussi coller directement le message reçu.',
    expired_title: 'Cette invitation a expiré',
    expired_code: 'Les codes d’invitation sont valables 7 jours. Demande à ton proche de t’en envoyer un nouveau.',
    paste_empty: 'Pas de code dans ce que tu as copié. Copie le message ou le lien reçu, puis réessaie.',
    empty_code: 'Entre ton code pour continuer.',
    incomplete_code: 'Le code doit contenir 6 caractères.',
    invalid_code: 'Oups, ce code ne semble pas fonctionner. Vérifie-le ou demande un nouveau code à ton proche.',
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
