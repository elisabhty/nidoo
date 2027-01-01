import Foundation

// Ce que Siri peut entendre → ce qui doit s'écrire. Les courses (DitSiri.swift), et le reste par le cerveau de l'appli lu comme
// sur l'iPhone (Cerveau.swift, JavaScriptCore) :
//     swiftc ios/App/Partage/DitSiri.swift ios/App/Partage/Cerveau.swift ios/App/Partage/RappelTache.swift ios/App/Partage/Langue.swift ci/siri/essais.swift && ./essais ios/App/Partage/cerveau.js

/// Le vrai (Partage.swift) parle à l'iPhone ; ici, juste de quoi compiler.
enum Partage { static func texte(_ k: String) -> String? { nil } }
enum Coffre { static func lire(_ k: String) -> Data? { nil }; @discardableResult static func ecrire(_ k: String, _ d: Data?) -> Bool { false } }
@main
struct Essais {
    static func main() {
        Langue.forcee = "fr"
        let cas: [(String, [String])] = [
            ("une mangue", ["Mangue"]),
            ("Mangue", ["Mangue"]),
            ("rajoute une mangue dans les courses", ["Mangue"]),
            ("Ajoute une mangue à ma liste de courses dans NIDOO", ["Mangue"]),
            ("ajoute du lait et des œufs aux courses", ["Lait", "Œufs"]),
            ("mets-moi trois avocats dans la liste s'il te plaît", ["Avocats · 3"]),
            ("2 kg de pommes, du beurre et de l'huile d'olive", ["Pommes · 2 kg", "Beurre", "Huile d’olive"]),
            ("2kg de pommes", ["Pommes · 2 kg"]),
            ("1,5 litre de lait", ["Lait · 1,5 l"]),
            ("1.5 l de lait", ["Lait · 1,5 l"]),
            ("un litre de lait", ["Lait · 1 l"]),
            ("une douzaine d’œufs", ["Œufs · 12"]),
            ("une demi-douzaine d'œufs", ["Œufs · 6"]),
            ("un pot de crème fraîche", ["Crème fraîche · 1 pot"]),
            ("deux boîtes de thon", ["Thon · 2 boîtes"]),
            ("un paquet de pâtes puis deux bocaux de cornichons", ["Pâtes · 1 paquet", "Cornichons · 2 bocaux"]),
            ("une boîte à lunch", ["Boîte à lunch"]),
            ("un filet mignon", ["Filet mignon"]),
            ("deux filets de poulet", ["Filets de poulet · 2"]),
            ("quatre épices", ["Quatre épices"]),
            ("un quatre-quarts", ["Quatre-quarts"]),
            ("quelques citrons", ["Citrons"]),
            ("cent grammes de beurre", ["Beurre · 100 g"]),
            ("du paprika, du thym et des litchis.", ["Paprika", "Thym", "Litchis"]),
            ("du lait et du lait", ["Lait"]),
            ("il faut du pain", ["Pain"]),
            ("pain d'épices", ["Pain d’épices"]),
            ("noix de coco", ["Noix de coco"]),
            ("  ", []),
            ("et", ["Et"]),
        ]
        var rates = 0
        for (dit, attendu) in cas {
            let lu = Dit.articles(dit)
            if lu != attendu { rates += 1; print("::error::« \(dit) » → \(lu), attendu \(attendu)") }
        }
        for x in ["non", "Non merci", "c’est tout", "non c'est bon merci", "rien d'autre", "Ça ira", "ok merci", "euh non", "stop", " "] where !Dit.fini(x) { rates += 1; print("::error::« \(x) » devrait arrêter") }
        for (x, r) in [("oui", ""), ("Oui, merci", ""), ("ok", ""), ("oui et du beurre", "du beurre"), ("Oui, aussi du pain", "du pain"), ("vas-y ajoute-le", ""), ("d’accord", "")] where Dit.oui(x) != r { rates += 1; print("::error::oui : « \(x) » → \(Dit.oui(x) ?? "nil")") }
        for x in ["non", "du lait", "okra", "merci", "des ouïes"] where Dit.oui(x) != nil { rates += 1; print("::error::« \(x) » n’est pas un oui") }
        for x in ["du lait", "non du pain", "merci d'ajouter du beurre", "des noix", "rien que du sel", "okra", "un stop-goutte"] where Dit.fini(x) { rates += 1; print("::error::« \(x) » ne devrait pas arrêter") }
        print("\(cas.count - rates) phrases sur \(cas.count)")

        Cerveau.fichier = URL(fileURLWithPath: CommandLine.arguments[1])
        let maison = #"{"moi":"e","membres":[{"id":"e","nom":"Elisa","compte":true},{"id":"l","nom":"Léa","compte":true}]}"#
        let le = ISO8601DateFormatter().date(from: "2026-12-23T14:30:00Z")!
        let lus: [(String, String, String?, String?, String)] = [
            ("evenement", "Dentiste de Léa mardi à 15 heures", nil, nil, "C’est noté : dentiste de Léa, mardi 29 décembre à 15\u{a0}h."),
            ("evenement", "Coiffeur", nil, nil, "?C’est quand ?"),
            ("evenement", "Coiffeur", "samedi", nil, "?À quelle heure ?"),
            ("evenement", "Coiffeur", "samedi", "dix heures et demie", "C’est noté : coiffeur, samedi 26 décembre à 10\u{a0}h\u{a0}30."),
            ("evenement", "l’anniversaire de Mamie le 3 mars", nil, nil, "C’est noté : l’anniversaire de Mamie, mercredi 3 mars."),
            ("envie", "un casque pour Noël", nil, nil, "C’est noté dans ta liste de Noël : casque."),
            ("repas", "des lasagnes demain soir", nil, nil, "C’est au menu : lasagnes bolognaise, demain soir."),
            ("repas", "plat de pâtes carbonara", nil, nil, "?C’est pour quand ?"),
            ("repas", "plat de pâtes carbonara", "demain soir", nil, "C’est au menu : carbonara, demain soir."),
            ("lieu", "Chez Marcel à Lyon", nil, nil, "C’est noté dans vos envies : Chez Marcel, à Lyon."),
            ("auto", "Léa doit vider le lave-vaisselle", nil, nil, "C’est noté : vider le lave-vaisselle, pour Léa."),
            // ce que donne « ajoute un casque à mes courses dans Nidoo » : le verbe en moins
            ("auto", Dit.demande("mangue à mes courses"), nil, nil, "C’est noté : mangue."),
            ("auto", Dit.demande("casque à mes courses"), nil, nil, "C’est noté : casque."),
            ("auto", Dit.demande("lasagnes demain soir au menu"), nil, nil, "C’est au menu : lasagnes bolognaise, demain soir."),
            ("auto", Dit.demande("aller aux courses"), nil, nil, "C’est noté : aller aux courses."),
            ("auto", "un casque", nil, nil, "?C’est pour les courses, l’agenda, les tâches ou la wishlist ?"),
            ("auto", "Est-ce que tu peux m’ajouter un rendez-vous chez le médecin demain à 14 h", nil, nil, "C’est noté : RDV médecin, demain à 14\u{a0}h."),
            ("auto", "tu peux me rajouter du lait et des œufs s'il te plaît", nil, nil, "C’est noté : lait et œufs."),
            ("course", "ajoute un rendez-vous chez le médecin demain à 14 heures", nil, nil, "C’est noté : RDV médecin, demain à 14\u{a0}h."),
            // l'heure d'un autre endroit : le moteur de l'iPhone connaît les fuseaux
            ("evenement", "Dentiste le 5 janvier à 10 heures heure de Bangkok", nil, nil, "C’est noté : dentiste, mardi 5 janvier à 10\u{a0}h à Bangkok, 4\u{a0}h ici."),
            ("evenement", "Dentiste", "le 5 janvier 2027 à 22 h fuseau America/New_York", nil, "C’est noté : dentiste, mardi 5 janvier à 22\u{a0}h à New York, 4\u{a0}h le lendemain ici."),
            ("evenement", "Dentiste le 5 janvier à 10 heures heure française", nil, nil, "C’est noté : dentiste, mardi 5 janvier à 10\u{a0}h."),
        ]
        for (genre, texte, quand, heure, attendu) in lus {
            let c = Cerveau.lire(genre, texte, quand: quand, heure: heure, contexte: maison, le: le)
            let dit = c.map { $0.manque == nil ? $0.dit : "?" + $0.question } ?? "le cerveau n'a pas démarré"
            if dit != attendu { rates += 1; print("::error::« \(texte) » → \(dit), attendu \(attendu)") }
        }
        print("cerveau : \(lus.count) phrases essayées")

        // les mêmes phrases que nos tests (scripts/siri_phrases.mjs), lues par le vrai moteur de l'iPhone
        struct Dite: Decodable { var genre: String; var texte: String; var quand: String?; var heure: String?; var combien: String?; var demander: Bool?; var attendu: String }
        struct Dites: Decodable { var le: String; var maison: String; var phrases: [Dite] }
        guard let d = FileManager.default.contents(atPath: "ci/siri/phrases.json"), let dites = try? JSONDecoder().decode(Dites.self, from: d), let quandDit = ISO8601DateFormatter().date(from: dites.le) else {
            print("::error::ci/siri/phrases.json ne se lit pas")
            exit(1)
        }
        for p in dites.phrases {
            let c = Cerveau.lire(p.genre, p.texte, quand: p.quand, heure: p.heure, combien: p.combien, demander: p.demander ?? false, contexte: dites.maison, le: quandDit)
            let dit = c.map { $0.manque == nil ? $0.dit : "?" + $0.question } ?? "le cerveau n'a pas démarré"
            if dit != p.attendu { rates += 1; print("::error::« \(p.texte) » → \(dit), attendu \(p.attendu)") }
        }
        print("comme nos tests : \(dites.phrases.count) phrases essayées")

        // les autres langues (scripts/siri_langues.mjs) : l'iPhone n'écrit pas les dates tout à fait comme nos tests, on compare les mots
        struct Autre: Decodable { var langue: String; var genre: String; var texte: String; var quand: String?; var heure: String?; var attendu: String }
        struct Autres: Decodable { var le: String; var maisons: [String: String]; var phrases: [Autre] }
        guard let da = FileManager.default.contents(atPath: "ci/siri/langues.json"), let autres = try? JSONDecoder().decode(Autres.self, from: da), let leAutre = ISO8601DateFormatter().date(from: autres.le) else {
            print("::error::ci/siri/langues.json ne se lit pas")
            exit(1)
        }
        let mots = { (t: String) in t.lowercased().replacingOccurrences(of: "[\\s,.\u{202F}\u{00A0}]+", with: " ", options: .regularExpression) }
        for p in autres.phrases {
            Langue.forcee = p.langue
            let c = Cerveau.lire(p.genre, p.texte, quand: p.quand, heure: p.heure, contexte: autres.maisons[p.langue], le: leAutre, peut: true, sonne: true, frais: "oui")
            let dit = c.map { $0.manque != nil ? "?" + $0.question : $0.confirmer.map { "??" + $0 } ?? $0.dit } ?? "le cerveau n'a pas démarré"
            if mots(dit) != mots(p.attendu) { rates += 1; print("::error::\(p.langue) « \(p.texte) » → \(dit), attendu \(p.attendu)") }
        }
        print("autres langues : \(autres.phrases.count) phrases essayées")

        // ce que les widgets et Siri disent eux-mêmes, avec les dictionnaires de l'iPhone (Langue.swift)
        Dictionnaire.dossier = URL(fileURLWithPath: "ios/App/Partage")
        let widgets: [(String, String, String)] = [
            ("en", "Tom dort chez Papa ce soir", "Tom is sleeping at Papa’s tonight"), ("en", "À faire", "To do"), ("en", "depuis la tétée, côté gauche", "since the feed, left side"), ("en", "3 réveils", "3 wake-ups"),
            ("de", "Lait", "Milch"), ("es", "Rien de prévu", "Nada previsto"), ("it", "2 bouteilles", "2 bottiglie"), ("pt", "Mon humeur", "Meu humor"),
        ]
        Langue.propres = ["Tom", "Papa"]
        for (l, fr, attendu) in widgets {
            let r = Dictionnaire.de(l).traduire(Langue.normal(fr)) ?? fr
            if r != attendu { rates += 1; print("::error::\(l) « \(fr) » → \(r), attendu \(attendu)") }
        }
        for l in ["en", "es", "pt", "it", "de"] {
            Langue.forcee = l
            for k in ["#questions", "#gestes", "#rdv", "#rdvDit", "#articles", "#attentions", "#listes", "#famille"] where Langue.liste(k).isEmpty { rates += 1; print("::error::\(l) : \(k) est vide") }
            if Cerveau.dire("Et avec ça ?") == "Et avec ça ?" { rates += 1; print("::error::\(l) : Siri ne parle pas sa langue") }
        }
        let ailleurs: [(String, String?, String?)] = [
            ("a hug to Papa", "calin", "Papa"), ("send a big kiss to Léa", "bisou", "Léa"), ("un abrazo a Léa", "calin", "Léa"), ("um beijo para Papa", "bisou", "Papa"),
            ("un cuore a tutta la famiglia", "coeur", "tutta la famiglia"), ("eine Umarmung an meine Familie", "calin", "meine Familie"), ("milk", nil, nil), ("a heart of palm", nil, nil),
        ]
        for (dit, cle, pour) in ailleurs { let g = GesteDit.lire(dit); if g?.cle != cle || g?.pour != pour { rates += 1; print("::error::« \(dit) » → \(String(describing: g))") } }
        for x in ["no", "that's all", "no thanks", "nada más", "eso es todo", "só isso", "basta così", "das war's", "nein danke"] where !Dit.fini(x) { rates += 1; print("::error::« \(x) » devrait arrêter") }
        for x in ["my family", "toda la familia", "a família", "tutti", "die ganze Familie"] where !Proche.famille(x) { rates += 1; print("::error::« \(x) » est toute la famille") }
        Langue.forcee = "fr"
        Langue.propres = []

        // une question, une correction, une heure (26 déc.) : relire la maison, puis répondre ou changer
        let chez = #"{"moi":"e","membres":[{"id":"e","nom":"Elisa","compte":true}],"evenements":[{"id":"1","title":"Dentiste","kind":"rdv","starts_at":"2026-12-29T13:00:00.000Z","all_day":false,"lieu":null,"members":[],"repete":null,"modifiable":true}],"taches":[],"courses":[{"id":"c1","titre":"Lait"}],"menus":[]}"#
        if Cerveau.lire("auto", "C’est quand le dentiste ?", contexte: chez, le: le, peut: true)?.besoin != true { rates += 1; print("::error::une question doit d'abord relire la maison") }
        if Cerveau.lire("auto", "C’est quand le dentiste ?", contexte: chez, le: le)?.manque != "quoi" { rates += 1; print("::error::sans la nouvelle appli, rien ne doit se noter") }
        let q = Cerveau.lire("auto", "C’est quand le dentiste ?", contexte: chez, le: le, peut: true, frais: "oui")
        if q?.reponse != true || q?.dit != "Dentiste, c’est mardi 29 décembre à 14\u{a0}h." { rates += 1; print("::error::la réponse : \(q?.dit ?? "rien")") }
        let s = Cerveau.lire("auto", "Supprime le dentiste", contexte: chez, le: le, peut: true, frais: "oui")
        if s?.confirmer == nil || s?.changements.first?["id"] as? String != "1" || s?.changements.first?["action"] as? String != "supprimer" { rates += 1; print("::error::supprimer : \(String(describing: s))") }
        let r18 = Cerveau.lire("auto", "Rappelle-moi demain à 18 h de sortir les poubelles", contexte: chez, le: le, peut: true, sonne: true)
        if r18?.rappels.first?.le != ISO8601DateFormatter().date(from: "2026-12-24T17:00:00Z") || r18?.lignes.first?["heure"] as? String != "18:00" { rates += 1; print("::error::le rappel de 18 h : \(String(describing: r18))") }
        // deux demandes d'un coup, une page de plus à relire, un nom qui manque (28 déc.)
        let deux = Cerveau.lire("auto", "Ajoute du pain et supprime le dentiste", contexte: chez, le: le, peut: true, frais: "oui")
        if deux?.lignes.first?["titre"] as? String != "Pain" || deux?.puis.first?.changements.first?["id"] as? String != "1" || deux?.puis.first?.confirmer == nil { rates += 1; print("::error::deux demandes : \(String(describing: deux))") }
        for (dit, source) in [("Chez qui dort Tom ce soir ?", "widget_deux"), ("Qui veille cette nuit ?", "widget_nuits"), ("Combien on a dépensé ce mois-ci ?", "widget_budgets"), ("Note un biberon", "widget_nuits")] {
            let c = Cerveau.lire("auto", dit, contexte: chez, le: le, peut: true)
            if c?.besoin != true || c?.prive != true || c?.plus != [source] { rates += 1; print("::error::« \(dit) » doit relire \(source) : \(String(describing: c))") }
        }
        let nuits = #"{"moi":"e","membres":[{"id":"e","nom":"Elisa","compte":true}],"widget_nuits":{"moi":"e","bebes":[{"id":"b","n":"Lou","debut":1320,"releve":180,"fin":480,"premier":"e","ref":"2026-12-23","repas":"biberon","fuseau":null,"parents":[{"id":"e","n":"Elisa","la":true}],"changements":[],"reveils":[]}]}}"#
        let bib = Cerveau.lire("auto", "Note un biberon", contexte: nuits, le: le, peut: true, frais: "oui")
        if bib?.appels.first?.fonction != "widget_nuit_noter" || bib?.appels.first?.args["p_bebe"] as? String != "b" { rates += 1; print("::error::le biberon : \(String(describing: bib))") }
        // la quantité, en onces comme en millilitres, part avec (20270101150000_biberon_siri.sql)
        for (dit, ml) in [("Note un biberon de 120 ml", "120"), ("Note un biberon de 4 onces", "120"), ("Note un biberon de 3,5 oz", "105")] {
            let b = Cerveau.lire("auto", dit, contexte: nuits, le: le, peut: true, frais: "oui")
            if b?.appels.first?.args["p_ml"] as? String != ml { rates += 1; print("::error::\(dit) : \(String(describing: b))") }
        }
        let sept = Cerveau.lire("evenement", "un rendez-vous demain à 7 heures", contexte: chez, le: le, peut: true), sept2 = Cerveau.lire("evenement", "le coiffeur", quand: sept?.garde, contexte: chez, le: le, peut: true)
        if sept?.manque != "quoi" || sept2?.lignes.first?["starts_at"] as? String != "2026-12-24T06:00:00.000Z" { rates += 1; print("::error::7 h : \(String(describing: sept)) puis \(String(describing: sept2))") }
        let attente = Cerveau.lire("course", "euh, attends", contexte: chez, le: le, peut: true)
        if attente?.lignes.isEmpty != true || attente?.reponse != true { rates += 1; print("::error::une hésitation n'est pas un article : \(String(describing: attente))") }
        if RappelTache.numero("11111111-1111-1111-1111-111111111111", "AAAAAAAA-aaaa-4aaa-8aaa-aaaaaaaaaaaa") != 9_401_184 { rates += 1; print("::error::le numéro du rappel n'est pas celui de l'appli") }

        // les gestes et les personnes : ce que Siri donne pour « envoie plein de bisous à ma maman dans Nidoo »
        let proches = [Proche(id: "p", nom: "Papa"), Proche(id: "m", nom: "Maman"), Proche(id: "l", nom: "Léa Martin")]
        let gestes: [(String, String?, String?)] = [
            ("un câlin à Papa", "calin", "Papa"), ("Câlin à papa", "calin", "papa"), ("plein de bisous à ma maman", "bisou", "ma maman"),
            ("un gros bisou pour Léa", "bisou", "Léa"), ("un cœur à toute la famille", "coeur", "toute la famille"), ("bon courage à Papa et Léa", "courage", "Papa et Léa"),
            ("un câlin", "calin", nil), ("envoie du courage à Maman", "courage", "Maman"),
            ("un cœur de palmier", nil, nil), ("bisounours pour Léa", nil, nil), ("je t'envoie un câlin quand je rentre", nil, nil), ("mangue", nil, nil),
        ]
        for (dit, cle, pour) in gestes {
            let g = GesteDit.lire(dit)
            if g?.cle != cle || g?.pour != pour { rates += 1; print("::error::« \(dit) » → \(String(describing: g))") }
        }
        let gens: [(String, [String])] = [
            ("Papa", ["p"]), ("mon papa", ["p"]), ("léa", ["l"]), ("Papa et Léa", ["p", "l"]), ("toute la famille", ["p", "m", "l"]), ("ma famille", ["p", "m", "l"]),
            ("tout le monde", ["p", "m", "l"]), ("Marc", []), ("Papa et Marc", []), ("ma liste de courses", []),
        ]
        for (dit, attendu) in gens {
            let ids = Proche.nommes(dit, proches).map(\.id)
            if ids != attendu { rates += 1; print("::error::« \(dit) » → \(ids), attendu \(attendu)") }
        }
        // deux Paul : on ne choisit pas à sa place (28 déc.)
        let paul = [Proche(id: "1", nom: "Paul"), Proche(id: "2", nom: "Paul"), Proche(id: "3", nom: "Léa Martin"), Proche(id: "4", nom: "Léa")]
        if !Proche.nommes("Paul", paul).isEmpty || Proche.nommes("Léa", paul).map(\.id) != ["4"] || !GesteDit.separer("un câlin à Paul", paul).gestes.isEmpty { rates += 1; print("::error::deux personnes du même nom") }
        if Proche.parents("father", proches).map(\.id) != ["p"] || Proche.parents("_$!<Mother>!$_", proches).map(\.id) != ["m"] || !Proche.parents("sister", proches).isEmpty { rates += 1; print("::error::les liens de parenté") }
        if Proche.tous(maison).map(\.id) != ["l"] { rates += 1; print("::error::les proches de la maison") }
        // « un câlin à Papa et du lait » (28 déc.) : le câlin part, et le lait se note
        let melanges: [(String, [String], String)] = [
            ("un câlin à Papa et du lait", ["calin p"], "du lait"), ("ajoute du lait et un câlin à Papa", ["calin p"], "ajoute du lait"),
            ("un câlin à Papa et Léa", ["calin p+l"], ""), ("un câlin à Papa et un bisou à Léa", ["calin p", "bisou l"], ""),
            ("du lait, un câlin à Papa, Maman et des œufs", ["calin p+m"], "du lait et des œufs"), ("dentiste demain à 14 h et un cœur à toute la famille", ["coeur p+m+l"], "dentiste demain à 14 h"),
            ("du lait et des œufs", [], "du lait et des œufs"), ("un câlin à Marc et du lait", [], "un câlin à Marc et du lait"), ("appeler Papa et Léa", [], "appeler Papa et Léa"),
        ]
        for (dit, attendus, reste) in melanges {
            let r = GesteDit.separer(dit, proches), g = r.gestes.map { "\($0.geste.cle) \($0.a.map(\.id).joined(separator: "+"))" }
            if g != attendus || r.reste != reste { rates += 1; print("::error::« \(dit) » → \(g) et « \(r.reste) »") }
        }
        // ce qu'on cherche dans la liste : une chose, ou toute la liste
        for (dit, attendu) in [("Est-ce qu’il y a du chocolat sur ma liste de courses", ["chocolat"]), ("ma liste de courses", []), ("mes tâches", []), ("des mangues", ["mangue"]), ("crème fraîche", ["creme", "fraiche"])] as [(String, [String])] where Dit.cherche(dit) != attendu {
            rates += 1; print("::error::« \(dit) » cherche \(Dit.cherche(dit)), attendu \(attendu)")
        }
        for (titre, mots, oui) in [("Mangues · 3", ["mangue"], true), ("Lait", ["chocolat"], false), ("Œufs · 6", ["oeuf"], true), ("Crème fraîche", ["creme", "fraiche"], true), ("Crème", ["creme", "fraiche"], false)] as [(String, [String], Bool)] where Dit.porte(titre, mots) != oui {
            rates += 1; print("::error::« \(titre) » et \(mots) : \(!oui)")
        }
        print("gestes : \(gestes.count + gens.count) phrases essayées")
        // un cerveau plus récent, donné par la page : gardé s'il marche, refusé sinon
        let code = (try? String(contentsOf: Cerveau.fichier!, encoding: .utf8)) ?? ""
        UserDefaults.standard.removeObject(forKey: "cerveau_empreinte")
        if Cerveau.apprendre("var lire = 3", empreinte: "faux") || Cerveau.empreinte != nil { rates += 1; print("::error::un cerveau cassé a été gardé") }
        if !Cerveau.apprendre(code, empreinte: "neuf") || Cerveau.empreinte != "neuf" || Cerveau.lire("auto", "une mangue")?.titre != "Mangue" { rates += 1; print("::error::le nouveau cerveau n'a pas été appris") }
        exit(rates == 0 ? 0 : 1)
    }
}
