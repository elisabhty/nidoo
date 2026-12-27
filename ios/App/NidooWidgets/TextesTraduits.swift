import SwiftUI

// Les widgets écrivent leurs textes en français (`Text("Rien de prévu")`) ; ils s'affichent dans la langue de l'appli. Un texte
// donné en `verbatim:` (le titre d'un événement, un message) reste tel qu'il a été écrit.
extension Text {
    init(_ t: String) { self.init(verbatim: Langue.tr(t)) }
}
extension View {
    func accessibilityLabel(_ t: String) -> some View { accessibilityLabel(Text(verbatim: Langue.tr(t))) }
}
