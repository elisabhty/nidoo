// Le Mac de l'essai a-t-il les langues d'Apple ? Si oui, on lit une vraie traduction.
import Foundation
import Translation
@main struct Langues {
    static func main() async {
        for (a, b) in [("en", "fr"), ("es", "fr"), ("it", "fr"), ("de", "fr"), ("pt-BR", "fr"), ("fr", "en")] {
            let e = await LanguageAvailability().status(from: Locale.Language(identifier: a), to: Locale.Language(identifier: b))
            print("ESSAI LANGUES", a, b, e == .installed ? "installee" : e == .supported ? "a telecharger" : "non")
            if #available(macOS 26.0, *), e == .installed {
                let s = TranslationSession(installedSource: Locale.Language(identifier: a), target: Locale.Language(identifier: b))
                for t in ["Season the chicken with salt and pepper.", "Add the garlic and cream, then simmer for 5 minutes."] { print("ESSAI DIT", (try? await s.translate(t))?.targetText ?? "rate") }
            }
        }
    }
}
