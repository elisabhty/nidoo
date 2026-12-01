-- Les numéros des proches (Elisa, 1ᵉʳ déc. : « mettre le numéro là où il y aurait besoin ») : chacun donne le sien
-- (Famille › Réglages › Mon numéro) ; la famille l'appelle ou lui écrit depuis sa fiche et depuis la carte. Seule la
-- famille le voit (members_select). Chacun ne change que le sien (members_update : user_id = auth.uid()).
-- Ceux de nos lieux (la crèche, l'école) sont dans endroits.telephone (20261126013000_endroits.sql).
alter table public.members add column if not exists telephone text
  check (telephone is null or telephone ~ '^\+?[0-9]{2,15}$');

-- les colonnes qu'on peut changer sont listées une par une : celle-ci en plus
grant update (telephone) on public.members to authenticated;
