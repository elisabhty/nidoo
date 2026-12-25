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
