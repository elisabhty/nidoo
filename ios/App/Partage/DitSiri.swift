import Foundation

// Foundation seulement : ci/siri/essais.swift relit ces phrases sur le Mac de GitHub à chaque compilation.

/// Ce que Siri a entendu → des articles bien écrits : « une mangue et 2 kg de pommes » → « Mangue », « Pommes · 2 kg ».
enum Dit {
    private static let nombres: [String: String] = [
        "deux": "2", "trois": "3", "quatre": "4", "cinq": "5", "six": "6", "sept": "7", "huit": "8", "neuf": "9", "dix": "10",
        "douze": "12", "quinze": "15", "vingt": "20", "cent": "100",
    ]
    /// Le nom de la mesure, au singulier → comme l'appli l'écrit (au pluriel si besoin).
    private static let mesures: [String: (un: String, des: String)] = [
        "kg": ("kg", "kg"), "kilo": ("kg", "kg"), "kilogramme": ("kg", "kg"), "g": ("g", "g"), "gramme": ("g", "g"),
        "l": ("l", "l"), "litre": ("l", "l"), "cl": ("cl", "cl"), "centilitre": ("cl", "cl"), "ml": ("ml", "ml"),
        "paquet": ("paquet", "paquets"), "bouteille": ("bouteille", "bouteilles"), "boîte": ("boîte", "boîtes"), "boite": ("boîte", "boîtes"),
        "sachet": ("sachet", "sachets"), "pot": ("pot", "pots"), "brique": ("brique", "briques"), "tranche": ("tranche", "tranches"),
        "pack": ("pack", "packs"), "barquette": ("barquette", "barquettes"), "tablette": ("tablette", "tablettes"), "rouleau": ("rouleau", "rouleaux"),
        "canette": ("canette", "canettes"), "botte": ("botte", "bottes"), "bocal": ("bocal", "bocaux"),
    ]

