-- NIDOO — qui a testé le resto, qui a fait la sortie (Elisa, 15 déc. : « Testé par Elisa · il y a 2 h », d'accord pour
-- la colonne). La base le note elle-même, au moment où l'adresse passe dans « Déjà testés » : celui ou celle qui l'y a
-- mise. Personne ne l'écrit à la main (pas de droit d'écriture sur la colonne) ; « Y retourner » l'efface.
alter table public.envies_lieux add column fait_par uuid references public.members(id) on delete set null;

create function private.envie_lieu_fait_par() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.fait_at is null then
    new.fait_par := null;
  elsif tg_op = 'INSERT' then
    new.fait_par := private.my_member(new.family_id);
  elsif old.fait_at is null then
    new.fait_par := private.my_member(new.family_id);
  else
    new.fait_par := old.fait_par;
  end if;
  return new;
end $$;
revoke all on function private.envie_lieu_fait_par() from public;

create trigger envies_lieux_fait_par before insert or update of fait_at on public.envies_lieux
  for each row execute function private.envie_lieu_fait_par();
