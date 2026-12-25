# Une fausse maison, seulement pour l'essai : rien ne part au serveur, ce que Nidoo aurait ecrit va dans le journal.
import re
P = '../../ios/App/Partage/'
s = open(P + 'Partage.swift').read()
a = "    static func texte(_ k: String) -> String? {\n"
assert s.count(a) == 1
s = s.replace(a, a + """        if let f = ["url": "https://essai.invalid", "apikey": "essai", "cle": "essai", "famille": "f1", "moi": "m1",
                    "siri_contexte": #"{"moi":"m1","membres":[{"id":"m1","nom":"Elisa","compte":true},{"id":"m2","nom":"Papa","compte":true},{"id":"m3","nom":"Léa","compte":true}],"endroits":[],"evenements":[],"enfants":[]}"#][k] { return f }
""")
open(P + 'Partage.swift', 'w').write(s)
s = open(P + 'SiriListe.swift').read()
a = "    static func appeler(_ fonction: String, _ corps: [String: Any]) async -> [String: Any]? {\n"
assert s.count(a) == 1
s = s.replace(a, a + """        let j = (try? JSONSerialization.data(withJSONObject: corps)).map { String(decoding: $0, as: UTF8.self) } ?? "?"
        Journal.essai.notice("ESSAI-ECRIT \\(fonction, privacy: .public) \\(j, privacy: .public)")
        if fonction == "widget_noter" { return ["ajoutes": (corps["p_lignes"] as? [[String: Any]] ?? []).compactMap { $0["titre"] as? String }, "deja": [String]()] }
        if !fonction.isEmpty { return ["ok": true] }
""").replace("import Foundation\n", "import Foundation\nimport os\nenum Journal { static let essai = Logger(subsystem: \"essai\", category: \"siri\") }\n", 1)
open(P + 'SiriListe.swift', 'w').write(s)
f = '../../ios/App/NidooSiri/IntentHandler.swift'
s = open(f).read()
a = "    func handle(intent: INAddTasksIntent, completion: @escaping (INAddTasksIntentResponse) -> Void) {\n"
assert s.count(a) == 1
s = s.replace(a, a + """        Journal.essai.notice("ESSAI-RECU liste=\\(intent.targetTaskList?.title.spokenPhrase ?? "-", privacy: .public) titres=\\((intent.taskTitles ?? []).map(\\.spokenPhrase).joined(separator: " | "), privacy: .public)")
""")
a = "    func handle(intent: INCreateNoteIntent, completion: @escaping (INCreateNoteIntentResponse) -> Void) {\n"
assert s.count(a) == 1
s = s.replace(a, a + """        Journal.essai.notice("ESSAI-RECU note titre=\\(intent.title?.spokenPhrase ?? "-", privacy: .public) contenu=\\((intent.content as? INTextNoteContent)?.text ?? "-", privacy: .public)")
""")
open(f, 'w').write(s)
