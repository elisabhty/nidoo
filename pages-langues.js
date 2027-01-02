// Les deux pages web de l'agenda (agenda.html, calendrier.html) dans la langue de l'appli (Elisa, 28 déc.) : l'appli la dit dans
// l'adresse (« ?l=en ») ; sans rien, c'est du français. La page s'écrit en français ; ses phrases se cherchent ici.
//
// Les boutons à toucher (« Autoriser », « Tout ajouter », « Ajouter ») sont ceux d'Apple, mot pour mot, relevés dans iOS 26, dans la
// langue du téléphone : c'est elle que parle Safari, même quand Nidoo est réglé dans une autre.
;(function () {
  var LANGUES = ['en', 'es', 'pt', 'it', 'de']
  var m = /[?&]l=([a-z]{2})\b/.exec(location.search), l = m && LANGUES.indexOf(m[1]) >= 0 ? m[1] : 'fr'
  var tel = String(navigator.language || ''), region = /[-_]([A-Z]{2})\b/.exec(tel), telL = tel.slice(0, 2).toLowerCase()
  // le pays donne la façon d'écrire une date et une heure, comme dans l'appli (src/langues/parole.ts)
  var locale = l === 'fr' ? 'fr-FR' : telL === l && region ? l + '-' + region[1] : { en: 'en-GB', es: 'es-ES', pt: 'pt-BR', it: 'it-IT', de: 'de-DE' }[l]

  var MOTS = {
    // les deux pages
    'Retour à Nidoo': ['Back to Nidoo', 'Volver a Nidoo', 'Voltar ao Nidoo', 'Torna a Nidoo', 'Zurück zu Nidoo'],
    'Ajouter à mon calendrier': ['Add to my calendar', 'Añadir a mi calendario', 'Adicionar ao meu calendário', 'Aggiungi al mio calendario', 'Zu meinem Kalender hinzufügen'],
    'Ouverture': ['Opening', 'Abriendo', 'Abrindo', 'Apertura', 'Wird geöffnet'],
    'L’ajout se fait directement sur ton téléphone.': ['It all happens right on your phone.', 'Todo se hace directamente en tu teléfono.', 'Tudo acontece direto no seu celular.', 'Tutto avviene direttamente sul tuo telefono.', 'Alles passiert direkt auf deinem Handy.'],
    'Aucune donnée n’est envoyée à un serveur.': ['No data is sent to a server.', 'No se envía ningún dato a un servidor.', 'Nenhum dado é enviado a um servidor.', 'Nessun dato viene inviato a un server.', 'Es werden keine Daten an einen Server gesendet.'],
    'Toute la journée': ['All day', 'Todo el día', 'O dia todo', 'Tutto il giorno', 'Ganztägig'],
    // tout l'agenda
    'Mon agenda dans le calendrier · NIDOO': ['My calendar on this phone · NIDOO', 'Mi agenda en el calendario · NIDOO', 'Minha agenda no calendário · NIDOO', 'La mia agenda nel calendario · NIDOO', 'Meine Termine im Kalender · NIDOO'],
    'Ton agenda Nidoo': ['Your Nidoo calendar', 'Tu agenda Nidoo', 'Sua agenda Nidoo', 'La tua agenda Nidoo', 'Dein Nidoo-Kalender'],
    'On prépare ton agenda…': ['Getting your calendar ready…', 'Estamos preparando tu agenda…', 'Preparando sua agenda…', 'Prepariamo la tua agenda…', 'Dein Kalender wird vorbereitet…'],
    'Ton agenda est introuvable': ['Your calendar can’t be found', 'No encontramos tu agenda', 'Não encontramos sua agenda', 'Non troviamo la tua agenda', 'Dein Kalender wurde nicht gefunden'],
    'Reviens dans Nidoo et recommence.': ['Go back to Nidoo and try again.', 'Vuelve a Nidoo e inténtalo de nuevo.', 'Volte ao Nidoo e tente de novo.', 'Torna su Nidoo e riprova.', 'Geh zurück zu Nidoo und versuch es noch einmal.'],
    'Comment faire ?': ['How to do it', '¿Cómo se hace?', 'Como fazer?', 'Come si fa?', 'So geht’s'],
    'Si Safari te demande ton autorisation, appuie sur': ['If Safari asks for your permission, tap', 'Si Safari te pide permiso, toca', 'Se o Safari pedir sua permissão, toque em', 'Se Safari ti chiede il permesso, tocca', 'Wenn Safari dich um Erlaubnis bittet, tippe auf'],
    'Appuie ensuite sur': ['Then tap', 'Después toca', 'Depois toque em', 'Poi tocca', 'Tippe dann auf'],
    'pour confirmer.': ['to confirm.', 'para confirmar.', 'para confirmar.', 'per confermare.', ', um zu bestätigen.'],
    'Rien ne s’ouvre ? Copie l’adresse de cette page dans Safari.': ['Nothing opens? Copy this page’s address into Safari.', '¿No se abre nada? Copia la dirección de esta página en Safari.', 'Nada abriu? Copie o endereço desta página no Safari.', 'Non si apre nulla? Copia l’indirizzo di questa pagina in Safari.', 'Es öffnet sich nichts? Kopiere die Adresse dieser Seite in Safari.'],
    // un seul événement
    'Ajouter au calendrier · NIDOO': ['Add to calendar · NIDOO', 'Añadir al calendario · NIDOO', 'Adicionar ao calendário · NIDOO', 'Aggiungi al calendario · NIDOO', 'Zum Kalender hinzufügen · NIDOO'],
    'Ajouter au calendrier': ['Add to calendar', 'Añadir al calendario', 'Adicionar ao calendário', 'Aggiungi al calendario', 'Zum Kalender hinzufügen'],
    'Retrouve cet événement dans ton agenda.': ['Find this event in your calendar.', 'Encuentra este evento en tu calendario.', 'Encontre este evento no seu calendário.', 'Ritrova questo evento nel tuo calendario.', 'Hol dir diesen Termin in deinen Kalender.'],
    'Cet événement est introuvable': ['This event can’t be found', 'No encontramos este evento', 'Não encontramos este evento', 'Non troviamo questo evento', 'Dieser Termin wurde nicht gefunden'],
    'Reviens dans Nidoo et touche « Calendrier » à nouveau.': ['Go back to Nidoo and tap “Calendar” again.', 'Vuelve a Nidoo y toca «Calendario» otra vez.', 'Volte ao Nidoo e toque em “Calendário” de novo.', 'Torna su Nidoo e tocca di nuovo “Calendario”.', 'Geh zurück zu Nidoo und tippe noch einmal auf „Kalender“.'],
    'L’événement': ['The event', 'El evento', 'O evento', 'L’evento', 'Der Termin'],
    'Ouvrir dans Plans': ['Open in Maps', 'Abrir en Mapas', 'Abrir no app Mapas', 'Apri in Mappe', 'In „Karten“ öffnen'],
    'Un rappel 1 h avant': ['A reminder 1 hour before', 'Un recordatorio 1 h antes', 'Um lembrete 1 h antes', 'Un promemoria 1 h prima', 'Eine Erinnerung 1 Std. vorher'],
    'Utiliser Google Agenda': ['Use Google Calendar', 'Usar Google Calendar', 'Usar o Google Agenda', 'Usa Google Calendar', 'Google Kalender verwenden'],
    'Safari ouvre ton calendrier tout seul.': ['Safari opens your calendar by itself.', 'Safari abre tu calendario solo.', 'O Safari abre seu calendário sozinho.', 'Safari apre il tuo calendario da solo.', 'Safari öffnet deinen Kalender von selbst.'],
    'Si on te demande, touche': ['If you’re asked, tap', 'Si te lo pide, toca', 'Se ele pedir, toque em', 'Se te lo chiede, tocca', 'Wenn du gefragt wirst, tippe auf'],
    'Touche': ['Tap', 'Toca', 'Toque em', 'Tocca', 'Tippe auf'],
    'Événement': ['Event', 'Evento', 'Evento', 'Evento', 'Termin'],
    'Rendez-vous': ['Appointment', 'Cita', 'Compromisso', 'Appuntamento', 'Termin'],
    'Anniversaire': ['Birthday', 'Cumpleaños', 'Aniversário', 'Compleanno', 'Geburtstag'],
    'Repas en famille': ['Family meal', 'Comida en familia', 'Refeição em família', 'Pranzo in famiglia', 'Familienessen'],
    'Sortie': ['Outing', 'Salida', 'Passeio', 'Uscita', 'Ausflug'],
    'Vacances': ['Vacation', 'Vacaciones', 'Férias', 'Vacanze', 'Ferien'],
    'Autre': ['Other', 'Otro', 'Outro', 'Altro', 'Andere'],
  }
  var rang = LANGUES.indexOf(l)
  var net = function (s) { return s.replace(/[\s\u00a0\u202f]+/g, ' ').trim() }
  var tr = function (s) { var x = rang >= 0 && MOTS[net(s)]; return x ? x[rang] : s }

  // les boutons d'Apple, entre les guillemets de la page
  var APPLE = {
    fr: ['Autoriser', 'Tout ajouter', 'Ajouter'], en: ['Allow', 'Add All', 'Add'], es: ['Permitir', 'Añadir todo', 'Añadir'],
    pt: ['Permitir', 'Adicionar Tudo', 'Adicionar'], it: ['Consenti', 'Aggiungi tutti', 'Aggiungi'], de: ['Erlauben', 'Alle hinzufügen', 'Hinzufügen'],
  }
  var boutons = APPLE[telL] || APPLE[l]
  // (l'espagnol d'Amérique dit « Agregar »)
  if (telL === 'es' && !/^es(-ES)?$/i.test(tel)) boutons = ['Permitir', 'Agregar todo', 'Agregar']
  var entre = function (s) { return l === 'fr' ? '«\u00a0' + s + '\u00a0»' : l === 'es' ? '«' + s + '»' : l === 'de' ? '„' + s + '“' : '“' + s + '”' }
  var bouton = function (fr) { return entre(boutons[APPLE.fr.indexOf(fr)]) }

  var date = function (d, o) { return d.toLocaleDateString(locale, o) }
  var jourMois = function (d) { return date(d, { day: 'numeric', month: 'long' }) }
  // « l'8 gennaio », « l'11 gennaio »
  var elide = function (d) { return d.getDate() === 8 || d.getDate() === 11 }
  var N = {
    langue: l, tr: tr, bouton: bouton, date: date,
    /** « 18 h 30 », comme cette page l'écrit en français ; ailleurs, comme on lit l'heure là-bas. */
    heure: function (d, fr) { return l === 'fr' ? fr : d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' }) },
    /** « Retrouve tes 2 prochains événements dans le calendrier de ton iPhone. » */
    retrouve: function (n, appareil) {
      var p = n > 1
      if (l === 'en') return 'Find your next ' + (p ? n + ' events' : 'event') + ' in your ' + (appareil ? appareil + ' ' : '') + 'calendar.'
      if (l === 'es') return 'Encuentra ' + (p ? 'tus próximos ' + n + ' eventos' : 'tu próximo evento') + ' en ' + (appareil ? 'el calendario de tu ' + appareil : 'tu calendario') + '.'
      if (l === 'pt') return 'Encontre ' + (p ? 'seus próximos ' + n + ' eventos' : 'seu próximo evento') + ' no ' + (appareil ? 'calendário do seu ' + appareil : 'seu calendário') + '.'
      if (l === 'it') return 'Ritrova ' + (p ? 'i tuoi prossimi ' + n + ' eventi' : 'il tuo prossimo evento') + ' nel ' + (appareil ? 'calendario del tuo ' + appareil : 'tuo calendario') + '.'
      if (l === 'de') return (p ? 'Deine nächsten ' + n + ' Termine' : 'Dein nächster Termin') + ' ' + (appareil ? 'im Kalender deines ' + appareil + 's' : 'in deinem Kalender') + '.'
      return 'Retrouve ' + (p ? 'tes ' + n + ' prochains événements' : 'ton prochain événement') + ' dans ' + (appareil ? 'le calendrier de ton ' + appareil : 'ton calendrier') + '.'
    },
    prochains: function (n) {
      return { fr: ['Ton prochain événement', 'Tes prochains événements'], en: ['Your next event', 'Your next events'], es: ['Tu próximo evento', 'Tus próximos eventos'], pt: ['Seu próximo evento', 'Seus próximos eventos'], it: ['Il tuo prossimo evento', 'I tuoi prossimi eventi'], de: ['Dein nächster Termin', 'Deine nächsten Termine'] }[l][n > 1 ? 1 : 0]
    },
    jusquau: function (d) {
      return { fr: 'Jusqu’au ', en: 'Until ', es: 'Hasta el ', pt: 'Até ', it: elide(d) ? 'Fino all’' : 'Fino al ', de: 'Bis ' }[l] + jourMois(d)
    },
    /** « Du 3 au 5 janvier » */
    duAu: function (a, b) {
      if (l === 'fr') return 'Du ' + date(a, b.getMonth() === a.getMonth() ? { day: 'numeric' } : { day: 'numeric', month: 'long' }) + ' au ' + jourMois(b)
      var f = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' })
      return f.formatRange ? f.formatRange(a, b) : jourMois(a) + ' – ' + jourMois(b)
    },
    /** Le rythme (RRULE) ; `entier` : avec le jour du mois, ou la date. */
    rythme: function (r, d, entier) {
      var j = date(d, { weekday: 'long' }), n = d.getDate(), jm = jourMois(d)
      if (/DAILY/.test(r)) return { fr: 'Tous les jours', en: 'Every day', es: 'Todos los días', pt: 'Todos os dias', it: 'Ogni giorno', de: 'Jeden Tag' }[l]
      if (/WEEKLY/.test(r) && /INTERVAL=2/.test(r)) return { fr: 'Un ' + j + ' sur deux', en: 'Every other ' + j, es: 'Un ' + j + ' de cada dos', pt: /feira/.test(j) ? 'Uma ' + j + ' sim, outra não' : 'Um ' + j + ' sim, outro não', it: (/a$/.test(j) ? 'Una ' : 'Un ') + j + ' su due', de: 'Jeden zweiten ' + j }[l]
      if (/WEEKLY/.test(r)) return { fr: 'Tous les ' + j + 's', en: 'Every ' + j, es: 'Todos los ' + j + (/s$/.test(j) ? '' : 's'), pt: (/feira/.test(j) ? 'Toda ' : 'Todo ') + j, it: 'Ogni ' + j, de: 'Jeden ' + j }[l]
      if (/MONTHLY/.test(r)) return entier
        ? { fr: 'Tous les mois, le ' + (n === 1 ? '1er' : n), en: 'Every month on the ' + n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'), es: 'Cada mes, el día ' + n, pt: 'Todo mês, dia ' + (n === 1 ? '1º' : n), it: 'Ogni mese, il giorno ' + n, de: 'Jeden Monat am ' + n + '.' }[l]
        : { fr: 'Tous les mois', en: 'Every month', es: 'Cada mes', pt: 'Todo mês', it: 'Ogni mese', de: 'Jeden Monat' }[l]
      if (/YEARLY/.test(r)) return entier
        ? { fr: 'Tous les ans, le ' + jm, en: 'Every year on ' + jm, es: 'Cada año, el ' + jm, pt: 'Todo ano, em ' + jm, it: 'Ogni anno, ' + (elide(d) ? 'l’' : 'il ') + jm, de: 'Jedes Jahr am ' + jm }[l]
        : { fr: 'Tous les ans', en: 'Every year', es: 'Cada año', pt: 'Todo ano', it: 'Ogni anno', de: 'Jedes Jahr' }[l]
      return ''
    },
    /** La page telle qu'elle est écrite, dans la langue de l'appli : ses textes, ses étiquettes, et les boutons d'Apple. */
    page: function () {
      document.documentElement.lang = l
      document.title = tr(document.title)
      document.querySelectorAll('[data-apple]').forEach(function (b) { b.textContent = bouton(b.dataset.apple) })
      if (l === 'fr') return
      document.querySelectorAll('[aria-label]').forEach(function (x) { x.setAttribute('aria-label', tr(x.getAttribute('aria-label'))) })
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), x
      while ((x = w.nextNode())) {
        if (/^(SCRIPT|STYLE)$/.test(x.parentNode.nodeName) || !MOTS[net(x.data)]) continue
        var t = tr(x.data)
        x.data = (/^\s/.test(x.data) && t[0] !== ',' ? ' ' : '') + t + (/\s$/.test(x.data) ? ' ' : '')
      }
    },
  }
  window.NidooPage = N
  window.NidooPage.mots = MOTS
})()
