-- Les petites habitudes de chacun (Elisa, 25 déc.) : le coucher, le doudou, ce qui l'apaise… Pas une information de santé :
-- toute la maison les voit. Écrites par soi-même, ou, pour un proche sans téléphone, par qui s'en occupe ou un responsable
-- (private.gere_allergies : la même règle que « En cas d'urgence »). Le contenu est décrit dans src/lib/habitudes.ts.
create table public.habitudes (
  member_id uuid primary key references public.members(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  liste jsonb not null check (jsonb_typeof(liste) = 'array' and jsonb_array_length(liste) between 1 and 8 and pg_column_size(liste) < 6000),
  par uuid references public.members(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index habitudes_famille on public.habitudes(family_id);
create index habitudes_par on public.habitudes(par);
alter table public.habitudes enable row level security;
revoke all on public.habitudes from public, anon, authenticated;

create function public.lire_habitudes(p_family uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if private.my_member(p_family) is null then raise exception 'PAS_MEMBRE'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('membre', h.member_id, 'liste', h.liste, 'maj_le', h.updated_at)) from public.habitudes h where h.family_id = p_family), '[]'::jsonb);
end;
$$;

-- Une liste vide : il n'en reste rien.
create function public.garder_habitudes(p_membre uuid, p_liste jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare moi uuid := private.gere_allergies(p_membre); propre jsonb;
begin
  if jsonb_typeof(p_liste) is distinct from 'array' or jsonb_array_length(p_liste) > 8 then raise exception 'HABITUDES_INVALIDES'; end if;
  if exists (select 1 from jsonb_array_elements(p_liste) x where jsonb_typeof(x) <> 'object' or coalesce(x->>'k', '') not in ('coucher', 'matin', 'doudou', 'calme', 'bonheur', 'table', 'embete', 'autre')
    or coalesce(char_length(btrim(x->>'t')), 0) not between 1 and 160)
    or (select count(distinct x->>'k') from jsonb_array_elements(p_liste) x) <> jsonb_array_length(p_liste) then raise exception 'HABITUDES_INVALIDES'; end if;
  if jsonb_array_length(p_liste) = 0 then delete from public.habitudes h where h.member_id = p_membre; return; end if;
  select jsonb_agg(jsonb_build_object('k', x.v->>'k', 't', btrim(x.v->>'t')) order by x.o) into propre from jsonb_array_elements(p_liste) with ordinality x(v, o);
  insert into public.habitudes(member_id, family_id, liste, par) values (p_membre, (select m.family_id from public.members m where m.id = p_membre), propre, moi)
  on conflict (member_id) do update set liste = excluded.liste, par = excluded.par, updated_at = now();
end;
$$;

revoke all on function public.lire_habitudes(uuid), public.garder_habitudes(uuid, jsonb) from public, anon;
grant execute on function public.lire_habitudes(uuid), public.garder_habitudes(uuid, jsonb) to authenticated;
