-- NIDOO — Modifier son commentaire (Elisa, 2 décembre : un menu « ··· » sur chaque commentaire, avec « Modifier » et
-- « Supprimer »). Seul son auteur change le texte d'un commentaire ou d'une réponse : pas une publication, pas le
-- commentaire d'un autre (même pour la personne qui a créé la maison). La date de la modification est gardée, pour
-- écrire « modifié » sous le commentaire. Rien d'autre ne change (ni sa place, ni ses réponses, ni ses j'aime).

alter table public.moments add column if not exists modifie_le timestamptz;

create or replace function public.commentaire_modifier(p_id uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  t text := btrim(coalesce(p_body, ''));
  n integer;
begin
  if char_length(t) not between 1 and 1000 then raise exception 'COMMENTAIRE_VIDE'; end if;
  update public.moments m
  set body = t, modifie_le = now()
  where m.id = p_id
    and m.reply_to is not null
    and m.member_id = private.my_member(m.family_id);
  get diagnostics n = row_count;
  if n = 0 then raise exception 'MODIFICATION_REFUSEE'; end if;
end;
$$;

revoke all on function public.commentaire_modifier(uuid, text) from public, anon;
grant execute on function public.commentaire_modifier(uuid, text) to authenticated;
