import SwiftUI
@main struct Partageur: App { var body: some Scene { WindowGroup { Vue() } } }
struct Vue: View {
    let quoi: [(String, Any)] = [
        ("recette", URL(string: "https://www.exemple-recettes.fr/pates-au-citron?a=1&b=é".addingPercentEncoding(withAllowedCharacters: .urlFragmentAllowed)!)!),
        ("texte", "Regarde ça https://www.boutique-exemple.fr/veilleuse 😍"),
        ("rien", "Juste un mot, sans adresse"),
        ("plus-tard", URL(string: "https://www.exemple-recettes.fr/sans-ouvrir")!),
    ]
    var body: some View {
        VStack(spacing: 24) { ForEach(quoi, id: \.0) { q in Button(q.0) { partager(q.1) }.accessibilityIdentifier(q.0).font(.title2) } }
    }
    func partager(_ x: Any) {
        let v = UIActivityViewController(activityItems: [x], applicationActivities: nil)
        (UIApplication.shared.connectedScenes.first as? UIWindowScene)?.keyWindow?.rootViewController?.present(v, animated: true)
    }
}
