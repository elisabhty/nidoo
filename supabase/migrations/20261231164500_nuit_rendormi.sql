-- Les anciens câlins restent lisibles et modifiables dans le journal.
alter table public.nuit_reveils
  drop constraint nuit_reveils_kind_check,
  add constraint nuit_reveils_kind_check
    check (kind in ('tetee', 'biberon', 'couche', 'calin', 'rendormi'));