    static func articles(_ phrase: String) -> [String] {
        var t = phrase.replacingOccurrences(of: "’", with: "'").trimmingCharacters(in: .whitespacesAndNewlines)
        // ce qui entoure l'article, quand Siri donne toute la phrase
        t = enleve(#"^(?:s'il te pla[iî]t\s+)?(?:r?ajoute[rz]?|mets?|note[rz]?|il (?:me |nous )?(?:faut|manque)|achète[rz]?|acheter)(?:[- ]moi)?\s+"#, t)
        t = enleve(#"\s+(?:s'il te pla[iî]t|stp)\.?$"#, t)
        t = enleve(#"\s+(?:dans|sur|à|a|aux|au)\s+(?:(?:ma|la|notre|les|mes)\s+)?(?:liste(?:\s+(?:de|des)\s+courses)?|courses)(?:\s+(?:dans|sur|de)\s+\S+)?\.?$"#, t)
        let coupe = t.replacingOccurrences(of: #"\s*(?:,|;|\bet puis\b|\bpuis\b|\bet\b|\bplus\b)\s+"#, with: "\u{1}", options: [.regularExpression, .caseInsensitive])
        var vus = Set<String>()
        return coupe.components(separatedBy: "\u{1}").compactMap(article).filter { vus.insert($0.lowercased()).inserted }
    }

    /// « ajoute un casque à mes courses dans Nidoo » : Siri donne « casque à mes courses », sans le verbe et sans dire quelle
    /// liste (essayé sur iOS 26.2 le 25 déc.). Le cerveau ne lit « à mes courses », « à ma wishlist », « au menu » comme un
    /// endroit que si on lui demande d'ajouter : on lui rend le verbe. (« Aller aux courses » reste une chose à faire.)
    static func demande(_ dit: String) -> String {
        let t = dit.trimmingCharacters(in: CharacterSet(charactersIn: " .,;:!?\n\t"))
        let endroit = #"\s(?:(?:à|a|dans|sur)\s+(?:la|le|les|ma|mon|mes|notre|nos)\s+|(?:à|dans)\s+l['’]|aux?\s+)(?:liste(?:\s.+)?|courses|achats|wish ?list|envies|cadeaux|agenda|calendrier|menu|tâches|restos?|sorties)$"#
        let aFaire = #"^(?:aller|passer|partir|retourner|emmener|amener|accompagner|penser|faire|sortir|aider|préparer)\s"#
        let o: String.CompareOptions = [.regularExpression, .caseInsensitive]
        guard t.range(of: endroit, options: o) != nil, t.range(of: aFaire, options: o) == nil else { return dit }
        return "ajoute \(t)"
    }

    /// La même chose dans les autres langues de NIDOO : « that's all », « nada más », « só isso », « basta così », « das war's ».
    private static let autres = #"^(?:(?:um|uh|no|nope|nah|nothing(?: else)?|none|that's (?:all|it|everything)|that is all|all done|i'm (?:done|good|finished)|done|finished|thanks|thank you|okay|ok|all good|nada(?: más| mais)?|ya está|eso es todo|es todo|gracias|listo|ninguno|não|nao|só isso|so isso|é só(?: isso)?|isso é tudo|tudo certo|obrigad[oa]|pronto|chega|niente(?: altro)?|nient'altro|basta(?: così)?|è tutto|tutto qui|va bene così|grazie|finito|ho finito|nein|nee|nichts(?: mehr| weiter)?|das (?:ist|war) alles|das war's|das wär's|fertig|danke|passt)(?:[\s,]+|$))+$"#

    /// « Non », « c'est tout », « rien d'autre merci » : la réponse à « Et avec ça ? » qui arrête.
    static func fini(_ dit: String) -> Bool {
        let t = dit.replacingOccurrences(of: "’", with: "'").trimmingCharacters(in: CharacterSet(charactersIn: " .,;:!?\n\t"))
        if t.range(of: autres, options: [.regularExpression, .caseInsensitive]) != nil { return true }
        return t.isEmpty || t.range(of: #"^(?:(?:euh|bah|ben|ah|oh|nidoo|siri|non|nan|nope|rien|plus rien|rien d'autre|rien de plus|merci|c'est (?:tout|bon|fini|parfait|ok)|(?:ça|ca) (?:ira|suffit|va|y est)|ce sera tout|terminé|fini|j'ai fini|stop|arrête|ok|okay|d'accord|parfait|voilà|super|pour l'instant|pour le moment|annule|laisse tomber|aucun|au revoir)(?:[\s,]+|$))+$"#, options: [.regularExpression, .caseInsensitive]) != nil
    }

    /// « Oui », « oui et du beurre » : la réponse à « Et avec ça ? Lait, comme d'habitude ? » (Elisa, 27 déc.). Ce qui est dit en plus
    /// (« du beurre »), vide si rien ; nil : ce n'est pas un oui.
    static func oui(_ dit: String) -> String? {
        let t = dit.replacingOccurrences(of: "’", with: "'").trimmingCharacters(in: CharacterSet(charactersIn: " .,;:!?\n\t"))
        let oui = #"^(?:(?:euh|ah|oh|bah|ben)[\s,]+)*(?:oui|ouais|ok|okay|d'accord|vas[- ]y|volontiers|bien s[ûu]r|carrément|exact(?:ement)?|comme d'habitude|je veux bien|yes(?: please)?|yeah|yep|sure|go ahead|as usual|s[íi]|vale|claro|adelante|como siempre|sim|pode ser|isso|como sempre|va bene|certo|volentieri|come al solito|ja|jo|gerne|klar|genau|wie immer)(?:[\s,]+(?:oui|yes|please|as usual|por favor|claro|como siempre|como sempre|grazie|come al solito|bitte|gerne|wie immer|merci|vas[- ]y|s'il te pla[iî]t|stp|bien s[ûu]r|comme d'habitude|je veux bien|aussi|(?:ajoute|mets)(?:[- ]l(?:e|a|es))(?![\s]+\S)))*(?=[\s,.]|$)"#
        guard let r = t.range(of: oui, options: [.regularExpression, .caseInsensitive]) else { return nil }
        return String(t[r.upperBound...]).replacingOccurrences(of: #"^[\s,.]*(?:(?:et|plus|puis|aussi|avec|and|also|y|e|ed|anche|también|também|und|auch)\s+)*"#, with: "", options: [.regularExpression, .caseInsensitive])
    }

    /// Un seul article : la quantité passe derrière le nom, comme dans l'appli (« Pommes · 2 kg »).
    static func article(_ dit: String) -> String? {
        var t = dit.trimmingCharacters(in: CharacterSet(charactersIn: " .,;:!?\n\t"))
        guard !t.isEmpty else { return nil }
        var quantite = ""
        var mots = t.components(separatedBy: " ").filter { !$0.isEmpty }
        // « une douzaine d'œufs », « une demi-douzaine d'œufs »
        if let m = capture(#"^(?:une |1 )?(demi[- ])?douzaine d(?:e |')(.+)$"#, t) {
            quantite = m[0].isEmpty ? "12" : "6"
            t = m[1]
        } else if let premier = mots.first {
            let bas = premier.lowercased()
            let nombre = bas.range(of: #"^\d+(?:[.,]\d+)?$"#, options: .regularExpression) != nil ? bas.replacingOccurrences(of: ".", with: ",") : nombres[bas]
            let colle = capture(#"^(\d+(?:[.,]\d+)?)(kg|g|l|cl|ml)$"#, bas)
            let unite = bas == "un" || bas == "une" || bas == "1"
            // « quatre épices », « quatre quarts » : ce sont des noms, pas des quantités
            let nomEntier = bas == "quatre" && mots.count > 1 && ["épices", "epices", "quarts"].contains(mots[1].lowercased())
            if let colle {
                quantite = "\(colle[0].replacingOccurrences(of: ".", with: ",")) \(colle[1])"
                mots.removeFirst()
                t = mots.joined(separator: " ")
            } else if !nomEntier, nombre != nil || unite {
                mots.removeFirst()
                let n = nombre ?? "1"
                // « un pot de crème » se mesure en pots ; « une boîte à lunch » est un objet
                if let suivant = mots.first, mots.count > 1, mots[1].range(of: #"^(?:de|du|des|d'.+)$"#, options: [.regularExpression, .caseInsensitive]) != nil,
                   let mesure = mesureDe(suivant) {
                    mots.removeFirst()
                    quantite = "\(n) \(n == "1" ? mesure.un : mesure.des)"
                } else if n != "1" {
                    quantite = n
                }
                t = mots.joined(separator: " ")
            }
        }
        // « de pommes », « des pommes », « du lait », « de l'huile », « un peu de sel », « quelques citrons »
        t = enleve(#"^(?:(?:un peu|un paquet|plein|beaucoup) )?(?:de la |de l'|du |des |de |d'|les |le |la |l'|quelques )"#, t)
        t = t.trimmingCharacters(in: CharacterSet(charactersIn: " .,;:!?'\n\t"))
        guard let initiale = t.first else { return nil }
        let nom = (initiale.uppercased() + t.dropFirst()).replacingOccurrences(of: "'", with: "’")
        return String((quantite.isEmpty ? nom : "\(nom) · \(quantite)").prefix(80))
    }

    private static func mesureDe(_ mot: String) -> (un: String, des: String)? {
        let bas = mot.lowercased()
        if let m = mesures[bas] { return m }
        if bas == "bocaux" { return mesures["bocal"] }
        guard let fin = bas.last, fin == "s" || fin == "x" else { return nil }
        return mesures[String(bas.dropLast())]
    }

    private static func enleve(_ motif: String, _ t: String) -> String {
        t.replacingOccurrences(of: motif, with: "", options: [.regularExpression, .caseInsensitive])
    }

    private static func capture(_ motif: String, _ t: String) -> [String]? {
        guard let r = try? NSRegularExpression(pattern: motif, options: .caseInsensitive),
              let m = r.firstMatch(in: t, range: NSRange(t.startIndex..., in: t)) else { return nil }
        return (1 ..< m.numberOfRanges).map { Range(m.range(at: $0), in: t).map { String(t[$0]) } ?? "" }
    }
}

/// Un proche, tel que l'appli le donne à Siri (Cerveau.contexte).
struct Proche: Equatable {
    var id: String
    var nom: String

    /// Ceux qui ont l'appli, sauf moi.
    static func tous(_ contexte: String) -> [Proche] {
        struct Contexte: Decodable { struct M: Decodable { var id: String; var nom: String; var compte: Bool? }; var moi: String; var membres: [M] }
        guard let c = try? JSONDecoder().decode(Contexte.self, from: Data(contexte.utf8)) else { return [] }
        return c.membres.filter { $0.id != c.moi && $0.compte == true }.map { Proche(id: $0.id, nom: $0.nom) }
    }

    /// « ma famille », « toute la maison », « tout le monde ».
    static func famille(_ dit: String) -> Bool {
        dit.trimmingCharacters(in: CharacterSet(charactersIn: " .,;:!?\n\t"))
            .range(of: #"^(?:à |a |pour )?(?:(?:toute )?(?:la |ma |notre )?(?:famille|maison|tribu)|tout le monde|tous|toutes|mes proches|les autres|chacun|(?:to )?(?:the |my |our )?(?:whole )?(?:family|household)|everyone|everybody|all|(?:a )?(?:toda )?(?:la |mi |nuestra )?familia|(?:a )?todos|(?:para |pra |à |a )?(?:toda )?(?:a |minha |nossa )?família|todo mundo|(?:a )?tutti|(?:a |alla )?(?:tutta )?(?:la |mia |la mia |nostra )?famiglia|(?:an )?(?:die |meine |unsere |der )?(?:ganze |ganzen )?familie|alle|allen)$"#, options: [.regularExpression, .caseInsensitive]) != nil
    }

    /// « Papa », « ma maman et Léa », « toute la famille » → les proches nommés ; vide si l'un d'eux n'est pas d'ici.
    static func nommes(_ dit: String, _ proches: [Proche]) -> [Proche] {
        let plat = { (t: String) in t.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "fr_FR")).replacingOccurrences(of: "’", with: "'").trimmingCharacters(in: CharacterSet(charactersIn: " .,;:!?\n\t")) }
        if famille(dit) { return proches }
        let t = plat(dit)
        var trouves: [Proche] = []
        for bout in t.replacingOccurrences(of: " (?:et|and|y|e|ed|und) ", with: ",", options: .regularExpression).components(separatedBy: ",") {
            let nom = plat(bout.replacingOccurrences(of: #"^\s*(?:a |au |aux |pour |to |for |al |para |pra |per |ad |alla |an |fur )?(?:mon |ma |mes |notre |le |la |my |our |the |mi |meu |minha |il |mio |mia |mein |meine |meinen |meiner |den |die |der )?"#, with: "", options: .regularExpression))
            if nom.isEmpty { continue }
            // (deux Paul dans la maison : on ne choisit pas à sa place, 28 déc.)
            let exacts = proches.filter { plat($0.nom) == nom }, l = exacts.isEmpty ? proches.filter { plat($0.nom).components(separatedBy: " ").first == nom } : exacts
            guard l.count == 1, let p = l.first else { return [] }
            if !trouves.contains(p) { trouves.append(p) }
        }
        return trouves
    }
}

extension Proche {
    /// « Papa », « Maman », « ma sœur » : Siri n'entend pas un prénom mais un lien (« father »). Celui de la maison qui s'appelle ainsi.
    static func parents(_ lien: String, _ proches: [Proche]) -> [Proche] {
        let noms: [String: [String]] = [
            "father": ["papa", "père", "papounet", "daddy", "dad", "papá", "pai", "papai", "papà", "babbo", "vater", "vati"], "mother": ["maman", "mère", "mamounette", "mummy", "mum", "mom", "mommy", "mamá", "mãe", "mamãe", "mamma", "mama", "mutter", "mutti"], "parent": ["papa", "maman"],
            "brother": ["frère", "frérot", "bro", "hermano", "irmão", "fratello", "bruder"], "sister": ["sœur", "soeur", "frangine", "sis", "hermana", "irmã", "sorella", "schwester"], "grandmother": ["mamie", "mamy", "mémé", "grand-mère", "grandma", "granny", "nana", "abuela", "avó", "vovó", "nonna", "oma"], "grandfather": ["papi", "papy", "pépé", "grand-père", "grandpa", "granddad", "abuelo", "avô", "vovô", "nonno", "opa"],
            "aunt": ["tata", "tatie", "tante", "auntie", "tía", "tia", "zia"], "uncle": ["tonton", "oncle", "tío", "tio", "zio", "onkel"], "spouse": ["chéri", "chérie"], "partner": ["chéri", "chérie"],
        ]
        let l = lien.lowercased()
        for (cle, mots) in noms where l.contains(cle) {
            for m in mots { let p = nommes(m, proches); if !p.isEmpty { return p } }
        }
        return []
    }
}

/// Un câlin, un bisou, un cœur, du courage : dit à Siri comme on le dit (« plein de bisous à Léa »).
struct GesteDit: Equatable {
    /// « calin », « bisou », « coeur », « courage » (le serveur ne connaît que ceux-là)
    var cle: String
    /// « Papa », « toute la famille » ; nil : la phrase ne le dit pas
    var pour: String?

    static let noms = ["calin": "Câlin", "bisou": "Bisou", "coeur": "Cœur", "courage": "Courage"]

    /// « Send a hug to Léa », « envía un abrazo a Léa », « schick Léa… » : le geste, puis à qui, dans les autres langues.
    private static let ailleurs: [(String, [([String], String)])] = [
        (#"^(?:(?:send|add|give|make|put)\s+)?(?:(?:a|an|some|lots of|a lot of|big|many|my|little|sweet|warm)\s+)*(hugs?|cuddles?|kiss(?:es)?|hearts?|love|strength|courage|good luck)(?:\s+(?:to|for)\s+(.+))?$"#, [(["hug", "cud"], "calin"), (["kis"], "bisou"), (["hea", "lov"], "coeur"), (["str", "cou", "goo"], "courage")]),
        (#"^(?:(?:env[ií]a|manda|añade|da|pon)(?:le)?\s+)?(?:(?:un|una|unos|unas|much[oa]s|mil|mis?|gran|fuerte)\s+)*(abrazos?|achuch[oó]n(?:es)?|bes(?:it)?os?|coraz[oó]n(?:es)?|corazones|[aá]nimos?|fuerza)(?:\s+(?:al?|para)\s+(.+))?$"#, [(["abr", "ach"], "calin"), (["bes"], "bisou"), (["cor"], "coeur"), (["ani", "fue"], "courage")]),
        (#"^(?:(?:envi[ae]|mand[ae]|adicion[ae]|d[áêa])\s+)?(?:(?:um|uma|uns|umas|muit[oa]s|mil|meus?|grande)\s+)*(abraços?|bei(?:jo|jinho)s?|coraç(?:ão|ões)|força|coragem)(?:\s+(?:para|pra|pro|ao?|à)\s+(.+))?$"#, [(["abr"], "calin"), (["bei"], "bisou"), (["corac"], "coeur"), (["for", "corag"], "courage")]),
        (#"^(?:(?:invia|manda|aggiungi|dai|metti)\s+)?(?:(?:un|uno|una|dei|tanti|mille|mio|grande|forte)\s+)*(abbracci(?:o|one)?|baci(?:o|no|ni|one)?|cuor(?:e|i|icino)|coraggio|forza)(?:\s+(?:ad?|al|alla|per)\s+(.+))?$"#, [(["abb"], "calin"), (["bac"], "bisou"), (["cuo"], "coeur"), (["cor", "for"], "courage")]),
        (#"^(?:(?:schick|schicke|sende|send|gib|füge)\s+)?(?:(?:ein|eine|einen|viele|ganz|liebe|dicke|dicken|große)\s+)*(umarmung(?:en)?|k[uü]ss(?:e|chen)?|herz(?:en|chen)?|kraft|mut)(?:\s+(?:an|für)\s+(.+))?$"#, [(["uma"], "calin"), (["kus"], "bisou"), (["her"], "coeur"), (["kra", "mut"], "courage")]),
    ]

    static func lire(_ dit: String) -> GesteDit? {
        let t = dit.replacingOccurrences(of: "’", with: "'").trimmingCharacters(in: CharacterSet(charactersIn: " .,;:!?\n\t"))
        for (motif, cles) in ailleurs {
            guard let r = try? NSRegularExpression(pattern: motif, options: .caseInsensitive), let m = r.firstMatch(in: t, range: NSRange(t.startIndex..., in: t)), let g = Range(m.range(at: 1), in: t) else { continue }
            let mot = t[g].lowercased().folding(options: .diacriticInsensitive, locale: nil)
            if let cle = cles.first(where: { x in x.0.contains { mot.hasPrefix($0) } })?.1 { return GesteDit(cle: cle, pour: Range(m.range(at: 2), in: t).map { String(t[$0]) }) }
        }
        let quoi = #"^(?:(?:r?ajoute|envoi[es]?|fai[st]|donne|mets|note)(?:[- ]?moi)?\s+)?(?:(?:un|une|des|du|de|d'|plein|beaucoup|mille|tout|tous|mes|mon|gros|grosse|grand|petit|petits|doux)\s+)*(c[âa]lins?|bisous?|bizous?|bises?|c(?:œ|oe)urs?|courage|bon courage)(?:\s+(?:à|a|pour|au|aux)\s+(.+))?$"#
        guard let r = try? NSRegularExpression(pattern: quoi, options: .caseInsensitive), let m = r.firstMatch(in: t, range: NSRange(t.startIndex..., in: t)), let g = Range(m.range(at: 1), in: t) else { return nil }
        let mot = t[g].lowercased().folding(options: .diacriticInsensitive, locale: nil)
        let cle = mot.hasPrefix("cal") ? "calin" : mot.hasPrefix("bi") ? "bisou" : mot.hasSuffix("courage") ? "courage" : "coeur"
        return GesteDit(cle: cle, pour: Range(m.range(at: 2), in: t).map { String(t[$0]) })
    }
}

extension GesteDit {
    /// « Un câlin à Papa et du lait » → le câlin, et « du lait » (28 déc. : dit ensemble, l'un des deux se perdait). « Un câlin à Papa
    /// et Léa » reste un seul geste. Seulement à des proches qu'on connaît : le reste se lit comme avant.
    static func separer(_ dit: String, _ proches: [Proche]) -> (gestes: [(geste: GesteDit, a: [Proche])], reste: String) {
        guard !proches.isEmpty, let r = try? NSRegularExpression(pattern: #"\s*,\s*(?:(?:et|puis|and|y|e|und)\s+)?|\s(?:et|puis|and|y|e|und)(?:\s(?:puis|aussi))?\s+"#, options: .caseInsensitive) else { return ([], dit) }
        // les morceaux, et où chacun commence et finit dans la phrase
        var bornes: [Range<String.Index>] = [], debut = dit.startIndex
        for m in r.matches(in: dit, range: NSRange(dit.startIndex..., in: dit)) {
            guard let s = Range(m.range, in: dit), s.lowerBound > debut else { continue }
            bornes.append(debut ..< s.lowerBound)
            debut = s.upperBound
        }
        bornes.append(debut ..< dit.endIndex)
        var gestes: [(geste: GesteDit, a: [Proche])] = [], reste: [String] = [], i = 0
        while i < bornes.count {
            var pris = false
            // le plus long d'abord : « à Papa, Maman et Léa »
            for j in stride(from: bornes.count - 1, through: i, by: -1) {
                guard let g = lire(String(dit[bornes[i].lowerBound ..< bornes[j].upperBound])), let pour = g.pour else { continue }
                let a = Proche.nommes(pour, proches)
                guard !a.isEmpty else { continue }
                gestes.append((g, a))
                i = j + 1
                pris = true
                break
            }
            if !pris { reste.append(String(dit[bornes[i]])); i += 1 }
        }
        if gestes.isEmpty { return ([], dit) }
        let suite: String = reste.joined(separator: " et ")
        return (gestes, suite.trimmingCharacters(in: .whitespacesAndNewlines))
    }

    /// « Câlin à Papa et Léa », « Bisou à toute la famille »
    static func nom(_ g: GesteDit, _ a: [Proche], complet: Bool = true) -> String { "\(noms[g.cle] ?? "Geste") à \(qui(g, a, complet: complet))" }
    static func qui(_ g: GesteDit, _ a: [Proche], complet: Bool = true) -> String { complet && g.pour.map(Proche.famille) == true ? "toute la famille" : a.map(\.nom).joined(separator: " et ") }
}

extension Dit {
    /// « Est-ce qu'il y a du chocolat sur ma liste de courses ? » → « chocolat » ; « ma liste de courses » → rien : on veut tout voir.
    static func cherche(_ dit: String) -> [String] {
        let vides: Set<String> = ["nidoo", "nidou", "niloo", "liste", "listes", "course", "courses", "tache", "taches", "faire", "achat", "achats", "acheter", "article", "articles", "chose", "choses", "tout", "toute", "toutes", "tous",
                                  "le", "la", "les", "l", "un", "une", "du", "de", "des", "d", "ma", "mon", "mes", "notre", "nos", "coche", "cocher", "cherche", "chercher", "montre", "montrer", "trouve", "dans", "sur", "a", "au", "aux", "en", "est", "ce", "qu", "que", "qui", "il", "y", "et", "reste", "faut",
                                  "my", "the", "list", "lists", "shopping", "grocery", "groceries", "task", "tasks", "todo", "to", "do", "on", "in", "some", "of", "any",
                                  "lista", "listas", "compra", "compras", "tarea", "tareas", "tarefa", "tarefas", "mi", "minha", "el", "los", "las", "lo", "o", "os", "as", "da", "do", "spesa", "compiti", "della", "il", "gli", "i",
                                  "einkaufsliste", "einkauf", "aufgabe", "aufgaben", "meine", "meiner", "der", "die", "das", "auf"]
        return plat(dit).components(separatedBy: CharacterSet.alphanumerics.inverted).filter { !$0.isEmpty && !vides.contains($0) }.map(singulier)
    }

    /// Le titre porte-t-il tous ces mots ? (« Mangues · 3 » pour « mangue »)
    static func porte(_ titre: String, _ mots: [String]) -> Bool {
        let t = plat(titre).components(separatedBy: CharacterSet.alphanumerics.inverted).filter { !$0.isEmpty }.map(singulier)
        return mots.allSatisfy { m in t.contains { $0 == m || (m.count > 3 && $0.hasPrefix(m)) } }
    }

    private static func plat(_ t: String) -> String { t.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "fr_FR")).replacingOccurrences(of: "œ", with: "oe") }
    private static func singulier(_ m: String) -> String { m.count > 3 && (m.hasSuffix("s") || m.hasSuffix("x")) ? String(m.dropLast()) : m }
}
