# Une fausse maison, seulement pour l'essai : rien ne part au serveur, ce que Nidoo aurait ecrit va dans le journal.
import re
P = '../../ios/App/Partage/'
s = open(P + 'Partage.swift').read()
a = "    static func texte(_ k: String) -> String? {\n"
assert s.count(a) == 1
s = s.replace(a, a + """        if let f = ["url": "https://essai.invalid", "apikey": "essai", "cle": "essai", "famille": "f1", "moi": "m1",
                    "siri_contexte": #"{"moi":"m1","membres":[{"id":"m1","nom":"Elisa","compte":true},{"id":"m2","nom":"Papa","compte":true},{"id":"m3","nom":"Léa","compte":true}],"endroits":[],"evenements":[],"enfants":[],"maison":"Europe/Paris"}"#][k] { return f }
""")
open(P + 'Partage.swift', 'w').write(s)
s = open(P + 'SiriListe.swift').read()
a = "    static func appeler(_ fonction: String, _ corps: [String: Any]) async -> [String: Any]? {\n"
assert s.count(a) == 1
s = s.replace(a, a + """        let j = (try? JSONSerialization.data(withJSONObject: corps)).map { String(decoding: $0, as: UTF8.self) } ?? "?"
        Journal.dit("ESSAI-ECRIT \\(fonction) \\(j)")
        if fonction == "widget_noter" { return ["ajoutes": (corps["p_lignes"] as? [[String: Any]] ?? []).compactMap { $0["titre"] as? String }, "deja": [String]()] }
        if !fonction.isEmpty { return ["ok": true] }
""").replace("import Foundation\n", "import Foundation\nimport os\nenum Journal {\n    static let essai = Logger(subsystem: \"essai\", category: \"siri\")\n    /// aussi dans un fichier du Mac, que l'essai relit au fur et a mesure\n    static func dit(_ t: String) {\n        essai.notice(\"\\(t, privacy: .public)\")\n        let u = URL(fileURLWithPath: \"/tmp/essai-nidoo.log\")\n        guard let h = try? FileHandle(forWritingTo: u) else { return }\n        h.seekToEndOfFile(); h.write(Data((t + \"\\n\").utf8)); try? h.close()\n    }\n}\n", 1)
open(P + 'SiriListe.swift', 'w').write(s)
f = '../../ios/App/NidooSiri/IntentHandler.swift'
s = open(f).read()
a = "    func handle(intent: INAddTasksIntent, completion: @escaping (INAddTasksIntentResponse) -> Void) {\n"
assert s.count(a) == 1
s = s.replace(a, a + """        Journal.dit("ESSAI-RECU liste=\\(intent.targetTaskList?.title.spokenPhrase ?? "-") titres=\\((intent.taskTitles ?? []).map(\\.spokenPhrase).joined(separator: " | ")) moment=\\(String(describing: intent.temporalEventTrigger?.dateComponentsRange.startDateComponents)) fin=\\(String(describing: intent.temporalEventTrigger?.dateComponentsRange.endDateComponents))")
""")
a = "    func handle(intent: INCreateNoteIntent, completion: @escaping (INCreateNoteIntentResponse) -> Void) {\n"
assert s.count(a) == 1
s = s.replace(a, a + """        Journal.dit("ESSAI-RECU note titre=\\(intent.title?.spokenPhrase ?? "-") contenu=\\((intent.content as? INTextNoteContent)?.text ?? "-") groupe=\\(intent.groupName?.spokenPhrase ?? "-")")
""")
qui = """(intent.recipients ?? []).map { "\\($0.displayName)/\\($0.customIdentifier ?? "-")/lien=\\($0.relationship?.rawValue ?? "-")/dit=\\($0.spokenPhrase)/\\($0.personHandle?.value ?? "-")/\\($0.nameComponents.map { String(describing: $0) } ?? "-")" }.joined(separator: "+")"""
for a, t in (("    func resolveRecipients(for intent: INSendMessageIntent, with completion: @escaping ([INSendMessageRecipientResolutionResult]) -> Void) {\n", "ESSAI-ETAPE qui"),
             ("    func confirm(intent: INSendMessageIntent, completion: @escaping (INSendMessageIntentResponse) -> Void) {\n", "ESSAI-ETAPE confirme"),
             ("    func handle(intent: INSendMessageIntent, completion: @escaping (INSendMessageIntentResponse) -> Void) {\n", "ESSAI-RECU message")):
    assert s.count(a) == 1
    s = s.replace(a, a + '        Journal.dit("' + t + ' a=\\(' + qui + ') groupe=\\(intent.speakableGroupName?.spokenPhrase ?? "-") dit=\\(intent.content ?? "-")")\n')
open(f, 'w').write(s)
f = P + 'Cerveau.swift'
s = open(f).read()
a = "        var d: [String: Any] = [\"genre\": genre, \"texte\": texte, "
assert s.count(a) == 1
s = s.replace(a, '        Journal.dit("ESSAI-LU genre=\\(genre) texte=\\(texte) quand=\\(quand ?? "-") heure=\\(heure ?? "-")")\n' + a)
open(f, 'w').write(s)
