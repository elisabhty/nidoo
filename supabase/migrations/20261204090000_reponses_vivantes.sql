-- La question du jour vivante (Elisa, 4 déc.) : un cœur sur les réponses de ses proches, et sa propre réponse qu'on
-- peut modifier ou retirer. Tant que cette migration n'est pas passée, l'appli n'affiche ni cœur ni « ··· ».

create table public.answer_hearts (
  answer_id uuid not null references public.daily_answers (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (answer_id, member_id)
);
create index answer_hearts_family_idx on public.answer_hearts (family_id);

alter table public.answer_hearts enable row level security;
grant select, insert, delete on public.answer_hearts to authenticated;

create policy answer_hearts_select on public.answer_hearts for select to authenticated
  using (private.is_member(family_id));
-- un cœur à soi, sur une réponse de sa famille, et pas sur la sienne
create policy answer_hearts_insert on public.answer_hearts for insert to authenticated
  with check (
    member_id = private.my_member(family_id)
    and exists (
      select 1 from public.daily_answers a
      where a.id = answer_id and a.family_id = answer_hearts.family_id and a.member_id <> answer_hearts.member_id
    )
  );
create policy answer_hearts_delete on public.answer_hearts for delete to authenticated
  using (member_id = private.my_member(family_id));

alter publication supabase_realtime add table public.answer_hearts;

-- Modifier sa réponse : le texte et la photo (le chemin reste dans le dossier de la famille, contrainte de 0010)
create function public.reponse_modifier(p_id uuid, p_answer text, p_photo_path text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.daily_answers;
begin
  select * into r from public.daily_answers where id = p_id;
  if r.id is null or r.member_id is distinct from private.my_member(r.family_id) then
    raise exception 'REPONSE_INTROUVABLE';
  end if;
  update public.daily_answers
    set answer = left(coalesce(btrim(p_answer), ''), 140), photo_path = p_photo_path
    where id = p_id;
end; $$;

-- Retirer sa réponse (ses cœurs partent avec elle) ; les étoiles du jour restent acquises, et répondre à nouveau
-- n'en redonne pas (private.award : une fois par jour)
create function public.reponse_supprimer(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.daily_answers;
begin
  select * into r from public.daily_answers where id = p_id;
  if r.id is null or r.member_id is distinct from private.my_member(r.family_id) then
    raise exception 'REPONSE_INTROUVABLE';
  end if;
  delete from public.daily_answers where id = p_id;
end; $$;

revoke execute on function public.reponse_modifier(uuid, text, text), public.reponse_supprimer(uuid) from public, anon;
grant execute on function public.reponse_modifier(uuid, text, text), public.reponse_supprimer(uuid) to authenticated;
