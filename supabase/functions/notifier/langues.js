// Fait par scripts/langues-notifier.mjs : ne pas modifier à la main.
// src/langues/dates.ts
var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
var MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
var JOURS_COURTS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
var un = (l) => l.map((x) => x.replace(".", "\\.")).join("|");
var J = `(${un([...JOURS, ...JOURS_COURTS])})`;
var M = `(${un([...MOIS, ...MOIS_COURTS])})`;
var RE_DATE = new RegExp(`^(le )?(?:${J},? )?(?:le )?(1er|\\d{1,2}) ${M}(?: (\\d{4}))?$`, "i");
var RE_JOUR_NUM = new RegExp(`^(le )?${J},? (?:le )?(1er|\\d{1,2})$`, "i");
var RE_MOIS_A = new RegExp(`^(?:de |d’)?${M}(?: (\\d{4}))? à ${M} (\\d{4})$`, "i");
var RE_COURTES = new RegExp(`^(1er|\\d{1,2}) ${M}\\s?–\\s?(1er|\\d{1,2}) ${M}$`, "i");
var RE_JOUR = new RegExp(`^${J}$`, "i");
var RE_MOIS = new RegExp(`^${M}(?: (\\d{4}))?$`, "i");
var RE_PLAGE = /^du (.+?) au (.+)$/i;
var RE_HEURE = /^(\d{1,2}) ?h(?: ?(\d{2}))?$/;
var RE_MINUTES = /^(\d+) ?min$/;
var RE_MESURE = /^(\d[\d ]*),(\d+)( ?(?:kg|g|l|cl|ml|km|m|cm|€|%))?$/i;
var D = Date.prototype;
var DT = Date.prototype;
var N = Number.prototype;
var origine = { date: D.toLocaleDateString, heure: D.toLocaleTimeString, tout: DT.toLocaleString, nombre: N.toLocaleString };
var locale = null;
var francais = (l) => l === "fr-FR" || l === "fr";
var enMots = (o) => !!o && (o.weekday === "long" || o.weekday === "short" || o.month === "long" || o.month === "short");
function heureLocale(h, m = 0) {
  if (!locale) return null;
  return origine.heure.call(new Date(2026, 0, 5, h, m), locale, { hour: "numeric", minute: "2-digit" }).replace(/\u202f/g, " ");
}
var rang = (long, court2, x) => {
  const t = x.toLowerCase();
  return Math.max(long.indexOf(t), court2.indexOf(t));
};
var court = (x, l) => l.includes(x.toLowerCase()) && x.endsWith(".") ? "short" : "long";
var tete = (modele, t) => /^[A-ZÀ-Ý]/.test(modele) ? t.charAt(0).toUpperCase() + t.slice(1) : t;
function lire(t) {
  const x = RE_DATE.exec(t);
  if (!x) return null;
  const [, , js, js2, ms, an] = x, jour = parseInt(js2, 10), mois = rang(MOIS, MOIS_COURTS, ms), semaine = js ? rang(JOURS, JOURS_COURTS, js) : -1;
  let annee = an ? Number(an) : 2028;
  if (!an && js) {
    for (let a = 2024; a < 2052; a++) if (new Date(a, mois, jour, 12).getDay() === semaine && new Date(a, mois, jour, 12).getMonth() === mois) {
      annee = a;
      break;
    }
  }
  return { d: new Date(annee, mois, jour, 12), o: { ...js ? { weekday: court(js, JOURS_COURTS) } : {}, day: "numeric", month: court(ms, MOIS_COURTS), ...an ? { year: "numeric" } : {} } };
}
function datesDites(l) {
  locale = l;
  D.toLocaleDateString = origine.date;
  D.toLocaleTimeString = origine.heure;
  DT.toLocaleString = origine.tout;
  N.toLocaleString = origine.nombre;
  if (!l) return (t) => t;
  D.toLocaleDateString = function(x, o) {
    return origine.date.call(this, francais(x) && !enMots(o) ? l : x, o);
  };
  D.toLocaleTimeString = function(x, o) {
    return origine.heure.call(this, francais(x) ? l : x, o);
  };
  DT.toLocaleString = function(x, o) {
    return origine.tout.call(this, francais(x) && !enMots(o) ? l : x, o);
  };
  N.toLocaleString = function(x, o) {
    return origine.nombre.call(this, francais(x) ? l : x, o);
  };
  const [H, MN] = l.startsWith("de") ? ["Std.", "Min."] : ["h", "min"];
  const virgule = l.startsWith("en");
  const LE = { en: "on", es: "el", pt: "em", it: "il", de: "am" }[l.slice(0, 2)];
  const ecrire = ({ d, o }) => origine.date.call(d, l, o);
  const devant = (t) => {
    const h = l.startsWith("es") ? RE_HEURE.exec(t.trim()) : null;
    if (h) return Number(h[1]) === 1 ? "la " : "las ";
    const x = new RegExp(`^(?:${J}|(?:1er|\\d{1,2}) ${M})(?![a-zà-ÿ])`, "i").exec(t.trim());
    if (!x) return "";
    const lg = l.slice(0, 2);
    if (lg === "pt") return x[1] ? ["dimanche", "dim.", "samedi", "sam."].includes(x[1].toLowerCase()) ? "no " : "na " : "em ";
    return lg === "it" && x[1] ? "" : `${LE} `;
  };
  const leJour = (k) => {
    const lg = l.slice(0, 2), th = k % 10 === 1 && k !== 11 ? "st" : k % 10 === 2 && k !== 12 ? "nd" : k % 10 === 3 && k !== 13 ? "rd" : "th";
    return lg === "en" ? `on the ${k}${th}` : lg === "pt" ? `no dia ${k}` : lg === "de" ? `am ${k}.` : `${LE} ${k}`;
  };
  const plage = (t) => {
    if (/^(?:1er|\d{1,2})$/.test(t.trim())) return leJour(parseInt(t, 10));
    const p = RE_PLAGE.exec(t.trim()), b = p && lire(p[2]);
    if (!p || !b) return null;
    const lg = l.slice(0, 2), num = /^(?:1er|\d{1,2})$/.test(p[1]) ? parseInt(p[1], 10) : null, a = num ? null : lire(p[1]);
    if (!num && !a) return null;
    const x = num ? lg === "de" ? `${num}.` : lg === "en" && l !== "en-GB" ? null : String(num) : ecrire(a);
    const y = ecrire(b), un2 = x ?? ecrire({ d: new Date(b.d.getFullYear(), b.d.getMonth(), num, 12), o: b.o }), [de, au] = { en: ["from", "to"], es: ["del", "al"], pt: ["de", "a"], it: ["dal", "al"], de: ["vom", "bis"] }[lg];
    return `${de} ${un2} ${au} ${y}`;
  };
  return Object.assign((t, heure) => {
    const date = lire(t);
    if (date) return tete(t, /^le /i.test(t) ? `${LE} ${ecrire(date)}` : ecrire(date));
    const p = RE_PLAGE.exec(t);
    if (p) {
      const b = lire(p[2]);
      const a = b && (lire(p[1]) ?? (/^(?:1er|\d{1,2})$/.test(p[1]) ? { d: new Date(b.d.getFullYear(), b.d.getMonth(), parseInt(p[1], 10), 12), o: b.o } : null));
      if (a && b) {
        if (!b.o.year && !a.o.year && a.d > b.d) b.d.setFullYear(a.d.getFullYear() + 1);
        const memeAn = a.d.getFullYear() === b.d.getFullYear();
        const f = new Intl.DateTimeFormat(l, b.o);
        return tete(t, memeAn && f.formatRange ? f.formatRange(a.d, b.d).replace(/[\u2009\u202f]/g, " ").replace(/(\d) – (\d+(?: |\.|$))/, "$1–$2") : `${ecrire(a)} – ${ecrire(b)}`);
      }
    }
    const n = RE_JOUR_NUM.exec(t);
    if (n) {
      const s = rang(JOURS, JOURS_COURTS, n[2]), num = parseInt(n[3], 10), w = court(n[2], JOURS_COURTS);
      for (let i = 0; i < 60; i++) {
        const d = new Date(2026, i, num, 12);
        if (d.getDate() === num && d.getDay() === s) return tete(t, (n[1] ? devant(n[2]) : "") + (virgule ? `${origine.date.call(d, l, { weekday: w })} ${num}` : origine.date.call(d, l, { weekday: w, day: "numeric" })));
      }
    }
    const ma = RE_MOIS_A.exec(t);
    if (ma) {
      const b = new Date(Number(ma[4]), rang(MOIS, MOIS_COURTS, ma[3]), 15, 12), a = new Date(Number(ma[2] ?? ma[4]), rang(MOIS, MOIS_COURTS, ma[1]), 15, 12);
      return tete(t, `${origine.date.call(a, l, { month: "long", ...ma[2] ? { year: "numeric" } : {} })} – ${origine.date.call(b, l, { month: "long", year: "numeric" })}`);
    }
    const co = RE_COURTES.exec(t);
    if (co) return `${ecrire(lire(`${co[1]} ${co[2]}`))} – ${ecrire(lire(`${co[3]} ${co[4]}`))}`;
    const seul = /^le (1er|\d{1,2})$/.exec(t);
    if (seul) return leJour(parseInt(seul[1], 10));
    const j = RE_JOUR.exec(t);
    if (j) return tete(t, origine.date.call(new Date(2026, 0, 4 + rang(JOURS, JOURS_COURTS, j[1]), 12), l, { weekday: court(j[1], JOURS_COURTS) }));
    const m = RE_MOIS.exec(t);
    if (m) return tete(t, origine.date.call(new Date(m[2] ? Number(m[2]) : 2028, rang(MOIS, MOIS_COURTS, m[1]), 15, 12), l, { month: court(m[1], MOIS_COURTS), ...m[2] ? { year: "numeric" } : {} }));
    const h = RE_HEURE.exec(t);
    if (h && heure && Number(h[1]) < 25) return heureLocale(Number(h[1]) % 24, Number(h[2] ?? 0));
    if (h) return h[2] ? `${Number(h[1])} ${H} ${Number(h[2])} ${MN}` : `${Number(h[1])} ${H}`;
    const mn = RE_MINUTES.exec(t);
    if (mn) return `${mn[1]} ${MN}`;
    const q = RE_MESURE.exec(t);
    if (q && virgule) return `${q[1].replace(/ /g, ",")}.${q[2]}${q[3] ?? ""}`;
    return t;
  }, { devant, plage });
}

