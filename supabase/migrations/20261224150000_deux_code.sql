-- « Deux maisons » : un petit code pour vérifier qui demande l'accès (Elisa, 24 déc. : l'heure d'ouverture du lien ne suffit pas à
-- reconnaître l'autre parent). Le même s'affiche sur les deux téléphones : il le lit, l'autre compare, puis autorise. Trois chiffres
-- tirés du secret de l'appareil et du jeton du lien ; la page et l'appli de l'autre parent font le même calcul (codeAcces, dans
-- src/lib/codeAcces.ts), si bien que seule cette fonction change : elle donne le code, jamais le secret. Aucune donnée n'est touchée.
create or replace function private.deux_etat(l public.deux_parents, e public.deux_maisons, p_cote text, p_decide boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', e.id, 'lien', l.id, 'cote', p_cote, 'decide', p_decide, 'cree', e.created_at,
    'enfant', case p_cote when 'a' then e.a_enfant else e.b_enfant end,
    'moi', case p_cote when 'a' then l.a_nom else l.b_nom end,
    'autre', case p_cote when 'a' then l.b_nom else l.a_nom end,
    'fiche', private.deux_fiche_de(e.a_enfant),
    'rythme', e.rythme, 'vacances', e.vacances,
    'echanges', coalesce((select jsonb_agg(d.contenu order by d.repondu_at) from public.deux_maisons_demandes d where d.enfant = e.id and d.genre = 'echange' and d.etat = 'oui'), '[]'),
    'relie', l.b_family is not null or exists (select 1 from public.deux_maisons_appareils x where x.lien = l.id and x.etat = 'oui'),
    'demandes', case when p_decide then coalesce((select jsonb_agg(to_jsonb(d) - 'enfant' order by d.created_at desc) from (select * from public.deux_maisons_demandes where enfant = e.id order by created_at desc limit 60) d), '[]') else '[]' end,
    'agenda', case when p_decide then case p_cote when 'a' then e.agenda_a else e.agenda_b end end)
    || case when p_decide and p_cote = 'a' then jsonb_build_object('jeton', l.jeton, 'jeton_fin', l.jeton_fin, 'maison', e.b_enfant is not null,
      'appareils', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'etat', x.etat, 'cree', x.created_at, 'vu', x.vu_at, 'nidoo', x.family is not null,
        'code', case when x.etat = 'attend' then (select 100 + sum(ascii(substr(x.cle || l.jeton, i, 1))::bigint * i * i) % 900 from generate_series(1, char_length(x.cle || l.jeton)) i)::text end) order by x.created_at desc) from public.deux_maisons_appareils x where x.lien = l.id), '[]')) else '{}' end
$$;
