# Une fausse maison, seulement pour l'essai : rien ne part au serveur, ce que Nidoo aurait ecrit va dans le journal.
import re
P = '../../ios/App/Partage/'
s = open(P + 'Partage.swift').read()
a = "    static func texte(_ k: String) -> String? {\n"
assert s.count(a) == 1
s = s.replace(a, a + """        if let f = ["url": "https://essai.invalid", "apikey": "essai", "cle": "essai", "famille": "f1", "moi": "m1",
                    "siri_contexte": #"{"moi":"m1","membres":[{"id":"m1","nom":"Elisa","compte":true},{"id":"m2","nom":"Papa","compte":true},{"id":"m3","nom":"Léa","compte":true}],"endroits":[],"evenements":[],"enfants":["Tom"],"maison":"Europe/Paris"}"#][k] { return f }
""")
open(P + 'Partage.swift', 'w').write(s)
s = open(P + 'SiriListe.swift').read()
a = "    static func demander(_ fonction: String, _ corps: [String: Any]) async -> Retour {\n"
assert s.count(a) == 1
s = s.replace(a, a + """        let j = (try? JSONSerialization.data(withJSONObject: corps)).map { String(decoding: $0, as: UTF8.self) } ?? "?"
        Journal.dit("ESSAI-ECRIT \\(fonction) \\(j)")
        if fonction == "widget_noter" { return .oui(["ajoutes": (corps["p_lignes"] as? [[String: Any]] ?? []).compactMap { $0["titre"] as? String }, "deja": [String]()]) }
        // (les œufs, c2, sont toujours refuses ; Lea, m3, ne recoit jamais rien)
        if fonction == "widget_changer" { let ids = (corps["p_changements"] as? [[String: Any]] ?? []).compactMap { $0["id"] as? String }; return .oui(["faits": ids.filter { $0 != "c2" }, "refus": ids.filter { $0 == "c2" }]) }
        if fonction == "widget_agir", (corps["p_args"] as? [String: Any])?["a"] as? String == "m3" { return .rien }
        if fonction == "widget_deux" { return .oui(["enfants": [["id": "t", "n": "Tom", "cote": "a", "autre": "Papa", "decide": true, "rythme": ["modele": "semaine", "cycle": "aaaabbbbbbbaaa", "ref": "2026-12-28", "heure": "18:00", "lieu": "maison"], "vacances": [Any](), "echanges": [Any]()] as [String: Any]]]) }
        if fonction == "widget_nuits" { return .oui(["moi": "m1", "bebes": [["id": "b", "n": "Lou", "debut": 1320, "releve": 180, "fin": 480, "premier": "m1", "ref": "2026-12-28", "repas": "biberon", "fuseau": "Europe/Paris", "parents": [["id": "m1", "n": "Elisa", "la": true] as [String: Any], ["id": "m2", "n": "Papa", "la": true] as [String: Any]], "changements": [Any](), "reveils": [Any]()] as [String: Any]]]) }
        if fonction == "widget_budgets" { return .oui(["jour": "2026-12-28", "devise": "EUR", "budgets": [["id": "maison", "n": NSNull(), "m": 80000, "mois": true, "d": 42350, "p": [["k": "courses", "t": 31000] as [String: Any]], "l": ["ou": "Lidl", "k": "courses", "t": 3520, "j": "2026-12-27"] as [String: Any]] as [String: Any]]]) }
        if fonction == "widget_siri_etat" {
            let jour = { (n: Int, h: Int) -> String in ISO8601DateFormatter().string(from: Calendar.current.date(bySettingHour: h, minute: 0, second: 0, of: Date().addingTimeInterval(Double(n) * 86_400))!).replacingOccurrences(of: "Z", with: ".000Z") }
            let court = { (n: Int) -> String in let f = DateFormatter(); f.dateFormat = "yyyy-MM-dd"; return f.string(from: Date().addingTimeInterval(Double(n) * 86_400)) }
            return .oui(["evenements": [["id": "e1", "title": "Dentiste", "kind": "rdv", "starts_at": jour(1, 14), "all_day": false, "members": [String](), "par": "m1", "modifiable": true] as [String: Any], ["id": "e2", "title": "Coiffeur", "kind": "rdv", "starts_at": jour(2, 10), "all_day": false, "members": [String](), "par": "m1", "modifiable": true] as [String: Any]],
                    "taches": [["id": "t1", "titre": "Sortir les poubelles", "echeance": court(1), "heure": "18:00", "qui": [String](), "par": "m1", "modifiable": true] as [String: Any]],
                    "courses": [["id": "c1", "titre": "Lait"], ["id": "c2", "titre": "Œufs · 6"]],
                    "menus": [["id": "r1", "jour": court(0), "repas": "soir", "nom": "Carbonara", "bebe": false] as [String: Any]], "derniers": [[String: Any]]()])
        }
        if !fonction.isEmpty { return .oui(["ok": true]) }
""").replace("import Foundation\n", "import Foundation\nimport os\nenum Journal {\n    static let essai = Logger(subsystem: \"essai\", category: \"siri\")\n    /// aussi dans un fichier du Mac, que l'essai relit au fur et a mesure\n    static func dit(_ t: String) {\n        essai.notice(\"\\(t, privacy: .public)\")\n        let u = URL(fileURLWithPath: \"/tmp/essai-nidoo.log\")\n        guard let h = try? FileHandle(forWritingTo: u) else { return }\n        h.seekToEndOfFile(); h.write(Data((t + \"\\n\").utf8)); try? h.close()\n    }\n}\n", 1)
open(P + 'SiriListe.swift', 'w').write(s)
f = '../../ios/App/NidooSiri/IntentHandler.swift'
s = open(f).read()
a = "    func handle(intent: INAddTasksIntent, completion: @escaping (INAddTasksIntentResponse) -> Void) {\n"
assert s.count(a) == 1
s = s.replace(a, a + """        Journal.dit("ESSAI-RECU liste=\\(intent.targetTaskList?.title.spokenPhrase ?? "-") titres=\\((intent.taskTitles ?? []).map(\\.spokenPhrase).joined(separator: " | ")) moment=\\(String(describing: intent.temporalEventTrigger?.dateComponentsRange.startDateComponents)) fin=\\(String(describing: intent.temporalEventTrigger?.dateComponentsRange.endDateComponents)) repete=\\(String(describing: intent.temporalEventTrigger?.dateComponentsRange.recurrenceRule)) tout=\\(String(describing: intent.temporalEventTrigger))")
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
for a, t in (("    func handle(intent: INSearchForNotebookItemsIntent, completion: @escaping (INSearchForNotebookItemsIntentResponse) -> Void) {\n", 'ESSAI-RECU cherche titre=\\(intent.title?.spokenPhrase ?? "-") contenu=\\(intent.content ?? "-") type=\\(intent.itemType.rawValue)'),
             ("    func resolveTargetTask(for intent: INSetTaskAttributeIntent, with completion: @escaping (INTaskResolutionResult) -> Void) {\n", 'ESSAI-ETAPE coche \\(intent.targetTask?.title.spokenPhrase ?? "-") id=\\(intent.targetTask?.identifier ?? "-") etat=\\(intent.status.rawValue)'),
             ("    func handle(intent: INSetTaskAttributeIntent, completion: @escaping (INSetTaskAttributeIntentResponse) -> Void) {\n", 'ESSAI-RECU coche \\(intent.targetTask?.title.spokenPhrase ?? "-") id=\\(intent.targetTask?.identifier ?? "-") etat=\\(intent.status.rawValue)'),
             ("    func resolveTasks(for intent: INDeleteTasksIntent, with completion: @escaping ([INDeleteTasksTaskResolutionResult]) -> Void) {\n", 'ESSAI-ETAPE supprime \\((intent.tasks ?? []).map { $0.title.spokenPhrase + "/" + ($0.identifier ?? "-") }.joined(separator: "+")) liste=\\(intent.taskList?.title.spokenPhrase ?? "-")'),
             ("    func handle(intent: INDeleteTasksIntent, completion: @escaping (INDeleteTasksIntentResponse) -> Void) {\n", 'ESSAI-RECU supprime \\((intent.tasks ?? []).map { $0.title.spokenPhrase + "/" + ($0.identifier ?? "-") }.joined(separator: "+"))')):
    s = open(f).read()
    assert s.count(a) == 1, a
    open(f, 'w').write(s.replace(a, a + '        Journal.dit("' + t + '")\n'))
f = P + 'RappelTache.swift'
s = open(f).read()
a = "        guard le > Date(), await autorise() else { return }\n"
assert s.count(a) == 1
s = s.replace(a, '        Journal.dit("RAPPEL demande \\(titre) le \\(le) autorise=\\(await autorise()) par \\(Bundle.main.bundleIdentifier ?? "?")")\n' + a)
a = "trigger: UNCalendarNotificationTrigger(dateMatching: j, repeats: false)))\n"
assert s.count(a) == 1
s = s.replace(a, a + '        Journal.dit("RAPPEL poses vus d\'ici : \\((await UNUserNotificationCenter.current().pendingNotificationRequests()).map { $0.identifier + " " + $0.content.title }.joined(separator: " | "))")\n')
open(f, 'w').write(s)
f = P + 'Cerveau.swift'
s = open(f).read()
a = "        var d: [String: Any] = [\"genre\": genre, \"texte\": texte, "
assert s.count(a) == 1
s = s.replace(a, '        Journal.dit("ESSAI-LU genre=\\(genre) texte=\\(texte) quand=\\(quand ?? "-") heure=\\(heure ?? "-")")\n' + a)
open(f, 'w').write(s)
# ce que les raccourcis disent et demandent
f = '../../ios/App/App/SiriRaccourcis.swift'
s = open(f).read()
a = "    private static func dire(_ tout: String, _ court: String) -> IntentDialog {\n"
assert s.count(a) == 1
s = s.replace(a, a + '        Journal.dit("ESSAI-DIT \\(tout)")\n        return dire0(tout, court)\n    }\n    private static func dire0(_ tout: String, _ court: String) -> IntentDialog {\n')
a = "            let r = try await question(IntentDialog(stringLiteral: c.question))\n"
assert s.count(a) == 1
s = s.replace(a, '            Journal.dit("ESSAI-DEMANDE \\(c.question)")\n            let r: String\n            do { r = try await question(IntentDialog(stringLiteral: c.question)) } catch { Journal.dit("ESSAI-ERREUR \\(type(of: error)) \\(error) \\((error as NSError).domain) \\((error as NSError).code)"); throw error }\n            Journal.dit("ESSAI-REPONSE \\(r)")\n')
a = "            do { try await confirmer(IntentDialog(stringLiteral: question), .continue) }"
assert s.count(a) == 1 or s.count(a) == 2
b = "                do { try await confirmer(IntentDialog(stringLiteral: question), .continue) }"
s = s.replace(b, '                Journal.dit("ESSAI-CONFIRME \\(question)")\n' + b)
a = '            guard var dit = try? await demander('
assert s.count(a) == 1
s = s.replace(a, '            Journal.dit("ESSAI-DIT \\(fait) Et avec ça ?")\n' + a)
open(f, 'w').write(s)
