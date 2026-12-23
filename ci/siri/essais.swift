import Foundation

// Ce que Siri peut entendre → ce qui doit s'écrire dans la liste. swiftc ios/App/Partage/DitSiri.swift ci/siri/essais.swift
@main
struct Essais {
    static func main() {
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
        print("\(cas.count - rates) phrases sur \(cas.count)")
        exit(rates == 0 ? 0 : 1)
    }
}