// src/langues/majuscules.ts
var PARTOUT = /* @__PURE__ */ new Set(["Nidoo", "NIDOO", "Mochi", "Bambou", "Famille+", "Siri", "Apple", "Google", "Spotify", "TikTok", "Instagram", "YouTube", "Facebook", "WhatsApp", "iPhone", "QR", "PDF", "GPS", "SMS", "TV", "OK", "Halloween", "Wi-Fi", "Lego", "Tetris", "Noël"]);
var PROPRES = {
  fr: /* @__PURE__ */ new Set(),
  en: /* @__PURE__ */ new Set(["I", "I’m", "I’ll", "I’ve", "I’d", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December", "Christmas", "Easter", "Advent", "Mom", "Dad", "Grandma", "Grandpa", "Santa", "Face", "France", "Paris", "Europe", "European", "French", "English", "Spanish", "Italian", "Portuguese", "German", "Epiphany", "Candlemas", "Pentecost", "Ramadan", "Eid", "Hanukkah", "Diwali", "Valentine’s", "Mother’s", "Father’s", "New"]),
  es: /* @__PURE__ */ new Set(["Navidad", "Pascua", "Adviento", "Nochebuena", "Nochevieja", "Papá", "Mamá", "Francia", "París", "Europa", "Ramadán", "San", "Santa", "Reyes"]),
  pt: /* @__PURE__ */ new Set(["Natal", "Páscoa", "Advento", "Ano-Novo", "Réveillon", "Papai", "França", "Paris", "Europa", "Ramadã", "São", "Carnaval"]),
  it: /* @__PURE__ */ new Set(["Natale", "Pasqua", "Avvento", "Capodanno", "Babbo", "Francia", "Parigi", "Europa", "San", "Santa", "Ramadan", "Epifania", "Ognissanti", "Ferragosto"]),
  de: /* @__PURE__ */ new Set()
};
var PETITS = new Set("ab aber alle allein allem allen aller alles als also am an andere anderen anderer anderes auch auf aufs aus außer bald bei beide beiden beim bereits bis bist da dabei dafür damit danach dann daran das dass dein deine deinem deinen deiner deines dem den denn der des dich die dies diese diesem diesen dieser dieses dir doch dort du durch ein eine einem einen einer eines einfach einige er erst erste ersten erster erstes es etwa etwas euch euer eure eurem euren eurer fast fertig für fürs ganz gar gegen gemeinsam genau gerade gern gestern gibt gleich gut gute guten guter gutes halb hallo hast hat habt hier hinter hin ich ihm ihn ihr ihre ihrem ihren ihrer im immer in ins ist ja jede jedem jeden jeder jedes jemand jemandem jetzt kein keine keinem keinen keiner klein kleine kleinen kleiner kleines kommt kurz lang lange länger leer letzte letzten letzter letztes links los man manchmal mein meine meinem meinen meiner mehr mehrere mich mir mit morgen morgens nach nachher nächste nächsten nächster nächstes nah neben nein neu neue neuen neuer neues nicht nichts nie niemand noch nur ob oben oder offen oft ohne pro rechts schon sehr sein seine seinem seinen seiner seit selbst sich sie sind so sobald sofort sogar später statt teils über übermorgen um und unser unsere unserem unseren unserer unten unter uns viel viele vielen von vom vor vorher vorgestern wann war warum was weg weil weiter wem wen wenig weniger wenn wer werden wie wieder wir wird wo zu zuerst zum zur zurück zusammen zwei zwischen heute abends mittags nachts täglich wöchentlich monatlich jährlich ab mindestens höchstens ungefähr circa drei vier fünf sechs sieben acht neun zehn elf zwölf bitte danke willkommen müde krank wütend stolz froh gestresst ruhig entspannt besorgt verliebt nervös kaputt super schlecht toll happy gerührt zufrieden aufgeregt gelangweilt einsam wach leise laut warm kalt süß lecker rot blau grün gelb rosa lila weiß schwarz grau braun dunkel hell frisch".split(" "));
var NOMS_EN_T = /^(?:Quiche|Lasagne|Mousse|Suppe|Tarte|Pasta|Gerät|Gericht|Gesicht|Gewicht|Geburt|Gebiet|Geschäft|Geist|Gestalt|Gewalt|Gast|Verlust|Verbot|Vertrag|Bericht|Bett|Besuch|Bedarf|Betrag|Erfolg|Ergebnis|Erlaubnis|Unterricht|Aufsicht|Übersicht|Nachricht|Ansicht|Absicht|Schicht|Licht|Woche|Zeit|Zeitig)/;
var ADJ = /(?:lich|liche|lichen|licher|liches|ig|ige|igen|iger|iges|isch|ische|ischen|ischer|isches|bar|bare|baren|los|lose|losen|voll|volle|vollen|sam|frei|freie|freien)$/;
var PARTICIPE = /^(?:ge|be|er|ver|ent|zer|ab|an|auf|aus|ein|hin|mit|nach|vor|weg|zu|zurück|zusammen|über|unter|hinzu).*(?:t|te|ten|ter|tes)$|^(?:ge|abge|ange|aufge|ausge|einge|hinge|mitge|nachge|vorge|wegge|zuge|zurückge|hinzuge|ver|be|ent|er)[a-zäöüß]+en$/;
var NOMS = /* @__PURE__ */ new Set();
var premier = (t) => /^[\p{L}\p{M}\d’'+-]+/u.exec(t)?.[0] ?? "";
function sansMajuscule(t, l) {
  const m = premier(t);
  if (!m || PARTOUT.has(m) || PROPRES[l].has(m) || /^.[\p{L}’'+-]*\p{Lu}/u.test(m)) return t;
  const bas = t.charAt(0).toLowerCase() + t.slice(1);
  if (l !== "de") return bas;
  const b = m.toLowerCase();
  if (PETITS.has(b)) return bas;
  if (NOMS.has(m) || NOMS_EN_T.test(m) || /(?:beeren?|feigen?|honig|essig|teig|fisch|tisch|fleisch)$/.test(b)) return t;
  if (/^\S+(?:e|en|er|es) \p{Lu}/u.test(t)) return bas;
  if (/(?:ung|heit|keit|schaft|tion|nis|tät|chen|lein|ling|ment)(?:en|s|e)?$/.test(b)) return t;
  if (ADJ.test(b) || PARTICIPE.test(b) && b.length > 5 && (/^\S+[.…!]?$/.test(t) || /^\S+(?:te|ten|ter|tes|ene|enen|ener|enes) \p{Lu}/u.test(t))) return bas;
  return t;
}

// src/langues/moteur.ts
var normal = (t) => t.replace(/[\u2060\u00ad]/g, "").replace(/\u2011/g, "-").replace(/[\s\u00a0\u202f]+/g, " ").replace(/'/g, "’").trim();
var echappe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var RE_PLACE = /[\ue100-\ue1ff]/;
var PLACES = /[\ue100-\ue1ff]/g;
var SEULE = /^[\ue100-\ue1ff]$/;
var mots = (t) => t.toLowerCase().match(/[a-zà-ÿœæ]{2,}/g) ?? [];
var maj = (t) => t.charAt(0).toUpperCase() + t.slice(1);
var min = (t) => t.charAt(0).toLowerCase() + t.slice(1);
function parPhrases(t) {
  const l = [];
  const re = /[.!?…]+[»)]?\s+(?=[A-ZÀ-Ý«\d])/g;
  let de = 0;
  for (let m = re.exec(t); m; m = re.exec(t)) {
    l.push(t.slice(de, m.index + m[0].trimEnd().length));
    de = m.index + m[0].length;
  }
  return de ? [...l, t.slice(de)] : [t];
}
function traducteur(dico, propres, reste = (t) => t, bas = min, dits = () => /* @__PURE__ */ new Set(), citer2 = (t) => `«${t}»`) {
  const exact = /* @__PURE__ */ new Map();
  const index = /* @__PURE__ */ new Map();
  const freq = /* @__PURE__ */ new Map();
  const modeles = [];
  for (const fr in dico) {
    const vers = dico[fr];
    if (!vers) continue;
    if (!fr.includes("{0}")) {
      exact.set(fr, vers);
      continue;
    }
    const nu = fr.replace(/\{\d+\}/g, " ");
    const m = { re: new RegExp(`^${fr.split(/(\{\d+\})/).map((x, i, l2) => /^\{\d+\}$/.test(x) ? /^ (?:h|min)(?![a-zà-ÿ])/.test(l2[i + 1] ?? "") ? "(\\d+|[\\ue100-\\ue1ff])" : "([\\s\\S]*?)" : echappe(x)).join("")}$`), vers, lettres: nu.replace(/[^a-zA-ZÀ-ÿœŒ]/g, "").length + (nu.match(/[«»?!.,:…·]/g) ?? []).length / 100, trous: (fr.match(/\{\d+\}/g) ?? []).length, heures: [...fr.matchAll(/(?:^|[\s(])(?:à|vers|dès|jusqu’à|avant|après|entre) \{(\d+)\}|de \{(\d+)\}(?= à \{)/gi)].map((x) => Number(x[1] ?? x[2])), cites: [...fr.matchAll(/(?:[«:·“]|\n) ?\{(\d+)\}/g)].map((x) => Number(x[1])) };
    const l = [...new Set(mots(nu))];
    modeles.push({ m, mots: l });
    for (const x of l) freq.set(x, (freq.get(x) ?? 0) + 1);
  }
  for (const { m, mots: l } of modeles) {
    const cle = l.sort((a, b) => freq.get(a) - freq.get(b))[0] ?? "";
    const d = index.get(cle);
    if (d) d.push(m);
    else index.set(cle, [m]);
  }
  for (const l of index.values()) l.sort((a, b) => b.lettres - a.lettres || a.trous - b.trous);
  const cache = /* @__PURE__ */ new Map();
  const manques = /* @__PURE__ */ new Map();
  const enTete = (t) => t === null ? null : maj(t);
  const enBas = (t) => t === null ? null : bas(t);
  const mot = (t) => {
    const e = exact.get(t);
    if (e !== void 0) return e;
    const m = exact.get(min(t)) ?? null;
    if (m !== null && t !== min(t)) return maj(m);
    const M2 = exact.get(maj(t)) ?? null;
    return M2 !== null && t !== maj(t) ? bas(M2) : null;
  };
  const contenu = (t, fond, heure = false) => {
    const x = t.trim();
    if (/^\d[\d ]*,\d+$/.test(normal(x))) return t.replace(x, () => reste(normal(x)));
    if (!x || !/[a-zA-ZÀ-ÿ]/.test(x) || propres().has(x)) return t;
    if (HEURE.test(x)) return t.replace(x, () => reste(normal(x), heure));
    const petit = /^(?:(?:de la|de|du|des|que) |(?:de l’|d’|qu’) ?)(?=\S)/.exec(x);
    const seul = petit && x.slice(petit[0].length);
    if (seul && propres().has(seul)) return t.replace(x, () => seul);
    if (seul && / et |, /.test(seul) && seul.split(/ et |, /).every((y) => propres().has(y))) return t.replace(x, () => chercher(seul, fond + 1) ?? seul);
    if (seul && /^(?:de|d’) ?$/.test(petit[0])) {
      const y = mot(seul);
      if (y !== null) return t.replace(x, () => y);
    }
    const r = chercher(normal(x), fond + 1);
    if (r !== null) return t.replace(x, () => r);
    const q = /^« ?([^«»]+?) ?»(?: ?([?!.:]))?$/.exec(normal(x));
    if (q) return t.replace(x, () => citer2(chercher(q[1], fond + 1) ?? q[1]) + (q[2] ?? ""));
    if (petit && /^(?:de|d’|que|qu’) ?$/.test(petit[0])) return t.replace(x, () => contenu(seul, fond + 1));
    return t.replace(/[\s\u00a0\u202f]+([?!:;])$/, "$1");
  };
  const HEURE = /^\d{1,2}\s?h(?:\s?\d{2})?$/;
  const uneHeure = (x) => HEURE.test(x) || /^\d{1,2}[:.]\d{2}(?:\s?(?:[ap]\.?\s?m\.?|uhr))?$|^\d{1,2}\s?(?:[ap]\.?\s?m\.?|uhr)$/i.test(x) || SEULE.test(x);
  const duree = (x) => /^\d+(?:[.,]\d+)? ?(?:h|min|s|j|kg|g|km|m|cm|l|ml|cl|dl|°c|€|%)(?: ?\d{1,2}(?: ?min)?)?$/i.test(x);
  const sur = (t) => {
    const x = normal(t.replace(PLACES, " "));
    return !x || !/[a-zA-ZÀ-ÿ]/.test(x) || propres().has(x) || dits().has(x) || duree(x) || mot(x) !== null || reste(x) !== x;
  };
  const DU_FRANCAIS = /(?:^|[ (])(?:le|la|les|du|des|de|un|une|mon|ma|mes|ton|ta|tes|son|sa|ses|au|aux|à|chez|qui|que|pour|en|et|ou|dans|avec|sur|ce|cette|tu|je|il|elle|on|nous|vous|ils|elles)(?= |$)|(?:^|[ (])[ldnscjtm]’(?=\S)/i;
  const VERBE = /^[A-ZÀ-Ýa-zà-ÿœ]+(?:er|ir|re) (?:l’|(?:le|la|les|un|une|des|du|de la|mon|ma|mes|ton|ta|tes|son|sa|ses) )/;
  const ecrit = (n) => dits().has(n) || propres().has(n);
  const toutEcrit = (n) => {
    const v = n.split(", ");
    const suite = (i) => {
      if (i === v.length) return true;
      for (let j = v.length; j > i; j--) {
        const x = v.slice(i, j).join(", ");
        if ((ecrit(x) || j === i + 1 && !DU_FRANCAIS.test(x) && !/^[a-zà-ÿœ]/.test(x)) && suite(j)) return true;
      }
      return false;
    };
    return ecrit(n) || v.length < 8 && suite(0);
  };
  const mele = (m, g, fond) => g.slice(1).some((x, i) => {
    const n = normal(x ?? "");
    if (/^(?:[·:,;]|[!?]$)/.test(n)) return true;
    if (n.includes(" · ") && !m.cites.includes(i)) return true;
    if (RE_PLACE.test(n) && /[a-zA-ZÀ-ÿ]/.test(n)) return chercher(n, fond + 2) === null && !toutEcrit(normal(n.replace(PLACES, " ")));
    if (m.cites.includes(i) || /^« [^«»]+ »$/.test(n)) return false;
    const nu = n.replace(/^(?:de |d’|que |qu’)(?=\S)/, "");
    return (DU_FRANCAIS.test(nu) || /^[a-zà-ÿœ]/.test(nu)) && !toutEcrit(n) && !toutEcrit(nu) && chercher(n, fond + 2, true) === null;
  });
  const complet = (g, fond) => g.slice(1).every((x) => {
    const n = normal((x ?? "").replace(PLACES, " ")), nu = n.replace(/^(?:de |d’|que |qu’)(?=\S)/, "");
    return sur(n) || sur(nu) || dits().has(n) || dits().has(nu) || duree(n) || chercher(n, fond + 1, true) !== null;
  });
  function parModele(t, fond, net = false) {
    const vus = /* @__PURE__ */ new Set(["", ...mots(t)]);
    let mieux = null;
    for (const w of vus) {
      for (const m2 of index.get(w) ?? []) {
        if (mieux && (m2.lettres < mieux.m.lettres || m2.lettres === mieux.m.lettres && m2.trous >= mieux.m.trous)) break;
        const g2 = m2.re.exec(t);
        if (!g2) continue;
        if (m2.lettres < 5 && !g2.slice(1).every(sur)) continue;
        if (m2.lettres < 3 && m2.heures.some((i) => !uneHeure(normal(g2[i + 1] ?? "")))) continue;
        if (m2.lettres < 3 && VERBE.test(normal(g2[1] ?? ""))) continue;
        if (m2.heures.some((i) => / · /.test(g2[i + 1] ?? ""))) continue;
        if (mele(m2, g2, fond) || net && !complet(g2, fond)) continue;
        mieux = { m: m2, g: g2 };
        break;
      }
    }
    if (!mieux) return null;
    const { m, g } = mieux;
    const bout = /^([\s\S]*\S) *([\ue100-\ue1ff]+)$/.exec(t), dernier = normal(g[g.length - 1] ?? "");
    if (bout && /[a-zA-ZÀ-ÿ]/.test(dernier) && dernier.endsWith(bout[2]) && fond < 3) {
      const r = chercher(bout[1], fond + 1, net);
      if (r !== null) return `${r} ${bout[2]}`;
    }
    const dit = m.vers.replace(/\{(@?)(\d+)\}/g, (_, quand, i) => {
      const x = g[Number(i) + 1] ?? "";
      return quand && reste.plage?.(normal(x)) || (quand ? reste.devant?.(x) ?? "" : "") + contenu(x, fond, m.heures.includes(Number(i)));
    });
    const tete2 = /^\{(\d+)\}/.exec(m.vers), mis = tete2 ? g[Number(tete2[1]) + 1] ?? "" : "";
    return tete2 && /^[A-ZÀ-Ý]/.test(t) && /^[a-zà-ÿœ]/.test(dit) && !dit.startsWith(mis) ? maj(dit) : dit;
  }
  function parListe(t, fond) {
    const v = t.split(", ");
    if (v.length > 1 && v.length < 12) {
      const r = v.map((x) => /^\d+$|^[A-Z]$|^\d{1,2}[:.]\d{2}(?:\s?[AP]M)?$/.test(x) || propres().has(x) ? x : /^(?:[6-9]|1\d|2[0-3]) ?h(?: ?\d{2})?$/.test(x) ? reste(x, true) : duree(x) ? reste(x) : chercher(x, fond + 1, true) ?? (dits().has(x) ? x : null));
      if (r.every((x) => x !== null) && r.some((x, i) => x !== v[i])) return r.join(", ");
      if (r[0] !== null && v.length > 2) {
        const suite = (i) => {
          if (i === v.length) return [];
          for (let j = v.length; j > i; j--) {
            const x = j === i + 1 ? r[i] : mot(v.slice(i, j).join(", "));
            if (x != null) {
              const y2 = suite(j);
              if (y2) return [x, ...y2];
            }
          }
          return null;
        };
        const y = suite(0);
        if (y) return y.join(", ");
      }
    }
    return null;
  }
  const ET = dico["{0} et {1}"];
  function parEt(t, fond) {
    const x = ET ? /^(.+) et (.+?)$/.exec(t) : null;
    if (!x || t.length > 240) return null;
    const un2 = (y) => propres().has(y) ? y : chercher(y, fond + 1, true) ?? (dits().has(y) ? y : null);
    const b = un2(x[2]), a = b === null ? null : x[1].split(", ").map(un2);
    return a && a.every((y) => y !== null) ? ET.replace("{0}", () => a.join(", ")).replace("{1}", () => b) : null;
  }
  function chercher(t, fond = 0, net = false) {
    if (/^\d[\d ]*,\d+(?: ?[€%])?$/.test(t)) {
      const d2 = reste(t);
      return d2 !== t ? d2 : null;
    }
    if (!t || !/[a-zA-ZÀ-ÿ]/.test(t)) return null;
    if (/(?:^|[^\d,.:]) ?0 [a-zà-ÿœ]{3,}/.test(t)) {
      const p2 = t.replace(/(^|[^\d,.:])0 ([a-zà-ÿœ]{3,})(?![a-zà-ÿœ])/g, (x, a, w) => /[sx]$/.test(w) ? x : `${a}0 ${w}s`);
      if (p2 !== t) {
        const r = chercher(p2, fond + 1, true);
        if (r !== null) return r;
      }
    }
    if (/[!?…]\.$/.test(t)) t = t.slice(0, -1);
    if (propres().has(t)) return t;
    const e = mot(t);
    if (e !== null) return e;
    const d = reste(t);
    if (d !== t) return d;
    if (fond > 3) return null;
    if (dits().has(t)) net = true;
    const bord = /^([\ue100-\ue1ff ]*)([^\ue100-\ue1ff]+?)([\ue100-\ue1ff ]*)$/.exec(t);
    if (bord && (bord[1] || bord[3])) {
      const r = mot(bord[2]);
      if (r !== null) return bord[1] + r + bord[3];
    }
    const liste = t.includes(", ") && !dits().tout ? parListe(t, fond) : null;
    if (liste !== null) return liste;
    const m = parModele(t, fond, net) ?? (/^[A-ZÀ-Ý]/.test(t) ? enTete(parModele(min(t), fond, net)) : /^[a-zà-ÿœ]/.test(t) ? enBas(parModele(maj(t), fond, net)) : null);
    if (m !== null) return m;
    const et = parEt(t, fond);
    if (et !== null) return et;
    for (const d2 of dits()) if (t.length > d2.length + 2 && t.startsWith(d2) && t[d2.length] === " ") {
      const r = chercher(t.slice(d2.length + 1), fond + 1, true);
      if (r !== null) return `${d2} ${r}`;
    }
    if (bord && (bord[1] || bord[3])) {
      const r = chercher(bord[2], fond + 1, net);
      if (r !== null) return bord[1] + r + bord[3];
    }
    const ph = parPhrases(t);
    for (const sep of [" · ", "\n", " | ", ". ", " — ", " – ", " ; ", " : "]) {
      if (sep === ". ") {
        if (ph.length > 1) {
          const r2 = ph.map((x) => chercher(x, fond + 1, net));
          if (net ? r2.every((x) => x !== null) : r2.some((x) => x !== null)) return ph.map((x, i) => r2[i] ?? x).join(" ");
        }
        continue;
      }
      if (!t.includes(sep)) continue;
      const l = t.split(sep), r = l.map((x) => chercher(x.trim(), fond + 1, net));
      if (net && r.some((x, i) => x === null && /[a-zA-ZÀ-ÿ]/.test(l[i]))) return null;
      if (r.some((x) => x !== null) && (sep !== " : " || l.length === 2)) return l.map((x, i) => r[i] ?? x).join(sep === " : " ? ": " : sep === " ; " ? "; " : sep);
    }
    const p = /^([^a-zA-ZÀ-ÿœŒ«]+)([\s\S]*?)((?: \(\+?[\d ]+\))?[^a-zA-ZÀ-ÿœŒ»?!.…)]*)$/.exec(t);
    if (p && (p[1] || p[3]) && p[2]) {
      const r = chercher(p[2], fond + 1, net);
      if (r !== null) return p[1] + r + p[3];
    }
    const f = /^(.*[^.…:!?])(\.|…|\.\.\.| :|:| !| \?)$/.exec(t);
    if (f) {
      const r = mot(f[1]) ?? parModele(f[1], fond, net);
      if (r !== null) return r + f[2].replace(/^ /, "");
    }
    const plage = /^(\d+) à (\d+)$/.exec(t);
    if (plage) return `${plage[1]}–${plage[2]}`;
    return null;
  }
  const tr = (t) => {
    const c = cache.get(t);
    if (c !== void 0) return c;
    const n = normal(t);
    let r = t;
    if (n && /[a-zA-ZÀ-ÿ]{2}|^[àÀ]|^[A-Z]-\d|^\d[\d ]*,\d+(?: ?[€%])?$/.test(n) && !propres().has(n)) {
      const x = chercher(n);
      if (x === null) {
        if (!RE_PLACE.test(n) && !dits().has(n)) manques.set(n, (manques.get(n) ?? 0) + 1);
      } else r = /^\s*/.exec(t)[0] + x + /\s*$/.exec(t)[0];
    }
    if (cache.size > 6e3) cache.clear();
    cache.set(t, r);
    return r;
  };
  return { tr, sens: (t, quoi) => exact.get(`${normal(t)}|${quoi}`) ?? tr(t), phrase: (t) => chercher(normal(t)), manques, oublier: () => cache.clear() };
}

// src/langues/notifier.ts
var TOUT = { tout: true, has: () => true, [Symbol.iterator]: function* () {
} };
var citer = (l) => (t) => l === "es" ? `«${t}»` : l === "de" ? `„${t}“` : `“${t}”`;
function dire(dicos, texte, ou) {
  const l = (ou ?? "fr").slice(0, 2).toLowerCase(), d = dicos[l];
  if (!d || !texte) return texte;
  let lieu = ou;
  try {
    new Intl.DateTimeFormat(lieu);
  } catch {
    lieu = l;
  }
  const t = traducteur(d, () => /* @__PURE__ */ new Set(), datesDites(lieu), (x) => sansMajuscule(x, l), () => TOUT, citer(l));
  try {
    const p = parPhrases(texte).map((x) => t.phrase(x));
    return p.every((x) => x !== null) ? p.join(" ") : texte;
  } finally {
    datesDites(null);
  }
}

// <stdin>
var DICOS = { "en": { "À deux": "For two", "Téléphone": "Phone", "On porte !": "Let’s carry!", "Sortir de la partie ?": "Leave the game?", "Abandonner la partie ?": "Give up the game?", "Fermer la partie ?": "Close the game?", "Égalité !": "It’s a tie!", "À essayer seul": "Try it alone", "Avec un proche": "With someone", "Soirée en direct": "Live evening", "Jouer ensemble": "Play together", "Bravo, gagné !": "Well done, you won!", "Qui de nous… ?": "Who among us…?", "Tu préfères ?": "Would you rather?", "T’avoues ou pas ?": "Do you own up?", "Donne les rôles": "Hand out the roles", "C’est grave ou pas ?": "Serious or not?", "Qui me connaît ?": "Who knows me?", "Qui veux-tu inviter ?": "Who do you want to invite?", "Avec qui tester ce jeu à deux ?": "Who do you want to try this two-player game with?", "Pas facile, ces dessins !": "Not easy, those drawings!", "Chefs-d’œuvre terminés !": "Masterpieces finished!", "Tes bateaux": "Your ships", "Puissance 4": "Connect 4", "Morpion": "Tic-tac-toe", "Bataille navale": "Battleship", "Qui de nous ?": "Who among us?", "Devine l’année": "Guess the year", "La tour": "The Tower", "Moitié-moitié": "Half-and-half", "Un proche": "Someone", "Une photo": "A photo", "{0} te confie une tâche": "{0} gave you a task", "{0} a commenté ta publication": "{0} commented on your post", "{0} a répondu à ton commentaire": "{0} replied to your comment", "{0} a répondu sous ta publication": "{0} replied under your post", "{0} te fait un câlin": "{0} is sending you a hug", "{0} te fait un bisou": "{0} is sending you a kiss", "{0} croit en toi": "{0} believes in you", "{0} pense à toi": "{0} is thinking of you", "{0} t’a laissé un mot": "{0} left you a note", "Un câlin en retour ?": "A hug back?", "Un bisou en retour ?": "A kiss back?", "Tu vas y arriver, {0}.": "You’ve got this, {0}.", "Un petit mot t’attend dans Nidoo.": "A little note is waiting for you in Nidoo.", "Nouvelle photo dans la maison": "New photo in the home", "Un dessin pour toute la maison": "A drawing for the whole home", "{0} t’envoie une photo": "{0} sent you a photo", "{0} a dessiné pour toi": "{0} drew something for you", "{0} l’a partagée avec tout le monde.": "{0} shared it with everyone.", "Viens voir ce que {0} a dessiné pour vous.": "Come and see what {0} drew for you.", "Ouvre Nidoo pour la voir.": "Open Nidoo to see it.", "Viens voir le résultat !": "Come and see it!", "{0} t’invite à jouer": "{0} invites you to play", "Une partie de « {0} » en direct, ça te dit ?": "Fancy a live game of “{0}”?", "{0} a lancé le mot mystère": "{0} started the mystery word", "Mot mystère · dernier essai": "Mystery word · last try", "Mot mystère · encore {0} essais": "Mystery word · {0} tries left", "Il vous reste 5 essais pour le trouver ensemble.": "You have 5 tries left to find it together.", "{0} vient de jouer.": "{0} just played.", "Une dernière idée ?": "One last idea?", "Quel mot proposes-tu ?": "What word do you suggest?", "{0} souhaite rejoindre ta maison": "{0} would like to join your home", "Ouvre la demande pour l’accepter ou la refuser.": "Open the request to accept or decline it.", "{0} te fait un petit signe": "{0} is waving at you", "Sa demande est toujours en attente.": "The request is still pending.", "Appuie pour répondre.": "Tap to answer.", "Ta demande est acceptée !": "Your request has been accepted!", "Tu peux entrer dans la maison.": "You can enter the home.", "{0} a ouvert la fiche {1}": "{0} opened {1}’s card", "{0} propose une modification": "{0} suggests a change", "Premier accès avec ce code.": "First access with this code.", "Sur la fiche {0}.": "On {0}’s card.", "Rien ne change sans ta réponse.": "Nothing changes without your answer.", "Quelqu’un a ouvert ton lien": "Someone opened your link", "Les deux maisons sont reliées": "The two homes are linked", "{0} te propose un planning de garde": "{0} suggests a custody schedule", "{0} te propose un nouveau planning de garde": "{0} suggests a new custody schedule", "{0} propose de changer deux dates": "{0} suggests changing two dates", "{0} propose de changer une date": "{0} suggests changing a date", "{0} propose un autre planning": "{0} suggests another schedule", "{0} propose d’autres dates": "{0} suggests other dates", "{0} propose une autre date": "{0} suggests another date", "Planning {0}": "{0}’s schedule", "Rappel : proposition {0}": "Reminder: {0}’s suggestion", "{0} a accepté le planning": "{0} accepted the schedule", "{0} a accepté le changement": "{0} accepted the change", "{0} a décliné ta proposition": "{0} declined your suggestion", "{0} a retiré sa demande": "{0} withdrew the request", "{0} a mis fin au partage du planning": "{0} stopped sharing the schedule", "Est-ce bien {0} ?": "Is it {0}?", "Demande-lui son code, puis écris-le ici pour valider son accès.": "Ask for the code, then type it here to confirm the access.", "{0} et toi partagez maintenant le même planning de garde.": "You and {0} now share the same custody schedule.", "{0} reste dans ta maison Nidoo.": "{0} stays in your Nidoo home.", "L’historique est gardé dans Nidoo.": "The history is kept in Nidoo.", "Vous avez maintenant le même planning pour {0}.": "You now have the same schedule for {0}.", "{0} t’a laissé un mot.": "{0} left you a note.", "Rien n’a changé pour {0}.": "Nothing has changed for {0}.", "Tu n’as plus à répondre.": "You no longer need to answer.", "La proposition {0} attend ta réponse.": "{0}’s suggestion is waiting for your answer.", "Pour {0}.": "For {0}.", "Ces dates te conviennent ?": "Do these dates suit you?", "Cette date te convient ?": "Does this date suit you?", "Es-tu d’accord ?": "Do you agree?", "{0} dormira {1} chez toi.": "{0} will sleep at yours {1}.", "{0} dormira {1} chez {2}.": "{0} will sleep at {2}’s {1}.", "{0} dormira {1} chez toi et {2} chez {3}.": "{0} will sleep at yours {1} and at {3}’s {2}.", "{0} dormira {1} chez {2} et {3} chez toi.": "{0} will sleep at {2}’s {1} and at yours {3}.", "{0} dormirait {1} chez toi.": "{0} would sleep at yours {1}.", "{0} dormirait {1} chez {2}.": "{0} would sleep at {2}’s {1}.", "{0} dormirait {1} chez toi et {2} chez {3}.": "{0} would sleep at yours {1} and at {3}’s {2}.", "{0} dormirait {1} chez {2} et {3} chez toi.": "{0} would sleep at {2}’s {1} and at yours {3}.", "{0} partage les nuits avec toi": "{0} shares the nights with you", "Vous veillez à tour de rôle.": "You take turns watching over.", "Cette nuit, tu veilles sur {0} en premier.": "Tonight, you watch over {0} first.", "Ce soir, tu veilles sur {0} en premier.": "Tonight, you watch over {0} first.", "Cette nuit, {0} veille sur {1} en premier.": "Tonight, {0} watches over {1} first.", "Ce soir, {0} veille sur {1} en premier.": "Tonight, {0} watches over {1} first.", "{0} a modifié les horaires pour {1}": "{0} changed the times for {1}", "Dès la prochaine nuit, vous veillez de {0} à {1}, avec un relais à {2}.": "From the next night on, you watch over from {0} to {1}, with a handover at {2}.", "{0} a décalé le relais": "{0} moved the handover", "Dès la prochaine nuit, le relais pour {0} se fera à {1}.": "From the next night on, the handover for {0} will be at {1}.", "{0} a modifié le début de nuit": "{0} changed the start of the night", "Pour {0}, la prochaine nuit commencera à {1}.": "For {0}, the next night will start at {1}.", "{0} a modifié la fin de nuit": "{0} changed the end of the night", "Pour {0}, la prochaine nuit se terminera à {1}.": "For {0}, the next night will end at {1}.", "C’est à toi de veiller sur {0}": "It’s your turn to watch over {0}", "{0} veillait jusqu’ici.": "{0} was watching over until now.", "À toi jusqu’à {0}.": "Over to you until {0}.", "À toi de veiller sur {0} maintenant": "Your turn to watch over {0} now", "{0} vient d’inverser vos tours pour cette nuit.": "{0} just swapped your turns for tonight.", "{0} a inversé vos tours": "{0} swapped your turns", "{0} veille sur {1}.": "{0} is watching over {1}.", "{0} veille sur {1} jusqu’à {2}.": "{0} is watching over {1} until {2}.", "Tu prends le relais à {0}.": "You take over at {0}.", "Cette nuit, tu commences": "Tonight, you start", "Ce soir, tu commences": "Tonight, you start", "Cette nuit, {0} commence": "Tonight, {0} starts", "Ce soir, {0} commence": "Tonight, {0} starts", "{0} a inversé vos tours pour veiller sur {1}.": "{0} swapped your turns to watch over {1}.", "Tu veilles sur {0} jusqu’à {1}.": "You watch over {0} until {1}.", "{0} prend ensuite le relais.": "Then {0} takes over.", "Tu prends le relais à {0} pour veiller sur {1}.": "You take over at {0} to watch over {1}.", "minuit": "midnight", "Ton enfant": "Your child" }, "es": { "À deux": "En pareja", "Téléphone": "Teléfono", "On porte !": "¡A cargar!", "Sortir de la partie ?": "¿Salir de la partida?", "Abandonner la partie ?": "¿Abandonar la partida?", "Fermer la partie ?": "¿Cerrar la partida?", "Égalité !": "¡Empate!", "À essayer seul": "Para probar a solas", "Avec un proche": "Con alguien", "Soirée en direct": "Velada en directo", "Jouer ensemble": "Jugar juntos", "Bravo, gagné !": "¡Bravo, has ganado!", "Qui de nous… ?": "¿Quién de nosotros…?", "Tu préfères ?": "¿Qué prefieres?", "T’avoues ou pas ?": "¿Lo confiesas?", "Donne les rôles": "Reparte los papeles", "C’est grave ou pas ?": "¿Es grave o no?", "Qui me connaît ?": "¿Quién me conoce?", "Qui veux-tu inviter ?": "¿A quién quieres invitar?", "Avec qui tester ce jeu à deux ?": "¿Con quién probar este juego de dos?", "Pas facile, ces dessins !": "¡Nada fáciles, esos dibujos!", "Chefs-d’œuvre terminés !": "¡Obras maestras terminadas!", "Tes bateaux": "Tus barcos", "Puissance 4": "Conecta 4", "Morpion": "Tres en raya", "Bataille navale": "Batalla naval", "Qui de nous ?": "¿Quién de nosotros?", "Devine l’année": "Adivina el año", "La tour": "La torre", "Moitié-moitié": "Mitad y mitad", "Un proche": "Alguien", "Une photo": "Una foto", "{0} te confie une tâche": "{0} te encarga una tarea", "{0} a commenté ta publication": "{0} ha comentado tu publicación", "{0} a répondu à ton commentaire": "{0} ha respondido a tu comentario", "{0} a répondu sous ta publication": "{0} ha respondido en tu publicación", "{0} te fait un câlin": "{0} te da un abrazo", "{0} te fait un bisou": "{0} te manda un beso", "{0} croit en toi": "{0} cree en ti", "{0} pense à toi": "{0} piensa en ti", "{0} t’a laissé un mot": "{0} te ha dejado una notita", "Un câlin en retour ?": "¿Le devuelves el abrazo?", "Un bisou en retour ?": "¿Le devuelves el beso?", "Tu vas y arriver, {0}.": "Tú puedes, {0}.", "Un petit mot t’attend dans Nidoo.": "Te espera una notita en Nidoo.", "Nouvelle photo dans la maison": "Nueva foto en la casa", "Un dessin pour toute la maison": "Un dibujo para toda la casa", "{0} t’envoie une photo": "{0} te envía una foto", "{0} a dessiné pour toi": "{0} ha dibujado algo para ti", "{0} l’a partagée avec tout le monde.": "{0} la ha compartido con todos.", "Viens voir ce que {0} a dessiné pour vous.": "Ven a ver lo que {0} ha dibujado para vosotros.", "Ouvre Nidoo pour la voir.": "Abre Nidoo para verla.", "Viens voir le résultat !": "¡Ven a verlo!", "{0} t’invite à jouer": "{0} te invita a jugar", "Une partie de « {0} » en direct, ça te dit ?": "¿Te apetece una partida de «{0}» en directo?", "{0} a lancé le mot mystère": "{0} ha empezado la palabra misteriosa", "Mot mystère · dernier essai": "Palabra misteriosa · último intento", "Mot mystère · encore {0} essais": "Palabra misteriosa · quedan {0} intentos", "Il vous reste 5 essais pour le trouver ensemble.": "Os quedan 5 intentos para acertarla juntos.", "{0} vient de jouer.": "{0} acaba de jugar.", "Une dernière idée ?": "¿Una última idea?", "Quel mot proposes-tu ?": "¿Qué palabra propones?", "{0} souhaite rejoindre ta maison": "{0} quiere unirse a tu casa", "Ouvre la demande pour l’accepter ou la refuser.": "Abre la solicitud para aceptarla o rechazarla.", "{0} te fait un petit signe": "{0} te saluda con la mano", "Sa demande est toujours en attente.": "Su solicitud sigue pendiente.", "Appuie pour répondre.": "Toca para responder.", "Ta demande est acceptée !": "¡Han aceptado tu solicitud!", "Tu peux entrer dans la maison.": "Ya puedes entrar en la casa.", "{0} a ouvert la fiche {1}": "{0} ha abierto la ficha de {1}", "{0} propose une modification": "{0} propone un cambio", "Premier accès avec ce code.": "Primer acceso con este código.", "Sur la fiche {0}.": "En la ficha de {0}.", "Rien ne change sans ta réponse.": "Nada cambia sin tu respuesta.", "Quelqu’un a ouvert ton lien": "Alguien ha abierto tu enlace", "Les deux maisons sont reliées": "Las dos casas están vinculadas", "{0} te propose un planning de garde": "{0} te propone un calendario de custodia", "{0} te propose un nouveau planning de garde": "{0} te propone un nuevo calendario de custodia", "{0} propose de changer deux dates": "{0} propone cambiar dos fechas", "{0} propose de changer une date": "{0} propone cambiar una fecha", "{0} propose un autre planning": "{0} propone otro calendario", "{0} propose d’autres dates": "{0} propone otras fechas", "{0} propose une autre date": "{0} propone otra fecha", "Planning {0}": "Calendario de {0}", "Rappel : proposition {0}": "Recordatorio: propuesta de {0}", "{0} a accepté le planning": "{0} ha aceptado el calendario", "{0} a accepté le changement": "{0} ha aceptado el cambio", "{0} a décliné ta proposition": "{0} ha rechazado tu propuesta", "{0} a retiré sa demande": "{0} ha retirado su solicitud", "{0} a mis fin au partage du planning": "{0} ha dejado de compartir el calendario", "Est-ce bien {0} ?": "¿Es {0}?", "Demande-lui son code, puis écris-le ici pour valider son accès.": "Pídele su código y escríbelo aquí para validar su acceso.", "{0} et toi partagez maintenant le même planning de garde.": "{0} y tú compartís ahora el mismo calendario de custodia.", "{0} reste dans ta maison Nidoo.": "{0} sigue en tu casa de Nidoo.", "L’historique est gardé dans Nidoo.": "El historial se guarda en Nidoo.", "Vous avez maintenant le même planning pour {0}.": "Ahora tenéis el mismo calendario para {0}.", "{0} t’a laissé un mot.": "{0} te ha dejado una nota.", "Rien n’a changé pour {0}.": "Nada ha cambiado para {0}.", "Tu n’as plus à répondre.": "Ya no tienes que responder.", "La proposition {0} attend ta réponse.": "La propuesta de {0} espera tu respuesta.", "Pour {0}.": "Para {0}.", "Ces dates te conviennent ?": "¿Te vienen bien estas fechas?", "Cette date te convient ?": "¿Te viene bien esta fecha?", "Es-tu d’accord ?": "¿Estás de acuerdo?", "{0} dormira {1} chez toi.": "{0} dormirá en tu casa {1}.", "{0} dormira {1} chez {2}.": "{0} dormirá en casa de {2} {1}.", "{0} dormira {1} chez toi et {2} chez {3}.": "{0} dormirá en tu casa {1} y en casa de {3} {2}.", "{0} dormira {1} chez {2} et {3} chez toi.": "{0} dormirá en casa de {2} {1} y en la tuya {3}.", "{0} dormirait {1} chez toi.": "{0} dormiría en tu casa {1}.", "{0} dormirait {1} chez {2}.": "{0} dormiría en casa de {2} {1}.", "{0} dormirait {1} chez toi et {2} chez {3}.": "{0} dormiría en tu casa {1} y en casa de {3} {2}.", "{0} dormirait {1} chez {2} et {3} chez toi.": "{0} dormiría en casa de {2} {1} y en la tuya {3}.", "{0} partage les nuits avec toi": "{0} comparte las noches contigo", "Vous veillez à tour de rôle.": "Veláis por turnos.", "Cette nuit, tu veilles sur {0} en premier.": "Esta noche velas tú primero por {0}.", "Ce soir, tu veilles sur {0} en premier.": "Esta noche velas tú primero por {0}.", "Cette nuit, {0} veille sur {1} en premier.": "Esta noche {0} vela primero por {1}.", "Ce soir, {0} veille sur {1} en premier.": "Esta noche {0} vela primero por {1}.", "{0} a modifié les horaires pour {1}": "{0} ha cambiado los horarios de {1}", "Dès la prochaine nuit, vous veillez de {0} à {1}, avec un relais à {2}.": "Desde la próxima noche, veláis de {0} a {1}, con un relevo a las {2}.", "{0} a décalé le relais": "{0} ha cambiado la hora del relevo", "Dès la prochaine nuit, le relais pour {0} se fera à {1}.": "Desde la próxima noche, el relevo para {0} será a las {1}.", "{0} a modifié le début de nuit": "{0} ha cambiado el inicio de la noche", "Pour {0}, la prochaine nuit commencera à {1}.": "Para {0}, la próxima noche empezará a las {1}.", "{0} a modifié la fin de nuit": "{0} ha cambiado el final de la noche", "Pour {0}, la prochaine nuit se terminera à {1}.": "Para {0}, la próxima noche terminará a las {1}.", "C’est à toi de veiller sur {0}": "Te toca velar por {0}", "{0} veillait jusqu’ici.": "{0} velaba hasta ahora.", "À toi jusqu’à {0}.": "Te toca hasta las {0}.", "À toi de veiller sur {0} maintenant": "Ahora te toca velar por {0}", "{0} vient d’inverser vos tours pour cette nuit.": "{0} acaba de cambiar vuestros turnos de esta noche.", "{0} a inversé vos tours": "{0} ha cambiado vuestros turnos", "{0} veille sur {1}.": "{0} vela por {1}.", "{0} veille sur {1} jusqu’à {2}.": "{0} vela por {1} hasta las {2}.", "Tu prends le relais à {0}.": "Tomas el relevo a las {0}.", "Cette nuit, tu commences": "Esta noche empiezas tú", "Ce soir, tu commences": "Esta noche empiezas tú", "Cette nuit, {0} commence": "Esta noche empieza {0}", "Ce soir, {0} commence": "Esta noche empieza {0}", "{0} a inversé vos tours pour veiller sur {1}.": "{0} ha cambiado vuestros turnos para velar por {1}.", "Tu veilles sur {0} jusqu’à {1}.": "Velas por {0} hasta las {1}.", "{0} prend ensuite le relais.": "Después, {0} toma el relevo.", "Tu prends le relais à {0} pour veiller sur {1}.": "Tomas el relevo a las {0} para velar por {1}.", "minuit": "medianoche", "Ton enfant": "Tu hijo" }, "pt": { "À deux": "A dois", "Téléphone": "Telefone", "On porte !": "Vamos carregar!", "Sortir de la partie ?": "Sair da partida?", "Abandonner la partie ?": "Desistir da partida?", "Fermer la partie ?": "Fechar a partida?", "Égalité !": "Empate!", "À essayer seul": "Para testar sozinho", "Avec un proche": "Com alguém", "Soirée en direct": "Noite ao vivo", "Jouer ensemble": "Jogar juntos", "Bravo, gagné !": "Parabéns, você ganhou!", "Qui de nous… ?": "Quem de nós…?", "Tu préfères ?": "O que você prefere?", "T’avoues ou pas ?": "Você confessa?", "Donne les rôles": "Distribua os papéis", "C’est grave ou pas ?": "É grave ou não?", "Qui me connaît ?": "Quem me conhece?", "Qui veux-tu inviter ?": "Quem você quer convidar?", "Avec qui tester ce jeu à deux ?": "Com quem testar este jogo para dois?", "Pas facile, ces dessins !": "Nada fáceis, esses desenhos!", "Chefs-d’œuvre terminés !": "Obras-primas prontas!", "Tes bateaux": "Seus navios", "Puissance 4": "Lig 4", "Morpion": "Jogo da velha", "Bataille navale": "Batalha naval", "Qui de nous ?": "Quem de nós?", "Devine l’année": "Adivinhe o ano", "La tour": "A torre", "Moitié-moitié": "Meio a meio", "Un proche": "Alguém", "Une photo": "Uma foto", "{0} te confie une tâche": "{0} passou uma tarefa para você", "{0} a commenté ta publication": "{0} comentou sua publicação", "{0} a répondu à ton commentaire": "{0} respondeu ao seu comentário", "{0} a répondu sous ta publication": "{0} respondeu na sua publicação", "{0} te fait un câlin": "{0} mandou um abraço para você", "{0} te fait un bisou": "{0} mandou um beijo para você", "{0} croit en toi": "{0} acredita em você", "{0} pense à toi": "{0} está pensando em você", "{0} t’a laissé un mot": "{0} deixou um bilhetinho para você", "Un câlin en retour ?": "Que tal retribuir o abraço?", "Un bisou en retour ?": "Que tal retribuir o beijo?", "Tu vas y arriver, {0}.": "Você consegue, {0}.", "Un petit mot t’attend dans Nidoo.": "Um bilhetinho espera por você no Nidoo.", "Nouvelle photo dans la maison": "Nova foto na casa", "Un dessin pour toute la maison": "Um desenho para toda a casa", "{0} t’envoie une photo": "{0} enviou uma foto para você", "{0} a dessiné pour toi": "{0} desenhou para você", "{0} l’a partagée avec tout le monde.": "{0} compartilhou com todo mundo.", "Viens voir ce que {0} a dessiné pour vous.": "Venha ver o que {0} desenhou para vocês.", "Ouvre Nidoo pour la voir.": "Abra o Nidoo para ver.", "Viens voir le résultat !": "Venha ver o resultado!", "{0} t’invite à jouer": "{0} convida você para jogar", "Une partie de « {0} » en direct, ça te dit ?": "Que tal uma partida de “{0}” ao vivo?", "{0} a lancé le mot mystère": "{0} começou a palavra misteriosa", "Mot mystère · dernier essai": "Palavra misteriosa · última tentativa", "Mot mystère · encore {0} essais": "Palavra misteriosa · faltam {0} tentativas", "Il vous reste 5 essais pour le trouver ensemble.": "Vocês ainda têm 5 tentativas para achar juntos.", "{0} vient de jouer.": "{0} acabou de jogar.", "Une dernière idée ?": "Uma última ideia?", "Quel mot proposes-tu ?": "Que palavra você propõe?", "{0} souhaite rejoindre ta maison": "{0} quer entrar na sua casa", "Ouvre la demande pour l’accepter ou la refuser.": "Abra o pedido para aceitar ou recusar.", "{0} te fait un petit signe": "{0} está acenando para você", "Sa demande est toujours en attente.": "O pedido ainda está esperando.", "Appuie pour répondre.": "Toque para responder.", "Ta demande est acceptée !": "Seu pedido foi aceito!", "Tu peux entrer dans la maison.": "Você pode entrar na casa.", "{0} a ouvert la fiche {1}": "{0} abriu a ficha de {1}", "{0} propose une modification": "{0} propõe uma mudança", "Premier accès avec ce code.": "Primeiro acesso com este código.", "Sur la fiche {0}.": "Na ficha de {0}.", "Rien ne change sans ta réponse.": "Nada muda sem sua resposta.", "Quelqu’un a ouvert ton lien": "Alguém abriu seu link", "Les deux maisons sont reliées": "As duas casas estão ligadas", "{0} te propose un planning de garde": "{0} propõe um calendário de guarda", "{0} te propose un nouveau planning de garde": "{0} propõe um novo calendário de guarda", "{0} propose de changer deux dates": "{0} propõe mudar duas datas", "{0} propose de changer une date": "{0} propõe mudar uma data", "{0} propose un autre planning": "{0} propõe outro calendário", "{0} propose d’autres dates": "{0} propõe outras datas", "{0} propose une autre date": "{0} propõe outra data", "Planning {0}": "Calendário de {0}", "Rappel : proposition {0}": "Lembrete: proposta de {0}", "{0} a accepté le planning": "{0} aceitou o calendário", "{0} a accepté le changement": "{0} aceitou a mudança", "{0} a décliné ta proposition": "{0} recusou sua proposta", "{0} a retiré sa demande": "{0} retirou o pedido", "{0} a mis fin au partage du planning": "{0} parou de compartilhar o calendário", "Est-ce bien {0} ?": "É {0} mesmo?", "Demande-lui son code, puis écris-le ici pour valider son accès.": "Peça o código e escreva aqui para validar o acesso.", "{0} et toi partagez maintenant le même planning de garde.": "Você e {0} agora compartilham o mesmo calendário de guarda.", "{0} reste dans ta maison Nidoo.": "{0} continua na sua casa do Nidoo.", "L’historique est gardé dans Nidoo.": "O histórico fica guardado no Nidoo.", "Vous avez maintenant le même planning pour {0}.": "Agora vocês têm o mesmo calendário para {0}.", "{0} t’a laissé un mot.": "{0} deixou um recado para você.", "Rien n’a changé pour {0}.": "Nada mudou para {0}.", "Tu n’as plus à répondre.": "Você não precisa mais responder.", "La proposition {0} attend ta réponse.": "A proposta de {0} espera sua resposta.", "Pour {0}.": "Para {0}.", "Ces dates te conviennent ?": "Essas datas são boas para você?", "Cette date te convient ?": "Essa data é boa para você?", "Es-tu d’accord ?": "Você concorda?", "{0} dormira {1} chez toi.": "{0} vai dormir na sua casa {1}.", "{0} dormira {1} chez {2}.": "{0} vai dormir na casa de {2} {1}.", "{0} dormira {1} chez toi et {2} chez {3}.": "{0} vai dormir na sua casa {1} e na casa de {3} {2}.", "{0} dormira {1} chez {2} et {3} chez toi.": "{0} vai dormir na casa de {2} {1} e na sua {3}.", "{0} dormirait {1} chez toi.": "{0} dormiria na sua casa {1}.", "{0} dormirait {1} chez {2}.": "{0} dormiria na casa de {2} {1}.", "{0} dormirait {1} chez toi et {2} chez {3}.": "{0} dormiria na sua casa {1} e na casa de {3} {2}.", "{0} dormirait {1} chez {2} et {3} chez toi.": "{0} dormiria na casa de {2} {1} e na sua {3}.", "{0} partage les nuits avec toi": "{0} divide as noites com você", "Vous veillez à tour de rôle.": "Vocês se revezam para cuidar.", "Cette nuit, tu veilles sur {0} en premier.": "Nesta noite, você cuida de {0} primeiro.", "Ce soir, tu veilles sur {0} en premier.": "Hoje à noite, você cuida de {0} primeiro.", "Cette nuit, {0} veille sur {1} en premier.": "Nesta noite, {0} cuida de {1} primeiro.", "Ce soir, {0} veille sur {1} en premier.": "Hoje à noite, {0} cuida de {1} primeiro.", "{0} a modifié les horaires pour {1}": "{0} mudou os horários de {1}", "Dès la prochaine nuit, vous veillez de {0} à {1}, avec un relais à {2}.": "A partir da próxima noite, vocês cuidam das {0} às {1}, com troca às {2}.", "{0} a décalé le relais": "{0} mudou o horário da troca", "Dès la prochaine nuit, le relais pour {0} se fera à {1}.": "A partir da próxima noite, a troca para {0} será às {1}.", "{0} a modifié le début de nuit": "{0} mudou o início da noite", "Pour {0}, la prochaine nuit commencera à {1}.": "Para {0}, a próxima noite começa às {1}.", "{0} a modifié la fin de nuit": "{0} mudou o fim da noite", "Pour {0}, la prochaine nuit se terminera à {1}.": "Para {0}, a próxima noite termina às {1}.", "C’est à toi de veiller sur {0}": "É sua vez de cuidar de {0}", "{0} veillait jusqu’ici.": "{0} cuidou até agora.", "À toi jusqu’à {0}.": "Agora é com você até as {0}.", "À toi de veiller sur {0} maintenant": "Agora é sua vez de cuidar de {0}", "{0} vient d’inverser vos tours pour cette nuit.": "{0} acabou de trocar os turnos de vocês nesta noite.", "{0} a inversé vos tours": "{0} trocou os turnos de vocês", "{0} veille sur {1}.": "{0} cuida de {1}.", "{0} veille sur {1} jusqu’à {2}.": "{0} cuida de {1} até as {2}.", "Tu prends le relais à {0}.": "Você assume às {0}.", "Cette nuit, tu commences": "Nesta noite, você começa", "Ce soir, tu commences": "Hoje à noite, você começa", "Cette nuit, {0} commence": "Nesta noite, {0} começa", "Ce soir, {0} commence": "Hoje à noite, {0} começa", "{0} a inversé vos tours pour veiller sur {1}.": "{0} trocou os turnos de vocês para cuidar de {1}.", "Tu veilles sur {0} jusqu’à {1}.": "Você cuida de {0} até as {1}.", "{0} prend ensuite le relais.": "Depois, {0} assume.", "Tu prends le relais à {0} pour veiller sur {1}.": "Você assume às {0} para cuidar de {1}.", "minuit": "meia-noite", "Ton enfant": "Seu filho" }, "it": { "À deux": "In due", "Téléphone": "Telefono", "On porte !": "Si porta!", "Sortir de la partie ?": "Uscire dalla partita?", "Abandonner la partie ?": "Abbandonare la partita?", "Fermer la partie ?": "Chiudere la partita?", "Égalité !": "Pareggio!", "À essayer seul": "Da provare da soli", "Avec un proche": "Con qualcuno", "Soirée en direct": "Serata in diretta", "Jouer ensemble": "Giocare insieme", "Bravo, gagné !": "Bravo, hai vinto!", "Qui de nous… ?": "Chi di noi…?", "Tu préfères ?": "Cosa preferisci?", "T’avoues ou pas ?": "Lo confessi?", "Donne les rôles": "Assegna i ruoli", "C’est grave ou pas ?": "È grave o no?", "Qui me connaît ?": "Chi mi conosce?", "Qui veux-tu inviter ?": "Chi vuoi invitare?", "Avec qui tester ce jeu à deux ?": "Con chi provare questo gioco a due?", "Pas facile, ces dessins !": "Non facili, quei disegni!", "Chefs-d’œuvre terminés !": "Capolavori finiti!", "Tes bateaux": "Le tue navi", "Puissance 4": "Forza 4", "Morpion": "Tris", "Bataille navale": "Battaglia navale", "Qui de nous ?": "Chi di noi?", "Devine l’année": "Indovina l’anno", "La tour": "La torre", "Moitié-moitié": "Metà e metà", "Un proche": "Qualcuno", "Une photo": "Una foto", "{0} te confie une tâche": "{0} ti affida un compito", "{0} a commenté ta publication": "{0} ha commentato il tuo post", "{0} a répondu à ton commentaire": "{0} ha risposto al tuo commento", "{0} a répondu sous ta publication": "{0} ha risposto sotto il tuo post", "{0} te fait un câlin": "{0} ti abbraccia", "{0} te fait un bisou": "{0} ti manda un bacio", "{0} croit en toi": "{0} crede in te", "{0} pense à toi": "{0} ti pensa", "{0} t’a laissé un mot": "{0} ti ha lasciato un bigliettino", "Un câlin en retour ?": "Un abbraccio in cambio?", "Un bisou en retour ?": "Un bacio in cambio?", "Tu vas y arriver, {0}.": "Ce la farai, {0}.", "Un petit mot t’attend dans Nidoo.": "Un bigliettino ti aspetta in Nidoo.", "Nouvelle photo dans la maison": "Nuova foto in casa", "Un dessin pour toute la maison": "Un disegno per tutta la casa", "{0} t’envoie une photo": "{0} ti invia una foto", "{0} a dessiné pour toi": "{0} ha disegnato per te", "{0} l’a partagée avec tout le monde.": "{0} l’ha condivisa con tutti.", "Viens voir ce que {0} a dessiné pour vous.": "Vieni a vedere che cosa ha disegnato {0} per voi.", "Ouvre Nidoo pour la voir.": "Apri Nidoo per vederla.", "Viens voir le résultat !": "Vieni a vedere il risultato!", "{0} t’invite à jouer": "{0} ti invita a giocare", "Une partie de « {0} » en direct, ça te dit ?": "Ti va una partita a “{0}” in diretta?", "{0} a lancé le mot mystère": "{0} ha iniziato la parola misteriosa", "Mot mystère · dernier essai": "Parola misteriosa · ultimo tentativo", "Mot mystère · encore {0} essais": "Parola misteriosa · ancora {0} tentativi", "Il vous reste 5 essais pour le trouver ensemble.": "Vi restano 5 tentativi per trovarla insieme.", "{0} vient de jouer.": "{0} ha appena giocato.", "Une dernière idée ?": "Un’ultima idea?", "Quel mot proposes-tu ?": "Che parola proponi?", "{0} souhaite rejoindre ta maison": "{0} vorrebbe unirsi alla tua casa", "Ouvre la demande pour l’accepter ou la refuser.": "Apri la richiesta per accettarla o rifiutarla.", "{0} te fait un petit signe": "{0} ti fa un cenno", "Sa demande est toujours en attente.": "La sua richiesta è ancora in attesa.", "Appuie pour répondre.": "Tocca per rispondere.", "Ta demande est acceptée !": "La tua richiesta è stata accettata!", "Tu peux entrer dans la maison.": "Puoi entrare nella casa.", "{0} a ouvert la fiche {1}": "{0} ha aperto la scheda di {1}", "{0} propose une modification": "{0} propone una modifica", "Premier accès avec ce code.": "Primo accesso con questo codice.", "Sur la fiche {0}.": "Sulla scheda di {0}.", "Rien ne change sans ta réponse.": "Non cambia niente senza la tua risposta.", "Quelqu’un a ouvert ton lien": "Qualcuno ha aperto il tuo link", "Les deux maisons sont reliées": "Le due case sono collegate", "{0} te propose un planning de garde": "{0} ti propone un calendario di affido", "{0} te propose un nouveau planning de garde": "{0} ti propone un nuovo calendario di affido", "{0} propose de changer deux dates": "{0} propone di cambiare due date", "{0} propose de changer une date": "{0} propone di cambiare una data", "{0} propose un autre planning": "{0} propone un altro calendario", "{0} propose d’autres dates": "{0} propone altre date", "{0} propose une autre date": "{0} propone un’altra data", "Planning {0}": "Calendario di {0}", "Rappel : proposition {0}": "Promemoria: proposta di {0}", "{0} a accepté le planning": "{0} ha accettato il calendario", "{0} a accepté le changement": "{0} ha accettato il cambiamento", "{0} a décliné ta proposition": "{0} ha rifiutato la tua proposta", "{0} a retiré sa demande": "{0} ha ritirato la richiesta", "{0} a mis fin au partage du planning": "{0} ha interrotto la condivisione del calendario", "Est-ce bien {0} ?": "È proprio {0}?", "Demande-lui son code, puis écris-le ici pour valider son accès.": "Chiedi il codice, poi scrivilo qui per confermare l’accesso.", "{0} et toi partagez maintenant le même planning de garde.": "Tu e {0} ora condividete lo stesso calendario di affido.", "{0} reste dans ta maison Nidoo.": "{0} resta nella tua casa Nidoo.", "L’historique est gardé dans Nidoo.": "La cronologia è conservata in Nidoo.", "Vous avez maintenant le même planning pour {0}.": "Ora avete lo stesso calendario per {0}.", "{0} t’a laissé un mot.": "{0} ti ha lasciato un messaggio.", "Rien n’a changé pour {0}.": "Non è cambiato niente per {0}.", "Tu n’as plus à répondre.": "Non devi più rispondere.", "La proposition {0} attend ta réponse.": "La proposta di {0} aspetta la tua risposta.", "Pour {0}.": "Per {0}.", "Ces dates te conviennent ?": "Queste date ti vanno bene?", "Cette date te convient ?": "Questa data ti va bene?", "Es-tu d’accord ?": "Sei d’accordo?", "{0} dormira {1} chez toi.": "{0} dormirà da te {1}.", "{0} dormira {1} chez {2}.": "{0} dormirà da {2} {1}.", "{0} dormira {1} chez toi et {2} chez {3}.": "{0} dormirà da te {1} e da {3} {2}.", "{0} dormira {1} chez {2} et {3} chez toi.": "{0} dormirà da {2} {1} e da te {3}.", "{0} dormirait {1} chez toi.": "{0} dormirebbe da te {1}.", "{0} dormirait {1} chez {2}.": "{0} dormirebbe da {2} {1}.", "{0} dormirait {1} chez toi et {2} chez {3}.": "{0} dormirebbe da te {1} e da {3} {2}.", "{0} dormirait {1} chez {2} et {3} chez toi.": "{0} dormirebbe da {2} {1} e da te {3}.", "{0} partage les nuits avec toi": "{0} condivide le notti con te", "Vous veillez à tour de rôle.": "Vegliate a turno.", "Cette nuit, tu veilles sur {0} en premier.": "Stanotte vegli tu per primo su {0}.", "Ce soir, tu veilles sur {0} en premier.": "Stasera vegli tu per primo su {0}.", "Cette nuit, {0} veille sur {1} en premier.": "Stanotte {0} veglia per primo su {1}.", "Ce soir, {0} veille sur {1} en premier.": "Stasera {0} veglia per primo su {1}.", "{0} a modifié les horaires pour {1}": "{0} ha modificato gli orari per {1}", "Dès la prochaine nuit, vous veillez de {0} à {1}, avec un relais à {2}.": "Dalla prossima notte vegliate dalle {0} alle {1}, con il cambio alle {2}.", "{0} a décalé le relais": "{0} ha spostato il cambio", "Dès la prochaine nuit, le relais pour {0} se fera à {1}.": "Dalla prossima notte il cambio per {0} sarà alle {1}.", "{0} a modifié le début de nuit": "{0} ha modificato l’inizio della notte", "Pour {0}, la prochaine nuit commencera à {1}.": "Per {0}, la prossima notte comincerà alle {1}.", "{0} a modifié la fin de nuit": "{0} ha modificato la fine della notte", "Pour {0}, la prochaine nuit se terminera à {1}.": "Per {0}, la prossima notte finirà alle {1}.", "C’est à toi de veiller sur {0}": "Tocca a te vegliare su {0}", "{0} veillait jusqu’ici.": "Finora vegliava {0}.", "À toi jusqu’à {0}.": "Tocca a te fino alle {0}.", "À toi de veiller sur {0} maintenant": "Ora tocca a te vegliare su {0}", "{0} vient d’inverser vos tours pour cette nuit.": "{0} ha appena scambiato i vostri turni per stanotte.", "{0} a inversé vos tours": "{0} ha scambiato i vostri turni", "{0} veille sur {1}.": "{0} veglia su {1}.", "{0} veille sur {1} jusqu’à {2}.": "{0} veglia su {1} fino alle {2}.", "Tu prends le relais à {0}.": "Dai il cambio alle {0}.", "Cette nuit, tu commences": "Stanotte cominci tu", "Ce soir, tu commences": "Stasera cominci tu", "Cette nuit, {0} commence": "Stanotte comincia {0}", "Ce soir, {0} commence": "Stasera comincia {0}", "{0} a inversé vos tours pour veiller sur {1}.": "{0} ha scambiato i vostri turni per vegliare su {1}.", "Tu veilles sur {0} jusqu’à {1}.": "Vegli su {0} fino alle {1}.", "{0} prend ensuite le relais.": "Poi {0} dà il cambio.", "Tu prends le relais à {0} pour veiller sur {1}.": "Dai il cambio alle {0} per vegliare su {1}.", "minuit": "mezzanotte", "Ton enfant": "Tuo figlio" }, "de": { "À deux": "Zu zweit", "Téléphone": "Telefon", "On porte !": "Wir tragen!", "Sortir de la partie ?": "Spiel verlassen?", "Abandonner la partie ?": "Spiel aufgeben?", "Fermer la partie ?": "Spiel schließen?", "Égalité !": "Unentschieden!", "À essayer seul": "Allein ausprobieren", "Avec un proche": "Zu zweit", "Soirée en direct": "Live-Abend", "Jouer ensemble": "Zusammen spielen", "Bravo, gagné !": "Bravo, gewonnen!", "Qui de nous… ?": "Wer von uns…?", "Tu préfères ?": "Was ist dir lieber?", "T’avoues ou pas ?": "Gibst du’s zu?", "Donne les rôles": "Verteile die Rollen", "C’est grave ou pas ?": "Schlimm oder nicht?", "Qui me connaît ?": "Wer kennt mich?", "Qui veux-tu inviter ?": "Wen möchtest du einladen?", "Avec qui tester ce jeu à deux ?": "Mit wem möchtest du dieses Zweierspiel testen?", "Pas facile, ces dessins !": "Gar nicht leicht, diese Zeichnungen!", "Chefs-d’œuvre terminés !": "Meisterwerke fertig!", "Tes bateaux": "Deine Schiffe", "Puissance 4": "Vier gewinnt", "Morpion": "Tic-Tac-Toe", "Bataille navale": "Schiffe versenken", "Qui de nous ?": "Wer von uns?", "Devine l’année": "Rate das Jahr", "La tour": "Der Turm", "Moitié-moitié": "Halb-halb", "Un proche": "Jemand", "Une photo": "Ein Foto", "{0} te confie une tâche": "{0} gibt dir eine Aufgabe", "{0} a commenté ta publication": "{0} hat deinen Beitrag kommentiert", "{0} a répondu à ton commentaire": "{0} hat auf deinen Kommentar geantwortet", "{0} a répondu sous ta publication": "{0} hat unter deinem Beitrag geantwortet", "{0} te fait un câlin": "{0} umarmt dich", "{0} te fait un bisou": "{0} schickt dir einen Kuss", "{0} croit en toi": "{0} glaubt an dich", "{0} pense à toi": "{0} denkt an dich", "{0} t’a laissé un mot": "{0} hat dir ein Zettelchen geschrieben", "Un câlin en retour ?": "Eine Umarmung zurück?", "Un bisou en retour ?": "Ein Kuss zurück?", "Tu vas y arriver, {0}.": "Du schaffst das, {0}.", "Un petit mot t’attend dans Nidoo.": "In Nidoo wartet ein Zettelchen auf dich.", "Nouvelle photo dans la maison": "Neues Foto im Zuhause", "Un dessin pour toute la maison": "Eine Zeichnung für alle zu Hause", "{0} t’envoie une photo": "{0} schickt dir ein Foto", "{0} a dessiné pour toi": "{0} hat etwas für dich gezeichnet", "{0} l’a partagée avec tout le monde.": "{0} hat es mit allen geteilt.", "Viens voir ce que {0} a dessiné pour vous.": "Schau, was {0} für euch gezeichnet hat.", "Ouvre Nidoo pour la voir.": "Öffne Nidoo, um es zu sehen.", "Viens voir le résultat !": "Schau dir das Ergebnis an!", "{0} t’invite à jouer": "{0} lädt dich zum Spielen ein", "Une partie de « {0} » en direct, ça te dit ?": "Lust auf eine Live-Runde „{0}“?", "{0} a lancé le mot mystère": "{0} hat das Rätselwort gestartet", "Mot mystère · dernier essai": "Rätselwort · letzter Versuch", "Mot mystère · encore {0} essais": "Rätselwort · noch {0} Versuche", "Il vous reste 5 essais pour le trouver ensemble.": "Ihr habt noch 5 Versuche, um es gemeinsam zu finden.", "{0} vient de jouer.": "{0} hat gerade gespielt.", "Une dernière idée ?": "Eine letzte Idee?", "Quel mot proposes-tu ?": "Welches Wort schlägst du vor?", "{0} souhaite rejoindre ta maison": "{0} möchte in dein Zuhause kommen", "Ouvre la demande pour l’accepter ou la refuser.": "Öffne die Anfrage, um sie anzunehmen oder abzulehnen.", "{0} te fait un petit signe": "{0} winkt dir zu", "Sa demande est toujours en attente.": "Die Anfrage ist noch offen.", "Appuie pour répondre.": "Tippe, um zu antworten.", "Ta demande est acceptée !": "Deine Anfrage wurde angenommen!", "Tu peux entrer dans la maison.": "Du kannst das Zuhause betreten.", "{0} a ouvert la fiche {1}": "{0} hat das Blatt von {1} geöffnet", "{0} propose une modification": "{0} schlägt eine Änderung vor", "Premier accès avec ce code.": "Erster Zugriff mit diesem Code.", "Sur la fiche {0}.": "Auf dem Blatt von {0}.", "Rien ne change sans ta réponse.": "Ohne deine Antwort ändert sich nichts.", "Quelqu’un a ouvert ton lien": "Jemand hat deinen Link geöffnet", "Les deux maisons sont reliées": "Die beiden Zuhause sind verbunden", "{0} te propose un planning de garde": "{0} schlägt dir einen Betreuungsplan vor", "{0} te propose un nouveau planning de garde": "{0} schlägt dir einen neuen Betreuungsplan vor", "{0} propose de changer deux dates": "{0} möchte zwei Tage ändern", "{0} propose de changer une date": "{0} möchte einen Tag ändern", "{0} propose un autre planning": "{0} schlägt einen anderen Plan vor", "{0} propose d’autres dates": "{0} schlägt andere Tage vor", "{0} propose une autre date": "{0} schlägt einen anderen Tag vor", "Planning {0}": "Plan von {0}", "Rappel : proposition {0}": "Erinnerung: Vorschlag von {0}", "{0} a accepté le planning": "{0} hat den Plan angenommen", "{0} a accepté le changement": "{0} hat die Änderung angenommen", "{0} a décliné ta proposition": "{0} hat deinen Vorschlag abgelehnt", "{0} a retiré sa demande": "{0} hat die Anfrage zurückgezogen", "{0} a mis fin au partage du planning": "{0} teilt den Plan nicht mehr", "Est-ce bien {0} ?": "Ist es wirklich {0}?", "Demande-lui son code, puis écris-le ici pour valider son accès.": "Frag nach dem Code und gib ihn hier ein, um den Zugang zu bestätigen.", "{0} et toi partagez maintenant le même planning de garde.": "Du und {0} teilt jetzt denselben Betreuungsplan.", "{0} reste dans ta maison Nidoo.": "{0} bleibt in deinem Nidoo-Zuhause.", "L’historique est gardé dans Nidoo.": "Der Verlauf bleibt in Nidoo.", "Vous avez maintenant le même planning pour {0}.": "Ihr habt jetzt denselben Plan für {0}.", "{0} t’a laissé un mot.": "{0} hat dir eine Nachricht hinterlassen.", "Rien n’a changé pour {0}.": "Für {0} hat sich nichts geändert.", "Tu n’as plus à répondre.": "Du musst nicht mehr antworten.", "La proposition {0} attend ta réponse.": "Der Vorschlag von {0} wartet auf deine Antwort.", "Pour {0}.": "Für {0}.", "Ces dates te conviennent ?": "Passen dir diese Tage?", "Cette date te convient ?": "Passt dir dieser Tag?", "Es-tu d’accord ?": "Bist du einverstanden?", "{0} dormira {1} chez toi.": "{0} schläft {1} bei dir.", "{0} dormira {1} chez {2}.": "{0} schläft {1} bei {2}.", "{0} dormira {1} chez toi et {2} chez {3}.": "{0} schläft {1} bei dir und {2} bei {3}.", "{0} dormira {1} chez {2} et {3} chez toi.": "{0} schläft {1} bei {2} und {3} bei dir.", "{0} dormirait {1} chez toi.": "{0} würde {1} bei dir schlafen.", "{0} dormirait {1} chez {2}.": "{0} würde {1} bei {2} schlafen.", "{0} dormirait {1} chez toi et {2} chez {3}.": "{0} würde {1} bei dir und {2} bei {3} schlafen.", "{0} dormirait {1} chez {2} et {3} chez toi.": "{0} würde {1} bei {2} und {3} bei dir schlafen.", "{0} partage les nuits avec toi": "{0} teilt sich die Nächte mit dir", "Vous veillez à tour de rôle.": "Ihr wacht abwechselnd.", "Cette nuit, tu veilles sur {0} en premier.": "Heute Nacht wachst du zuerst über {0}.", "Ce soir, tu veilles sur {0} en premier.": "Heute Abend wachst du zuerst über {0}.", "Cette nuit, {0} veille sur {1} en premier.": "Heute Nacht wacht {0} zuerst über {1}.", "Ce soir, {0} veille sur {1} en premier.": "Heute Abend wacht {0} zuerst über {1}.", "{0} a modifié les horaires pour {1}": "{0} hat die Zeiten für {1} geändert", "Dès la prochaine nuit, vous veillez de {0} à {1}, avec un relais à {2}.": "Ab der nächsten Nacht wacht ihr von {0} bis {1}, mit Wechsel um {2}.", "{0} a décalé le relais": "{0} hat den Wechsel verschoben", "Dès la prochaine nuit, le relais pour {0} se fera à {1}.": "Ab der nächsten Nacht ist der Wechsel für {0} um {1}.", "{0} a modifié le début de nuit": "{0} hat den Beginn der Nacht geändert", "Pour {0}, la prochaine nuit commencera à {1}.": "Für {0} beginnt die nächste Nacht um {1}.", "{0} a modifié la fin de nuit": "{0} hat das Ende der Nacht geändert", "Pour {0}, la prochaine nuit se terminera à {1}.": "Für {0} endet die nächste Nacht um {1}.", "C’est à toi de veiller sur {0}": "Du bist dran, über {0} zu wachen", "{0} veillait jusqu’ici.": "Bis jetzt hat {0} gewacht.", "À toi jusqu’à {0}.": "Jetzt bist du dran, bis {0}.", "À toi de veiller sur {0} maintenant": "Jetzt wachst du über {0}", "{0} vient d’inverser vos tours pour cette nuit.": "{0} hat eure Reihenfolge für heute Nacht getauscht.", "{0} a inversé vos tours": "{0} hat eure Reihenfolge getauscht", "{0} veille sur {1}.": "{0} wacht über {1}.", "{0} veille sur {1} jusqu’à {2}.": "{0} wacht bis {2} über {1}.", "Tu prends le relais à {0}.": "Du übernimmst um {0}.", "Cette nuit, tu commences": "Heute Nacht fängst du an", "Ce soir, tu commences": "Heute Abend fängst du an", "Cette nuit, {0} commence": "Heute Nacht fängt {0} an", "Ce soir, {0} commence": "Heute Abend fängt {0} an", "{0} a inversé vos tours pour veiller sur {1}.": "{0} hat eure Reihenfolge für {1} getauscht.", "Tu veilles sur {0} jusqu’à {1}.": "Du wachst bis {1} über {0}.", "{0} prend ensuite le relais.": "Danach übernimmt {0}.", "Tu prends le relais à {0} pour veiller sur {1}.": "Du übernimmst um {0} und wachst über {1}.", "minuit": "Mitternacht", "Ton enfant": "Dein Kind" } };
var dire2 = (t, ou) => dire(DICOS, t, ou);
export {
  dire2 as dire
};
