-- NIDOO — les listes de cadeaux elles-mêmes (Elisa, 15 déc. : « on ne peut modifier qu'une liste » ; d'accord pour cette
-- table). Avant, une liste n'existait que par ses envies : une liste créée vide disparaissait au prochain lancement, et
-- Noël et Anniversaire ne pouvaient pas être masquées. Une ligne par liste et par personne :
--   - une liste qu'on a créée (« autre:… ») y est gardée, même vide ;
--   - masquee : Noël ou Anniversaire qu'on ne veut plus voir (ses envies restent, on peut la réafficher).
-- Les mêmes règles que les envies : toute la maison lit ; on écrit pour soi ou pour un proche sans téléphone.
create table public.gift_lists (
  family_id uuid not null references public.families(id) on delete cascade,
  owner_id uuid not null references public.members(id) on delete cascade,
  cle text not null check (cle in ('noel','anniversaire','quotidien') or (cle like 'autre:%' and char_length(cle) between 7 and 46)),
  masquee boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (owner_id, cle)
);
create index gift_lists_family on public.gift_lists(family_id);
alter table public.gift_lists enable row level security;
revoke all on public.gift_lists from anon, authenticated;
grant select, insert, delete on public.gift_lists to authenticated;
grant update (masquee) on public.gift_lists to authenticated;

create policy gift_lists_read on public.gift_lists for select to authenticated using (private.is_member(family_id));
create policy gift_lists_add on public.gift_lists for insert to authenticated with check (
  private.is_member(family_id) and exists (select 1 from public.members m where m.id = owner_id and m.family_id = gift_lists.family_id
    and (m.id = private.my_member(m.family_id) or m.user_id is null))
);
create policy gift_lists_edit on public.gift_lists for update to authenticated using (
  private.is_member(family_id) and exists (select 1 from public.members m where m.id = owner_id and m.family_id = gift_lists.family_id
    and (m.id = private.my_member(m.family_id) or m.user_id is null))
) with check (
  private.is_member(family_id) and exists (select 1 from public.members m where m.id = owner_id and m.family_id = gift_lists.family_id
    and (m.id = private.my_member(m.family_id) or m.user_id is null))
);
create policy gift_lists_remove on public.gift_lists for delete to authenticated using (
  private.is_member(family_id) and exists (select 1 from public.members m where m.id = owner_id and m.family_id = gift_lists.family_id
    and (m.id = private.my_member(m.family_id) or m.user_id is null))
);
