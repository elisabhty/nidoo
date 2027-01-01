-- Le début et la fin sont deux activités. Les anciens câlins restent lisibles.
alter table public.nuit_reveils
  drop constraint nuit_reveils_kind_check,
  add constraint nuit_reveils_kind_check
    check (kind in ('tetee', 'biberon', 'couche', 'calin', 'rendormi', 'reveil')),
  add column commentaire text check (char_length(commentaire) <= 500),
  add column ml smallint check (ml is null or (kind = 'biberon' and ml between 1 and 9999));
