-- NIDOO — les envies d'un enfant sans téléphone : toute la maison peut en ajouter (Elisa, 14 déc. : « oui, si c'est le
-- père aussi : que tout le monde voie la liste et ajoute »).
-- Avant : seul le proche qui avait créé le profil de l'enfant (managed_by) pouvait ajouter, modifier ou retirer ses
-- envies ; l'autre parent ne le pouvait pas. Maintenant : tout membre connecté de la même maison. La liste de quelqu'un
-- qui a son propre compte reste la sienne, et lire les listes ne change pas (toute la maison, déjà).
alter policy gifts_add on public.gift_wishes with check (
  private.is_member(family_id) and exists (
    select 1 from public.members m where m.id = owner_id and m.family_id = gift_wishes.family_id
      and (m.id = private.my_member(m.family_id) or m.user_id is null)
  )
);
alter policy gifts_edit on public.gift_wishes using (
  private.is_member(family_id) and exists (select 1 from public.members m where m.id = owner_id and m.family_id = gift_wishes.family_id
    and (m.id = private.my_member(m.family_id) or m.user_id is null))
) with check (
  private.is_member(family_id) and exists (select 1 from public.members m where m.id = owner_id and m.family_id = gift_wishes.family_id
    and (m.id = private.my_member(m.family_id) or m.user_id is null))
);
alter policy gifts_remove on public.gift_wishes using (
  private.is_member(family_id) and exists (select 1 from public.members m where m.id = owner_id and m.family_id = gift_wishes.family_id
    and (m.id = private.my_member(m.family_id) or m.user_id is null))
);
