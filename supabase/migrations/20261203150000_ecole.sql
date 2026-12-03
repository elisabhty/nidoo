-- « École » remplace « Événement » dans la fiche « Nouvel événement » (Elisa, 3 déc.). Les événements déjà rangés en
-- « événement » le restent ; la base accepte maintenant « ecole ». Tant que cette migration n'est pas passée, l'appli
-- range un événement d'école en « événement » (supabaseBackend : refusCategorie).
alter table public.events drop constraint if exists events_kind_check;
alter table public.events add constraint events_kind_check
  check (kind in ('anniversaire', 'rdv', 'activite', 'repas', 'sortie', 'vacances', 'evenement', 'ecole', 'autre'));
