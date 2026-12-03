-- Le potager, petit jeu coopératif de chaque jour (Elisa, 3 déc. : « un arrosage possible par chaque membre », « une
-- raison de revenir chaque jour »). Chacun peut arroser une fois par jour (+1 étoile pour la maison) ; le premier
-- arrosage fait pousser le potager d'un cran, comme avant ; quand tous ceux de la maison qui ont l'appli ont arrosé
-- (au moins deux), il pousse d'un cran de plus.
--
-- L'appli appelle arroser_potager ; tant que cette migration n'est pas passée, elle retombe sur care_item (un seul
-- arrosage par jour pour la maison, comme avant).

create table if not exists public.garden_water (
  family_id uuid not null references public.families (id) on delete cascade,
  -- le jour, à l'heure de Paris (posé par arroser_potager, jamais par l'appli)
  day date not null,
  member_id uuid not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (family_id, day, member_id)
);
alter table public.garden_water enable row level security;
drop policy if exists garden_water_select on public.garden_water;
create policy garden_water_select on public.garden_water for select to authenticated using (private.is_member(family_id));

create or replace function public.arroser_potager(p_family uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare
  mid uuid := private.my_member(p_family);
  today date := (now() at time zone 'Europe/Paris')::date;
  arroseurs int;
  famille int;
begin
  if mid is null then raise exception 'PAS_MEMBRE'; end if;
  if not exists (select 1 from public.house_items h where h.family_id = p_family and h.item_key = 'potager') then raise exception 'PAS_INSTALLE'; end if;
  insert into public.garden_water (family_id, day, member_id) values (p_family, today, mid) on conflict do nothing;
  if not found then raise exception 'DEJA_FAIT'; end if;
  -- le premier arrosage du jour : le soin de la maison (le jardin de l'accueil le voit), et ça pousse
  insert into public.house_care (family_id, item_key, day, member_id) values (p_family, 'potager', today, mid)
  on conflict do nothing;
  if found then
    update public.garden_plots set growth = least(30, growth + 1) where family_id = p_family;
  end if;
  -- toute la famille a arrosé : un cran de plus, une seule fois (au moment où le dernier arrose)
  select count(*) into arroseurs from public.garden_water w where w.family_id = p_family and w.day = today;
  select count(*) into famille from public.members m where m.family_id = p_family and m.user_id is not null;
  if famille >= 2 and arroseurs = famille then
    update public.garden_plots set growth = least(30, growth + 1) where family_id = p_family;
  end if;
  perform private.award(p_family, mid, 'soin:potager', 1);
  return 1;
end;
$$;

revoke execute on function public.arroser_potager(uuid) from public, anon;
grant execute on function public.arroser_potager(uuid) to authenticated;
