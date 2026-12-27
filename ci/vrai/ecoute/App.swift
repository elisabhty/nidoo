import SwiftUI
import Speech
// Ce que l'iPhone entend, phrase par phrase : la même reconnaissance que le micro de l'appli.
@main struct Ecoute: App {
    var body: some Scene { WindowGroup { Text("Écoute").task { await tout() } } }
    func tout() async {
        let etat = await withCheckedContinuation { c in SFSpeechRecognizer.requestAuthorization { c.resume(returning: $0) } }
        print("ESSAI AUTORISATION", etat.rawValue)
        guard let r = SFSpeechRecognizer(locale: Locale(identifier: "fr-FR")) else { print("ESSAI PAS DE FRANCAIS"); return }
        print("ESSAI DISPONIBLE", r.isAvailable, "sur l'iPhone", r.supportsOnDeviceRecognition)
        let l = (Bundle.main.urls(forResourcesWithExtension: "wav", subdirectory: nil) ?? []).sorted { $0.lastPathComponent < $1.lastPathComponent }
        for u in l {
            let q = SFSpeechURLRecognitionRequest(url: u); q.shouldReportPartialResults = false
            let t: String = await withCheckedContinuation { c in
                var fait = false
                let tache = r.recognitionTask(with: q) { x, e in
                    if fait { return }
                    if let e { fait = true; c.resume(returning: "ERREUR " + e.localizedDescription) } else if let x, x.isFinal { fait = true; c.resume(returning: x.bestTranscription.formattedString) }
                }
                DispatchQueue.main.asyncAfter(deadline: .now() + 25) { if !fait { fait = true; tache.cancel(); c.resume(returning: "TROP LONG") } }
            }
            print("ESSAI ENTENDU", u.deletingPathExtension().lastPathComponent, "|", t)
        }
        print("ESSAI TOUT")
    }
}
