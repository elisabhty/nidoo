-- Le diaporama sur la télé en flux HLS (src/lib/teleHls.ts) : ses listes de lecture (.m3u8) et ses morceaux (.ts)
-- passent par le dossier de l'album, le temps de le regarder, comme la vidéo MP4 avant eux.
update storage.buckets set allowed_mime_types = array(select distinct unnest(coalesce(allowed_mime_types, array[]::text[]) || array[
'application/vnd.apple.mpegurl', 'video/mp2t']))
where id = 'dossiers';
