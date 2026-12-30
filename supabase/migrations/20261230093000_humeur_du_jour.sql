-- Repartager la même humeur que la veille compte aujourd'hui, même sans note.
-- Un changement de nom, de personnage ou de profil ne la renouvelle jamais.
create or replace function private.on_mood() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.mood_at := now();
  if new.mood is not null then
    perform private.award(new.family_id, new.id, 'humeur', 1, 1);
  end if;
  return new;
end;
$$;

create or replace trigger members_mood
before update of mood, mood_note on public.members
for each row execute function private.on_mood();
