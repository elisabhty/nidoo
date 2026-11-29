-- NIDOO — Répondre à un commentaire (Elisa, 29 novembre : « pouvoir répondre aux commentaires également »).
-- Une réponse est un moment dont reply_to désigne un commentaire ; un seul étage, comme Instagram ou Facebook :
-- on répond à une publication, ou à un commentaire d'une publication, jamais à une réponse. Le tout dans la même maison.
-- Supprimer un commentaire supprime ses réponses (la clé étrangère est déjà en cascade).

create or replace function private.verifier_commentaire() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.reply_to is not null and not exists (
    select 1
    from public.moments p
    left join public.moments pp on pp.id = p.reply_to
    where p.id = new.reply_to
      and p.family_id = new.family_id
      and (p.reply_to is null or (pp.reply_to is null and pp.family_id = new.family_id))
  ) then
    raise exception 'COMMENTAIRE_INVALIDE';
  end if;
  return new;
end; $$;
