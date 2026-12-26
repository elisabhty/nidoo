import Foundation

// « Partager › NIDOO » trouve le bon lien, et la page saura le relire (src/lib/lienImport.ts, partageDuChemin).
// swiftc ios/App/NidooPartager/LienPartage.swift ci/partager/essais.swift -parse-as-library -o partager && ./partager
@main struct Essais {
    static func main() {
        let cas: [(String, String?)] = [
            ("Regarde ça https://vm.tiktok.com/ZNd4xyz/ !", "https://vm.tiktok.com/ZNd4xyz/"),
            ("https://www.instagram.com/reel/C8/?igsh=MTc4", "https://www.instagram.com/reel/C8/?igsh=MTc4"),
            ("écris à marie@exemple.fr puis va sur https://www.750g.com/crepes-r1.htm", "https://www.750g.com/crepes-r1.htm"),
            ("pas de lien, juste des œufs", nil),
            ("https://nom:secret@exemple.fr/", nil),
            ("ftp://exemple.fr/x", nil),
        ]
        var rates = 0
        for (texte, attendu) in cas where LienPartage.dans(texte)?.absoluteString != attendu {
            rates += 1
            print("RATÉ :", texte, "→", LienPartage.dans(texte)?.absoluteString ?? "rien")
        }
        let chemin = LienPartage.chemin(URL(string: "https://exemple.fr/?q=a>b?c~ÿ&z=%C3%A9".addingPercentEncoding(withAllowedCharacters: .urlFragmentAllowed)!)!)
        if chemin.dropFirst("partage/".count).contains(where: { "/+=".contains($0) }) { rates += 1; print("RATÉ : chemin", chemin) }
        print(rates == 0 ? "tout est bon (\(cas.count + 1))" : "\(rates) ratés")
        exit(rates == 0 ? 0 : 1)
    }
}
