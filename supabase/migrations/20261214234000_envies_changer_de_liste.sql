-- Changer l'icône ou le nom d'une liste de cadeaux (Elisa, 14 déc., d'accord pour la règle) : ses envies passent d'une
-- clé de liste à l'autre. La règle des lignes ne change pas (gifts_edit : sa propre liste, ou celle d'un proche sans
-- téléphone) ; la clé reste contrôlée par gift_wishes_occasion_check.
grant update (occasion) on public.gift_wishes to authenticated;
