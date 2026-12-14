-- NIDOO — À quel message répond une réponse (Elisa, 14 décembre : « Comment savoir à qui je réponds, tout est sur la
-- même hiérarchie »).
-- Les réponses gardent un seul étage (reply_to désigne toujours le commentaire qui porte le fil) : c'est ce qui les
-- range. La colonne « vise » dit en plus à quel message précis du fil on a répondu, pour le citer au-dessus de la
-- réponse, comme dans une messagerie. Vide : on a répondu au commentaire qui porte le fil.
-- Un ajout seulement : rien n'est modifié dans ce qui existe. Le message visé supprimé : la citation part, la réponse reste.

alter table public.moments add column if not exists vise uuid references public.moments (id) on delete set null;

-- le message visé est dans le même fil (le commentaire de tête ou une de ses réponses), dans la même maison ;
-- sinon on l'oublie sans refuser la réponse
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
  if new.vise is not null and (
    new.reply_to is null
    or new.vise = new.reply_to
    or not exists (
      select 1 from public.moments v
      where v.id = new.vise and v.family_id = new.family_id and v.reply_to = new.reply_to
    )
  ) then
    new.vise := null;
  end if;
  return new;
end; $$;

-- retrouver vite les réponses qui citent un message (et le « on delete set null »)
create index if not exists moments_vise_idx on public.moments (vise) where vise is not null;
