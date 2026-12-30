import Foundation
import Security
import UIKit
import Capacitor
import VisionKit
import WidgetKit
import EventKit
import EventKitUI
import CoreLocation
import ActivityKit
import Contacts
import ContactsUI

/// Une seule valeur, dans le trousseau : de quoi rouvrir la session de cet iPhone. « ThisDeviceOnly » : elle ne part ni dans
/// iCloud, ni dans une sauvegarde (deux téléphones avec la même session se déconnecteraient l'un l'autre).
enum Trousseau {
    private static var base: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "com.getupworkspace.nidoo.compte", kSecAttrAccount as String: "session"]
    }

    static func lire() -> String? {
        var q = base
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var r: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &r) == errSecSuccess, let d = r as? Data else { return nil }
        return String(data: d, encoding: .utf8)
    }

    static func garder(_ jeton: String) -> Bool {
        let d = Data(jeton.utf8)
        if SecItemUpdate(base as CFDictionary, [kSecValueData as String: d] as CFDictionary) == errSecSuccess { return true }
        var q = base
        q[kSecValueData as String] = d
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return SecItemAdd(q as CFDictionary, nil) == errSecSuccess
    }

    static func oublier() { SecItemDelete(base as CFDictionary) }
}

/// Le pont entre l'appli (web) et les widgets : l'appli y dépose la clé widget et les images des personnages,
/// et apprend à quel endroit un widget veut l'ouvrir.
@objc(NidooPlugin)
public class NidooPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NidooPlugin"
    public let jsName = "Nidoo"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "configurer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "maisons", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "personnages", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "rafraichir", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "langue", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "oublier", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "depart", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "calendrier", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "positionAutorisation", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "positionMaintenant", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "positionSuivre", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "activite", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "activiteFin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "activites", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "activitesPrevoir", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "geste", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gesteFin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gestesRendus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "scenes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ciel", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deco", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "decoParMaison", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "coucou", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "jetonDirect", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "choisirContact", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "choisirPhotos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ticketScanner", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ticketLire", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lireSurTele", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sonNuit", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sonCourt", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "nuits", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deux", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "budget", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "widgetsVerrou", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "widgetRepasPetit", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "budgetMois", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ecouteDirecte", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "urgences", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "agendas", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "agendaEvenements", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "compteGarder", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "compteLire", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "compteOublier", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "connexionApple", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "connexionWeb", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "siri", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "siriContexte", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "siriCerveau", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "siriAttente", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "siriRepond", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "rappels", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "rappelsLire", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "rappelsPris", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "siriFait", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ecran", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "traductionEtat", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "traduire", returnType: CAPPluginReturnPromise),
    ]

    fileprivate static weak var actif: NidooPlugin?
    /// « Ajouter au calendrier » : l'appel en cours, et le calendrier de l'iPhone.
    private var appelCalendrier: CAPPluginCall?
    private lazy var magasin = EKEventStore()
    /// « Choisir dans mes contacts » (les contacts d'urgence) : l'appel en cours.
    private var appelContact: CAPPluginCall?
    /// « Ajouter un ticket » : l'appel en cours.
    private var appelTicket: CAPPluginCall?
    /// « Choisir dans la photothèque » : l'appel en cours (le reste est dans NidooPhotos.swift, d'où le « var » nu).
    var appelPhotos: CAPPluginCall?
    /// L'endroit demandé par un widget avant que l'appli soit prête à l'entendre.
    private static var enAttente: String?

    override public func load() {
        NidooPlugin.actif = self
        NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in
            if #available(iOS 16.2, *) {
                Direct.nettoyer()
                GesteEnCours.nettoyer()
                // une garde finie pendant que l'appli dormait : elle quitte l'écran
                Task { await GardeEnCours.revoir() }
            }
            NidooPlugin.prendrePartage()
        }
        // juste après une mise à jour, iOS relit parfois un widget sans ses réglages (« Les courses » redevient « Les tâches » jusqu'à la
        // lecture suivante) : à la première ouverture de chaque version, ils se relisent tous, une fois
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? ""
        if Partage.commun.string(forKey: "version_dessinee") != version {
            Partage.commun.set(version, forKey: "version_dessinee")
            DispatchQueue.main.asyncAfter(deadline: .now() + 3) { WidgetCenter.shared.reloadAllTimelines() }
        }
        // l'appli passe derrière : les widgets reprennent la main ; ils se redessinent seulement s'il y a du nouveau (sinon, on les
        // voyait clignoter en revenant sur l'écran d'accueil)
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { _ in
            guard Partage.branche else { return }
            let images = Fraicheur.reprendre()
            // on arrive sur l'écran d'accueil : la famille fait coucou, puis ne bouge plus (Elisa, 27 déc.)
            Partage.reglages.set(Date().timeIntervalSince1970, forKey: "coucou_le")
            WidgetCenter.shared.reloadTimelines(ofKind: "NidooMaison")
            var temps: UIBackgroundTaskIdentifier = .invalid
            let rendre = {
                guard temps != .invalid else { return }
                UIApplication.shared.endBackgroundTask(temps)
                temps = .invalid
            }
            temps = UIApplication.shared.beginBackgroundTask(expirationHandler: rendre)
            Task { @MainActor in
                await Fraicheur.actualiser(images: images)
                rendre()
            }
        }
    }

    /// Un widget a ouvert l'appli (nidoo://ouvrir/organiser).
    static func ouvrir(_ url: URL) {
        guard url.scheme == Partage.schema, url.host == "ouvrir" else { return }
        let chemin = url.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard !chemin.isEmpty else { return }
        // « Partager › NIDOO » : le lien arrive avec l'adresse, la copie du trousseau ne sert plus
        if chemin.hasPrefix("partage/") { Coffre.ecrire("partage", nil) }
        enAttente = chemin
        actif?.notifyListeners("ouvrir", data: ["chemin": chemin])
    }

    /// Un lien partagé quand l'iPhone n'a pas laissé l'extension ouvrir l'appli (NidooPartager) : on le prend en arrivant.
    private static func prendrePartage() {
        guard let d = Coffre.lire("partage"), let chemin = String(data: d, encoding: .utf8), chemin.hasPrefix("partage/") else { return }
        ouvrir(Partage.lien(chemin))
    }

    /// La clé widget de ce téléphone, et où joindre le serveur.
    /// La dictée dans l'appli (Elisa, 14 déc. : « Dis-moi la tâche ») : cette version déclare la reconnaissance vocale
    /// (NSSpeechRecognitionUsageDescription dans Info.plist), le micro de l'appli peut donc écouter lui-même. La page
    /// regarde seulement si cette méthode existe ; elle ne fait rien d'autre que le confirmer.
    @objc func ecouteDirecte(_ call: CAPPluginCall) {
        // `partager` : NIDOO est dans le menu Partager de l'iPhone (l'extension NidooPartager est dans cette version)
        let partager = Bundle.main.builtInPlugInsURL.map { FileManager.default.fileExists(atPath: $0.appendingPathComponent("NidooPartager.appex").path) } ?? false
        call.resolve(["ok": Bundle.main.object(forInfoDictionaryKey: "NSSpeechRecognitionUsageDescription") != nil, "partager": partager])
    }

    /// « Dis Siri » : l'autorisation de la phrase libre (`demander` ouvre la question d'Apple, la première fois seulement).
    @objc func siri(_ call: CAPPluginCall) {
        guard call.getBool("demander") ?? false, Siri.etat == "demander" else { return call.resolve(["etat": Siri.etat]) }
        Siri.demander { call.resolve(["etat": $0]) }
    }

    /// Ce qui a été dit à Siri sans réseau : l'appli l'ajoute, puis dit lesquels sont faits.
    @objc func siriAttente(_ call: CAPPluginCall) {
        call.resolve(["liste": SiriListe.attente.map { ["id": $0.id, "ligne": $0.ligne, "famille": $0.famille, "moi": $0.moi ?? ""] }])
    }

    /// Ce que Siri a besoin de savoir pour comprendre : les prénoms, les lieux, les derniers événements (src/lib/siri.ts). Il
    /// reste dans l'iPhone, et Siri apprend les prénoms (« envoie un câlin à Léa »).
    @objc func siriContexte(_ call: CAPPluginCall) {
        let json = call.getString("json") ?? ""
        if !json.isEmpty, json != Partage.reglages.string(forKey: "siri_contexte") {
            // (les prénoms ne changent presque jamais ; une tâche cochée n'a rien à apprendre à Siri)
            let avant = Proche.tous(Cerveau.contexte)
            Partage.reglages.set(json, forKey: "siri_contexte")
            Coffre.deposer()
            if avant != Proche.tous(json) { Siri.presenter() }
        }
        call.resolve()
    }

    /// Cette version sait répondre, cocher, déplacer, supprimer et faire sonner une tâche (26 déc.) : la page regarde seulement si la
    /// méthode existe.
    @objc func siriRepond(_ call: CAPPluginCall) { call.resolve(["ok": true]) }

    /// Le cerveau de Siri, en plus récent (src/lib/siri.ts) : sans `code`, dit seulement lequel il a.
    @objc func siriCerveau(_ call: CAPPluginCall) {
        if let code = call.getString("code"), let e = call.getString("empreinte"), e != Cerveau.empreinte { _ = Cerveau.apprendre(code, empreinte: e) }
        call.resolve(["empreinte": Cerveau.empreinte ?? ""])
    }

    @objc func siriFait(_ call: CAPPluginCall) {
        let faits = Set(call.getArray("ids", String.self) ?? [])
        if !faits.isEmpty { SiriListe.oublier(faits) }
        call.resolve()
    }

    /// Le compte de cet iPhone, dans le trousseau d'Apple (Elisa, 22 déc.) : il survit à une réinstallation de l'appli.
    /// Avant, réinstaller Nidoo ouvrait un compte neuf, et la maison était perdue pour cette personne.
    @objc func compteGarder(_ call: CAPPluginCall) {
        guard let jeton = call.getString("jeton"), !jeton.isEmpty else { return call.resolve(["ok": false]) }
        call.resolve(["ok": Trousseau.garder(jeton)])
    }

    @objc func compteLire(_ call: CAPPluginCall) {
        var r = JSObject()
        if let jeton = Trousseau.lire() { r["jeton"] = jeton }
        call.resolve(r)
    }

    @objc func compteOublier(_ call: CAPPluginCall) {
        Trousseau.oublier()
        call.resolve()
    }

    @objc func configurer(_ call: CAPPluginCall) {
        let cle = call.getString("cle") ?? "", famille = call.getString("famille") ?? ""
        _ = Tiroir.pret
        let tiroir = Tiroir(maison: famille)
        // une clé que le serveur a refusée à un widget : l'appli doit en demander une autre
        // (ou à Siri : son extension ne peut le dire que par le trousseau)
        if !cle.isEmpty, tiroir.string(forKey: "cle_refusee") == cle || Coffre.lire("cle_refusee") == Data(cle.utf8) {
            call.resolve(["refusee": true])
            return
        }
        let d = Partage.commun
        let avant = "\(Partage.cle ?? "")|\(Partage.url ?? "")", laSienne = "\(tiroir.string(forKey: "cle") ?? "")|\(Partage.url ?? "")", moi = tiroir.string(forKey: "moi")
        for k in ["url", "apikey", "famille"] { if let v = call.getString(k) { d.set(v, forKey: k) } }
        tiroir.set(cle, forKey: "cle")
        if let v = call.getString("moi") { tiroir.set(v, forKey: "moi") }
        let maintenant = "\(cle)|\(Partage.url ?? "")"
        // (on ouvre une autre de ses maisons : chacune garde son tiroir, un widget peut encore la montrer)
        if laSienne != maintenant { Self.oublierIci(moi: moi != call.getString("moi")) }
        Coffre.deposer()
        // (la même maison, la même clé, à chaque ouverture : rien à redessiner)
        if avant != maintenant { WidgetCenter.shared.reloadAllTimelines() }
        call.resolve(["refusee": false])
    }

    /// Une autre clé, ou un autre compte, dans la maison ouverte : ce que les widgets avaient en mémoire n'est plus le bon.
    private static func oublierIci(moi: Bool) {
        for k in ["etat", "etat_le", "local", "cle_refusee"] { Partage.reglages.removeObject(forKey: k) }
        Fraicheur.oublier()
        DeuxMemoire.oublier()
        BudgetMemoire.oublier()
        MoisMemoire.oublier()
        // (une nouvelle clé pour la même personne : les réveils notés sans réseau attendent toujours de partir)
        if moi {
            NuitsMemoire.oublier()
            if #available(iOS 16.2, *) { Task { await GardeEnCours.suivre(lancer: false) } }
        }
    }

    /// Toutes mes maisons (Elisa, 28 déc.) : un widget peut en montrer une précise, avec sa propre clé. Une maison quittée n'y est
    /// plus : tout ce que l'iPhone gardait d'elle s'en va.
    /// { maisons: [{ id, n, m, t, moi?, cle? }] } → { refusees: [id] } : celles dont le serveur a refusé la clé.
    @objc func maisons(_ call: CAPPluginCall) {
        let l = (call.getArray("maisons") ?? []).compactMap { $0 as? JSObject }
        var fiches: [Maison.Fiche] = [], refusees: [String] = [], change = false
        for m in l {
            guard let id = m["id"] as? String, !id.isEmpty else { continue }
            fiches.append(.init(id: id, n: String((m["n"] as? String ?? "").prefix(40)), m: m["m"] as? String ?? "maison", t: (m["t"] as? NSNumber)?.intValue ?? 0))
            // (celle qui est ouverte a déjà la sienne : configurer)
            guard id != Maison.ouverte, let cle = m["cle"] as? String, !cle.isEmpty else { continue }
            let tiroir = Tiroir(maison: id)
            if tiroir.string(forKey: "cle_refusee") == cle {
                refusees.append(id)
            } else if tiroir.string(forKey: "cle") != cle {
                let moi = m["moi"] as? String
                // (un autre compte : rien de l'ancien ne reste)
                if tiroir.string(forKey: "moi") != moi { Tiroir.vider(seulement: id) }
                for k in ["etat_le", "cle_refusee"] { tiroir.removeObject(forKey: k) }
                tiroir.set(cle, forKey: "cle")
                tiroir.set(moi, forKey: "moi")
                change = true
            }
        }
        if fiches != Maison.toutes {
            Partage.commun.set(try? JSONEncoder().encode(fiches), forKey: "maisons")
            Tiroir.vider(sauf: Set(fiches.map(\.id)).union([Maison.ouverte ?? ""]))
            change = true
            if #available(iOS 16.2, *) { Task { await GardeEnCours.revoir() } }
        }
        if change { WidgetCenter.shared.reloadAllTimelines() }
        call.resolve(["refusees": refusees])
    }

    /// Les bustes des proches, dessinés par l'appli : { id: PNG en base64 } ; `garder` : ceux qui existent encore.
    @objc func personnages(_ call: CAPPluginCall) {
        let images = call.getObject("images") ?? [:]
        let garder = call.getArray("garder", String.self)
        DispatchQueue.global(qos: .utility).async {
            var neuf = false
            for (id, valeur) in images {
                guard var texte = valeur as? String else { continue }
                if let i = texte.range(of: "base64,") { texte = String(texte[i.upperBound...]) }
                let fichier = Partage.fichierPerso(id)
                if let data = Data(base64Encoded: texte), (try? Data(contentsOf: fichier)) != data {
                    try? data.write(to: fichier, options: .atomic)
                    neuf = true
                }
            }
            if let garder {
                let voulus = Set(garder.map { Partage.fichierPerso($0).lastPathComponent })
                let fichiers = (try? FileManager.default.contentsOfDirectory(atPath: Partage.dossierPersos.path)) ?? []
                for f in fichiers where !voulus.contains(f) {
                    try? FileManager.default.removeItem(at: Partage.dossierPersos.appendingPathComponent(f))
                }
            }
            DispatchQueue.main.async {
                // (elles arrivent une par une : un seul dessin, une fois qu'elles sont toutes là)
                if neuf { Fraicheur.bientot() }
                call.resolve()
            }
        }
    }

    /// Dit seulement que cette coque sait garder une déco pour une seule maison (Decos.swift, `f`).
    @objc func decoParMaison(_ call: CAPPluginCall) { call.resolve() }

    /// La déco de « Notre maison » (Elisa, 28 déc. : Noël sans TestFlight) : le mode d'emploi (`json`), et les images { nom : base64 }.
    /// Rend celles qui manquent encore : l'appli ne les envoie qu'une fois.
    @objc func deco(_ call: CAPPluginCall) {
        let json = call.getString("json") ?? "[]", donnees = call.getObject("images") ?? [:]
        DispatchQueue.global(qos: .utility).async {
            var images: [String: Data] = [:]
            for (nom, valeur) in donnees {
                guard var texte = valeur as? String else { continue }
                if let i = texte.range(of: "base64,") { texte = String(texte[i.upperBound...]) }
                images[nom] = Data(base64Encoded: texte)
            }
            let r = Decos.garder(json, images)
            DispatchQueue.main.async {
                // (la maison, et l'herbe de Mochi)
                if r.change { for k in ["NidooMaison", "NidooCompagnon"] { WidgetCenter.shared.reloadTimelines(ofKind: k) } }
                call.resolve(["manquent": r.manquent])
            }
        }
    }

    /// La langue choisie dans l'appli (Elisa, 27 déc.) : les widgets, les activités et Siri la suivent. Sans `code` : dit seulement
    /// celles du téléphone, dans l'ordre où la personne les a rangées.
    @objc func langue(_ call: CAPPluginCall) {
        // les prénoms de la maison ne se traduisent pas, dans les widgets non plus
        if let l = call.getArray("noms", String.self), !l.isEmpty { Partage.reglages.set(Set(l).union(Langue.propres).sorted().joined(separator: "\n"), forKey: "noms") }
        if let c = call.getString("code"), Langue.parlees.contains(c), c != Partage.reglages.string(forKey: "langue") {
            Partage.reglages.set(c, forKey: "langue")
            Coffre.deposer()
            Siri.presenter()
            WidgetCenter.shared.reloadAllTimelines()
        }
        call.resolve(["telephone": Locale.preferredLanguages])
    }

    /// Où est la maison, à une dizaine de kilomètres près (« 48.6,2.5 », ou rien) : le ciel des widgets suit son soleil, tant que
    /// le téléphone est dans les parages (Partage/Soleil.swift).
    @objc func ciel(_ call: CAPPluginCall) {
        let maison = call.getString("maison") ?? ""
        if maison != (Partage.reglages.string(forKey: "maison_lieu") ?? "") {
            Partage.reglages.set(maison, forKey: "maison_lieu")
            for k in ["NidooMaison", "NidooCompagnon"] { WidgetCenter.shared.reloadTimelines(ofKind: k) }
        }
        call.resolve()
    }

    /// Le coude de chacun, en part de son image : la famille fait coucou devant la maison (NidooWidgets/Coucou.swift).
    @objc func coucou(_ call: CAPPluginCall) {
        var tous = Partage.reglages.dictionary(forKey: "coudes") as? [String: [Double]] ?? [:]
        for (id, v) in call.getObject("coudes") ?? [:] {
            let p = (v as? [Any] ?? []).compactMap { ($0 as? NSNumber)?.doubleValue }
            tous[id] = p.count == 2 ? p : nil
        }
        Partage.reglages.set(tous, forKey: "coudes")
        call.resolve()
    }

    /// L'appli vient de changer quelque chose : les widgets se remettent à jour.
    @objc func rafraichir(_ call: CAPPluginCall) {
        Task {
            await Fraicheur.actualiser()
            call.resolve()
        }
    }

    /// On quitte la maison ou on efface le compte : les widgets n'ont plus rien à montrer.
    @objc func oublier(_ call: CAPPluginCall) {
        let d = Partage.commun
        _ = Tiroir.pret
        for k in ["url", "apikey", "famille", "maisons", "siri_attente", "siri_contexte", "noms", "maison_lieu", "coudes", "coucou_le"] { d.removeObject(forKey: k) }
        Tiroir.vider()
        Coffre.deposer()
        SiriListe.toutOublier()
        Coffre.ecrire("cle_refusee", nil)
        // les photos de la pile, et les personnages
        for u in (try? FileManager.default.contentsOfDirectory(at: Partage.dossier, includingPropertiesForKeys: nil)) ?? []
        where u.lastPathComponent.hasPrefix("photo-") { try? FileManager.default.removeItem(at: u) }
        try? FileManager.default.removeItem(at: Partage.dossierPersos)
        if #available(iOS 16.2, *) {
            Direct.finir(nil)
            GesteEnCours.finir(sauf: nil)
            Task { await GardeEnCours.revoir() }
        }
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }

    /// Au lancement : l'endroit demandé par le widget qui a ouvert l'appli (une seule fois).
    @objc func depart(_ call: CAPPluginCall) {
        var r = JSObject()
        if let chemin = NidooPlugin.enAttente { r["chemin"] = chemin }
        NidooPlugin.enAttente = nil
        call.resolve(r)
    }

    /// « Ajouter au calendrier » (Elisa, 21 novembre : « si ce n'est pas Safari ? ») : la fiche « Nouvel événement » du
    /// calendrier de l'iPhone, déjà remplie, par-dessus l'appli. Depuis iOS 17, elle s'affiche hors de l'appli (EventKitUI) :
    /// aucune autorisation à demander, l'appli ne lit jamais le calendrier. Avant iOS 17 : refusé, l'appli passe par la page.
    @objc func calendrier(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else {
            call.reject("La fiche du calendrier demande iOS 17")
            return
        }
        DispatchQueue.main.async { [weak self] in
            guard let self, let vue = self.bridge?.viewController else {
                call.reject("Pas de vue")
                return
            }
            let ev = EKEvent(eventStore: self.magasin)
            ev.title = call.getString("titre") ?? Langue.tr("Événement")
            let maintenant = Date().timeIntervalSince1970 * 1000
            let debut = Date(timeIntervalSince1970: (call.getDouble("debut") ?? maintenant) / 1000)
            let fin = Date(timeIntervalSince1970: (call.getDouble("fin") ?? (maintenant + 3_600_000)) / 1000)
            ev.startDate = debut
            ev.endDate = max(fin, debut)
            ev.isAllDay = call.getBool("journee") ?? false
            if let lieu = call.getString("lieu"), !lieu.isEmpty { ev.location = lieu }
            if let notes = call.getString("notes"), !notes.isEmpty { ev.notes = notes }
            let regles: [String: (EKRecurrenceFrequency, Int)] = ["jour": (.daily, 1), "semaine": (.weekly, 1), "2semaines": (.weekly, 2), "mois": (.monthly, 1), "annee": (.yearly, 1)]
            if let r = call.getString("repete"), let regle = regles[r] {
                ev.addRecurrenceRule(EKRecurrenceRule(recurrenceWith: regle.0, interval: regle.1, end: nil))
            }
            if call.getBool("rappel") == true { ev.addAlarm(EKAlarm(relativeOffset: -3600)) }
            let fiche = EKEventEditViewController()
            fiche.eventStore = self.magasin
            fiche.event = ev
            fiche.editViewDelegate = self
            self.appelCalendrier?.resolve(["action": "annule"])
            self.appelCalendrier = call
            var dessus = vue
            while let p = dessus.presentedViewController { dessus = p }
            dessus.present(fiche, animated: true)
        }
    }

    // MARK: « Sans dire Nidoo » : la liste de courses des Rappels d'Apple (Elisa, 26 déc. : « fais en sorte qu'ils comprennent tous »)

    // « Dis Siri, ajoute un avocat à ma liste de courses », ou « … ma liste de courses Nidoo » sans « dans » : Siri écrit
    // toujours dans les Rappels d'Apple. Si la personne le veut, Nidoo y a une liste « Courses Nidoo », reprend ce qui s'y trouve à
    // chaque ouverture, et le coche là-bas. Il ne lit aucune autre liste.

    /// « Courses », « Liste de courses », « Courses Nidoo », et celles que Siri propose de créer quand il entend mal (« Courses
    /// dans Niloo ») : si on dit oui, Nidoo les reprend aussi.
    private static func deCourses(_ nom: String) -> Bool {
        nom.trimmingCharacters(in: .whitespaces).range(of: #"^(?:(?:ma |la )?(?:liste (?:de |des )?)?courses?(?: (?:dans |sur |de )?ni[dl](?:oo|oux?|o))?|ni[dl](?:oo|oux?|o)|(?:my |the |our )?(?:grocer(?:y|ies)|shopping|food)(?: list)?(?: in)?(?: nidoo)?|(?:mi |la |nuestra )?(?:lista de (?:la )?)?compras?(?: nidoo)?|(?:minha |a |nossa )?(?:lista de )?compras(?: nidoo)?|(?:la |la mia )?(?:lista della )?spesa(?: nidoo)?|(?:meine |die |unsere )?einkauf(?:sliste|szettel)?(?: nidoo)?|nidoo (?:groceries|grocery list|einkauf))$"#, options: [.regularExpression, .caseInsensitive]) != nil
    }

    private var rappelsPermis: Bool {
        let e = EKEventStore.authorizationStatus(for: .reminder)
        if #available(iOS 17.0, *) { return e == .fullAccess }
        return e == .authorized
    }

    private var listesCourses: [EKCalendar] { magasin.calendars(for: .reminder).filter { Self.deCourses($0.title) } }

    /// { demander } → { etat: oui | refuse | demander, nom } : l'accès, et la liste (créée si elle n'existe pas).
    @objc func rappels(_ call: CAPPluginCall) {
        let demander = call.getBool("demander") ?? false
        let rendre: (Bool) -> Void = { [weak self] accorde in
            DispatchQueue.main.async {
                guard let self, accorde else { return call.resolve(["etat": "refuse"]) }
                self.magasin.reset()
                if let l = self.listesCourses.first { return call.resolve(["etat": "oui", "nom": l.title]) }
                guard demander else { return call.resolve(["etat": "oui", "nom": ""]) }
                let l = EKCalendar(for: .reminder, eventStore: self.magasin)
                // Siri cherche une liste qui commence par ce qu'il a entendu : celle-ci répond à « ma liste de courses » comme à « ma
                // liste de courses Nidoo ». (Une deuxième liste « Courses » le ferait hésiter : s'il y en a déjà une, on la garde.)
                l.title = Langue.tr("Courses Nidoo")
                l.source = self.magasin.defaultCalendarForNewReminders()?.source ?? self.magasin.sources.first { $0.sourceType == .calDAV } ?? self.magasin.sources.first { $0.sourceType == .local }
                do {
                    guard l.source != nil else { throw CocoaError(.featureUnsupported) }
                    try self.magasin.saveCalendar(l, commit: true)
                    call.resolve(["etat": "oui", "nom": l.title])
                } catch {
                    // un compte qui n'accepte pas de nouvelle liste : la personne la crée elle-même dans Rappels
                    call.resolve(["etat": "oui", "nom": ""])
                }
            }
        }
        if rappelsPermis { return rendre(true) }
        guard demander else {
            return call.resolve(["etat": EKEventStore.authorizationStatus(for: .reminder) == .notDetermined ? "demander" : "refuse"])
        }
        if #available(iOS 17.0, *) {
            magasin.requestFullAccessToReminders { accorde, _ in rendre(accorde) }
        } else {
            magasin.requestAccess(to: .reminder) { accorde, _ in rendre(accorde) }
        }
    }

    /// → { liste: [{ id, titre }] } : ce qui attend dans la liste de courses des Rappels.
    @objc func rappelsLire(_ call: CAPPluginCall) {
        guard rappelsPermis else { return call.reject("RAPPELS_REFUSES") }
        let listes = listesCourses
        guard !listes.isEmpty else { return call.resolve(["liste": [[String: Any]]()]) }
        magasin.fetchReminders(matching: magasin.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: listes)) { l in
            call.resolve(["liste": (l ?? []).prefix(100).map { ["id": $0.calendarItemIdentifier, "titre": $0.title ?? ""] }])
        }
    }

    /// { ids } : ils sont dans la liste de la famille, on les coche dans Rappels (rien n'est effacé).
    @objc func rappelsPris(_ call: CAPPluginCall) {
        guard rappelsPermis else { return call.reject("RAPPELS_REFUSES") }
        for id in call.getArray("ids", String.self) ?? [] {
            guard let r = magasin.calendarItem(withIdentifier: id) as? EKReminder, let l = r.calendar, Self.deCourses(l.title) else { continue }
            r.isCompleted = true
            try? magasin.save(r, commit: false)
        }
        do {
            try magasin.commit()
            call.resolve()
        } catch { call.reject("RAPPELS_ERREUR") }
    }

    // MARK: « Synchroniser mon agenda » (Elisa, 17 déc.)

    /// Les calendriers de l'iPhone (iCloud, Google, Outlook… ceux de l'appli Calendrier). Demande l'accès la première
    /// fois ; Nidoo les lit, n'y écrit rien. → { etat: oui | refuse, liste: [{ id, nom, compte, couleur }] }
    @objc func agendas(_ call: CAPPluginCall) {
        let rendre: (Bool) -> Void = { [weak self] accorde in
            DispatchQueue.main.async {
                guard let self, accorde else {
                    call.resolve(["etat": "refuse"])
                    return
                }
                // l'accès vient d'être donné : le magasin ouvert avant ne voyait rien
                self.magasin.reset()
                let liste = self.magasin.calendars(for: .event)
                    .filter { $0.type != .birthday }
                    .map { c -> [String: Any] in
                        ["id": c.calendarIdentifier, "nom": c.title, "compte": c.source?.title ?? "", "couleur": NidooPlugin.hexa(c.cgColor)]
                    }
                call.resolve(["etat": "oui", "liste": liste])
            }
        }
        if #available(iOS 17.0, *) {
            magasin.requestFullAccessToEvents { accorde, _ in rendre(accorde) }
        } else {
            magasin.requestAccess(to: .event) { accorde, _ in rendre(accorde) }
        }
    }

    /// Les rendez-vous des calendriers choisis, d'aujourd'hui à dans `jours` jours.
    /// { ids, jours } → { evenements: [{ cle, titre, debut, fin (millisecondes), journee, lieu?, repete? }] }
    @objc func agendaEvenements(_ call: CAPPluginCall) {
        let etat = EKEventStore.authorizationStatus(for: .event)
        let accorde: Bool
        if #available(iOS 17.0, *) { accorde = etat == .fullAccess } else { accorde = etat == .authorized }
        guard accorde else {
            // surtout pas une liste vide : l'appli croirait que tout a été supprimé
            call.reject("AGENDA_REFUSE")
            return
        }
        let ids = Set((call.getArray("ids") ?? []).compactMap { $0 as? String })
        let jours = min(max(call.getInt("jours") ?? 92, 1), 366)
        let magasin = self.magasin
        DispatchQueue.global(qos: .userInitiated).async {
            let calendriers = magasin.calendars(for: .event).filter { ids.contains($0.calendarIdentifier) }
            guard !calendriers.isEmpty else {
                call.resolve(["evenements": [[String: Any]]()])
                return
            }
            let debut = Calendar.current.startOfDay(for: Date())
            let fin = Calendar.current.date(byAdding: .day, value: jours, to: debut) ?? debut.addingTimeInterval(Double(jours) * 86_400)
            let lus = magasin.events(matching: magasin.predicateForEvents(withStart: debut, end: fin, calendars: calendriers))
                .sorted { $0.startDate < $1.startDate }
            var series = Set<String>()
            var liste: [[String: Any]] = []
            for ev in lus where ev.status != .canceled {
                let base = ev.calendarItemExternalIdentifier ?? ev.eventIdentifier ?? UUID().uuidString
                var depart: Date = ev.startDate
                var arrivee: Date = ev.endDate
                var cle = base
                var rythme: String?
                if ev.hasRecurrenceRules || ev.isDetached {
                    rythme = ev.isDetached ? nil : NidooPlugin.rythme(ev.recurrenceRules)
                    if rythme != nil {
                        // une série simple : un seul événement qui revient, daté de sa toute première fois (stable)
                        guard series.insert(base).inserted else { continue }
                        if let id = ev.eventIdentifier, let premiere = magasin.event(withIdentifier: id), premiere.startDate < depart {
                            depart = premiere.startDate
                            arrivee = premiere.endDate
                        }
                    } else {
                        // un rythme que Nidoo ne connaît pas : chaque fois, un événement
                        cle = "\(base)|\(Int((ev.occurrenceDate ?? ev.startDate).timeIntervalSince1970))"
                    }
                }
                var l: [String: Any] = [
                    "cle": cle, "titre": ev.title ?? "", "debut": depart.timeIntervalSince1970 * 1000,
                    "fin": arrivee.timeIntervalSince1970 * 1000, "journee": ev.isAllDay,
                ]
                if let lieu = ev.location, !lieu.isEmpty { l["lieu"] = lieu }
                if let rythme { l["repete"] = rythme }
                liste.append(l)
            }
            call.resolve(["evenements": liste])
        }
    }

    /// Le rythme d'une série, s'il est de ceux de Nidoo (sans fin, un seul jour à la fois) ; nil sinon.
    private static func rythme(_ regles: [EKRecurrenceRule]?) -> String? {
        guard let regles, regles.count == 1, let r = regles.first, r.recurrenceEnd == nil else { return nil }
        guard (r.daysOfTheWeek?.count ?? 0) <= 1, (r.setPositions?.isEmpty ?? true), (r.daysOfTheMonth?.count ?? 0) <= 1, (r.monthsOfTheYear?.count ?? 0) <= 1 else { return nil }
        switch (r.frequency, r.interval) {
        case (.daily, 1): return "jour"
        case (.weekly, 1): return "semaine"
        case (.weekly, 2): return "2semaines"
        // « le deuxième mardi du mois » n'est pas « le 12 de chaque mois »
        case (.monthly, 1): return (r.daysOfTheWeek?.isEmpty ?? true) ? "mois" : nil
        case (.yearly, 1): return (r.daysOfTheWeek?.isEmpty ?? true) ? "annee" : nil
        default: return nil
        }
    }

    private static func hexa(_ c: CGColor?) -> String {
        var r: CGFloat = 0, v: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        guard let c, UIColor(cgColor: c).getRed(&r, green: &v, blue: &b, alpha: &a) else { return "#6646CC" }
        let o = { (x: CGFloat) in Int((min(max(x, 0), 1) * 255).rounded()) }
        return String(format: "#%02X%02X%02X", o(r), o(v), o(b))
    }
}

extension NidooPlugin {
    /// L'activité en direct du prochain rendez-vous : la lancer, ou la mettre à jour si elle est déjà à l'écran.
    /// { id, genre, titre, debut (millisecondes), lieu?, avec?, gens? } → { etat: lancee | refusee | indisponible }
    @objc func activite(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else { return call.resolve(["etat": "indisponible"]) }
        guard let id = call.getString("id"), let titre = call.getString("titre"), let ms = call.getDouble("debut") else {
            return call.reject("ACTIVITE_INCOMPLETE")
        }
        let etat = RendezVous.ContentState(
            titre: String(titre.prefix(80)), debut: Date(timeIntervalSince1970: ms / 1000),
            lieu: call.getString("lieu").map { String($0.prefix(80)) }, avec: call.getString("avec").map { String($0.prefix(60)) },
            apres: call.getString("apres").flatMap { ["billet", "visio", "route"].contains($0) ? $0 : nil },
            piece: call.getString("piece"),
            gens: call.getArray("gens", String.self).map { Array($0.prefix(3)) },
            depuis: Date()
        )
        let genre = call.getString("genre") ?? "evenement"
        DispatchQueue.main.async { call.resolve(["etat": Direct.lancer(id: id, genre: genre, etat: etat)]) }
    }

    /// La retirer de l'écran verrouillé et de l'île dynamique ({ id } : celle-là ; sans id : toutes).
    @objc func activiteFin(_ call: CAPPluginCall) {
        if #available(iOS 16.2, *) { Direct.finir(call.getString("id")) }
        call.resolve()
    }

    /// { possible, ids } : les activités en direct sont-elles permises sur cet iPhone, et lesquelles sont à l'écran.
    @objc func activites(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else { return call.resolve(["possible": false, "ids": [String]()]) }
        Direct.nettoyer()
        call.resolve(["possible": Direct.possible, "ids": Direct.enCours])
    }

    /// Les prochains comptes à rebours, que l'iPhone lancera lui-même à l'heure dite, l'appli fermée (iOS 26) : un événement n'a plus
    /// de notification (Elisa, 26 déc.). { liste: [{ id, genre, titre, debut, montrer, annonce, lieu?, avec?, apres?, gens? }] }
    /// → { prevues } : combien il en attend (0 avant iOS 26 : ils se lancent à l'ouverture de l'appli, comme avant).
    @objc func activitesPrevoir(_ call: CAPPluginCall) {
        guard #available(iOS 26.0, *) else { return call.resolve(["prevues": 0]) }
        let liste = (call.getArray("liste") ?? []).compactMap { $0 as? JSObject }.compactMap { o -> Direct.Prevu? in
            guard let id = o["id"] as? String, let titre = o["titre"] as? String, let debut = o["debut"] as? Double, let montrer = o["montrer"] as? Double else { return nil }
            let quand = Date(timeIntervalSince1970: montrer / 1000)
            let etat = RendezVous.ContentState(
                titre: String(titre.prefix(80)), debut: Date(timeIntervalSince1970: debut / 1000),
                lieu: (o["lieu"] as? String).map { String($0.prefix(80)) }, avec: (o["avec"] as? String).map { String($0.prefix(60)) },
                apres: (o["apres"] as? String).flatMap { ["billet", "visio", "route"].contains($0) ? $0 : nil },
                piece: o["piece"] as? String,
                gens: (o["gens"] as? [JSValue])?.compactMap { $0 as? String }.prefix(3).map { $0 },
                depuis: quand
            )
            return Direct.Prevu(id: id, genre: o["genre"] as? String ?? "evenement", etat: etat, montrer: quand, annonce: o["annonce"] as? String ?? "")
        }
        DispatchQueue.main.async { call.resolve(["prevues": Direct.prevoir(liste)]) }
    }

    /// La position (« Urgences », un de nos lieux) : l'autorisation de l'iPhone (inconnue, refusee, active, toujours).
    @objc func positionAutorisation(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["etat": Suivi.partage.etat]) }
    }

    /// La position maintenant (demande l'autorisation la première fois), avec la rue, la ville et la batterie.
    @objc func positionMaintenant(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let s = Suivi.partage
            s.demander {
                guard s.etat != "refusee" else { return call.reject("POSITION_REFUSEE") }
                s.maintenant { resultat in
                    switch resultat {
                    case .failure(let e):
                        call.reject((e as? Suivi.Erreur) == .delai ? "POSITION_DELAI" : "POSITION_INDISPONIBLE")
                    case .success(let l):
                        s.adresse(l) { lieu, ville in
                            var r: JSObject = ["lat": l.coordinate.latitude, "lon": l.coordinate.longitude, "precision": Int(l.horizontalAccuracy.rounded())]
                            if let lieu { r["lieu"] = lieu }
                            if let ville { r["ville"] = ville }
                            if let b = Suivi.batterie { r["batterie"] = b }
                            call.resolve(r)
                        }
                    }
                }
            }
        }
    }

    /// L'appli ne suit plus personne (25 déc.). La page le redemande à chaque ouverture : on arrête, rien d'autre.
    @objc func positionSuivre(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            Suivi.partage.arreter()
            call.resolve(["etat": Suivi.partage.etat])
        }
    }
}

/// La position du téléphone, seulement quand la personne la demande : l'adresse à dire aux secours, ou celle d'un lieu à
/// enregistrer. (Jusqu'au 25 déc., elle suivait les déplacements pour « Où sont mes proches ? ».)
final class Suivi: NSObject, CLLocationManagerDelegate {
    static let partage = Suivi()

    enum Erreur: Error { case delai, indisponible }

    private let gestionnaire = CLLocationManager()
    private var attentes: [(Result<CLLocation, Error>) -> Void] = []
    private var apresAutorisation: [() -> Void] = []
    private var minuterie: Timer?
    /// La meilleure position reçue pendant qu'on attend une position précise (rendue si rien de mieux n'arrive).
    private var meilleure: CLLocation?
    /// Assez précise pour une adresse : une position récente, à moins de 65 m près.
    private func precise(_ l: CLLocation) -> Bool {
        l.horizontalAccuracy >= 0 && l.horizontalAccuracy <= 65 && abs(l.timestamp.timeIntervalSinceNow) < 15
    }

    private override init() {
        super.init()
        gestionnaire.delegate = self
        gestionnaire.desiredAccuracy = kCLLocationAccuracyNearestTenMeters
    }

    var etat: String {
        switch gestionnaire.authorizationStatus {
        case .notDetermined: return "inconnue"
        case .denied, .restricted: return "refusee"
        case .authorizedAlways: return "toujours"
        default: return "active"
        }
    }

    /// Au lancement : un ancien suivi des déplacements, resté en route d'une version d'avant, s'arrête.
    func arreter() {
        Partage.reglages.removeObject(forKey: "position_suivre")
        Partage.reglages.removeObject(forKey: "position_le")
        gestionnaire.stopMonitoringSignificantLocationChanges()
        gestionnaire.stopMonitoringVisits()
    }

    /// Demande l'autorisation (« quand l'appli est ouverte ») si besoin.
    func demander(puis: @escaping () -> Void) {
        guard gestionnaire.authorizationStatus == .notDetermined else { return puis() }
        apresAutorisation.append(puis)
        gestionnaire.requestWhenInUseAuthorization()
    }

    private func vider() {
        let a = apresAutorisation
        apresAutorisation = []
        a.forEach { $0() }
    }

    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) {
        if m.authorizationStatus != .notDetermined { vider() }
    }

    /// Une position précise : iOS donne parfois d'abord sa dernière position connue, ou celle, approximative, des antennes ;
    /// on attend une position récente et précise (15 s au plus), sinon la meilleure
    /// reçue entre-temps.
    func maintenant(delai: TimeInterval = 15, _ fini: @escaping (Result<CLLocation, Error>) -> Void) {
        attentes.append(fini)
        gestionnaire.desiredAccuracy = kCLLocationAccuracyBest
        gestionnaire.startUpdatingLocation()
        minuterie?.invalidate()
        minuterie = Timer.scheduledTimer(withTimeInterval: delai, repeats: false) { [weak self] _ in
            guard let self, !self.attentes.isEmpty else { return }
            if let l = self.meilleure, abs(l.timestamp.timeIntervalSinceNow) < 120 { self.rendre(.success(l)) } else { self.rendre(.failure(Erreur.delai)) }
        }
    }

    /// La réponse à ceux qui attendaient ; le GPS s'arrête.
    private func rendre(_ r: Result<CLLocation, Error>) {
        minuterie?.invalidate()
        gestionnaire.stopUpdatingLocation()
        gestionnaire.desiredAccuracy = kCLLocationAccuracyNearestTenMeters
        meilleure = nil
        let a = attentes
        attentes = []
        a.forEach { $0(r) }
    }

    func locationManager(_ m: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let l = locations.last, !attentes.isEmpty else { return }
        if precise(l) { return rendre(.success(l)) }
        // pas encore assez précise : on la garde si c'est la meilleure, et on attend la suivante
        if l.horizontalAccuracy >= 0, abs(l.timestamp.timeIntervalSinceNow) < 120,
           meilleure == nil || l.horizontalAccuracy < meilleure!.horizontalAccuracy { meilleure = l }
    }

    func locationManager(_ m: CLLocationManager, didFailWithError error: Error) {
        guard !attentes.isEmpty else { return }
        // « pas encore » (kCLErrorLocationUnknown) : le GPS cherche toujours, on laisse faire la minuterie
        if (error as? CLError)?.code == .locationUnknown { return }
        rendre(.failure(Erreur.indisponible))
    }

    /// La rue et la ville, par le géocodage d'Apple (sur le téléphone).
    func adresse(_ l: CLLocation, _ fini: @escaping (String?, String?) -> Void) {
        CLGeocoder().reverseGeocodeLocation(l, preferredLocale: Langue.locale) { marques, _ in
            let p = marques?.first
            // un lieu qui a un nom (une gare, une école) plutôt que « 12 Rue… » quand il y en a un
            let nom = p?.areasOfInterest?.first ?? p?.thoroughfare ?? p?.name
            fini(nom, p?.locality ?? p?.subAdministrativeArea)
        }
    }

    static var batterie: Int? {
        UIDevice.current.isBatteryMonitoringEnabled = true
        let n = UIDevice.current.batteryLevel
        return n < 0 ? nil : Int((n * 100).rounded())
    }
}

/// L'activité en direct « prochain rendez-vous » (voir Partage.swift) : une seule à la fois, sans serveur.
/// iOS la garde 8 heures au plus ; passée l'heure du rendez-vous, elle affiche « C'est l'heure », puis s'efface
/// au retour dans l'appli (un quart d'heure après).
@available(iOS 16.2, *)
enum Direct {
    static var possible: Bool { ActivityAuthorizationInfo().areActivitiesEnabled }

    private static func vivante(_ a: Activity<RendezVous>) -> Bool { a.activityState == .active || a.activityState == .stale }

    /// Prévu, pas encore à l'écran (iOS 26).
    private static func attend(_ a: Activity<RendezVous>) -> Bool {
        if #available(iOS 26.0, *) { return a.activityState == .pending }
        return false
    }

    struct Prevu {
        let id: String
        let genre: String
        let etat: RendezVous.ContentState
        let montrer: Date
        let annonce: String
    }

    /// Ceux qui attendent et n'ont pas bougé restent ; les autres sont retirés, ou refaits. iOS exige de prévenir quand il apparaît :
    /// l'écran s'allume (ou l'île s'ouvre un instant), avec notre petit son très doux.
    @available(iOS 26.0, *)
    static func prevoir(_ voulus: [Prevu]) -> Int {
        guard possible else { return 0 }
        var deja = Set<Int>()
        for a in Activity<RendezVous>.activities where a.activityState == .pending {
            if let i = voulus.indices.first(where: { !deja.contains($0) && voulus[$0].id == a.attributes.id && voulus[$0].etat == a.content.state }) {
                deja.insert(i)
            } else if let quand = a.content.state.depuis, quand <= Date().addingTimeInterval(5), a.content.state.debut > Date() {
                // son heure vient de sonner : iOS met quelques secondes à l'afficher, il n'est déjà plus parmi les prochains
                continue
            } else {
                Task { await a.end(nil, dismissalPolicy: .immediate) }
            }
        }
        for (i, v) in voulus.enumerated() where !deja.contains(i) {
            do {
                _ = try Activity.request(
                    attributes: RendezVous(id: v.id, genre: v.genre, maison: Maison.pourActivite),
                    content: ActivityContent(state: v.etat, staleDate: v.etat.debut),
                    pushType: nil, style: .standard,
                    alertConfiguration: AlertConfiguration(title: LocalizedStringResource(stringLiteral: v.etat.titre), body: LocalizedStringResource(stringLiteral: v.annonce), sound: .named("compte-a-rebours.caf")),
                    start: v.montrer
                )
            } catch {
                // iOS n'en prend pas plus : les suivants attendront la prochaine ouverture
                return i
            }
        }
        return voulus.count
    }

    static var enCours: [String] { Activity<RendezVous>.activities.filter(vivante).map { $0.attributes.id } }

    static func lancer(id: String, genre: String, etat: RendezVous.ContentState) -> String {
        guard possible else { return "refusee" }
        let contenu = ActivityContent(state: etat, staleDate: etat.debut)
        let toutes = Activity<RendezVous>.activities
        if let a = toutes.first(where: { $0.attributes.id == id && vivante($0) }) {
            // la barre repart de là où elle en était ; un autre, lancé par l'iPhone à presque la même heure, reste à côté
            var suite = etat
            suite.depuis = a.content.state.depuis ?? etat.depuis
            Task { await a.update(ActivityContent(state: suite, staleDate: suite.debut)) }
            return "lancee"
        }
        // un nouveau : un seul rendez-vous à la fois. Ceux qui attendent leur heure restent (sauf lui-même, lancé en avance)
        for a in toutes where a.attributes.id == id || !attend(a) {
            Task { await a.end(nil, dismissalPolicy: .immediate) }
        }
        do {
            _ = try Activity.request(attributes: RendezVous(id: id, genre: genre, maison: Maison.pourActivite), content: contenu, pushType: nil)
            return "lancee"
        } catch {
            return "indisponible"
        }
    }

    static func finir(_ id: String?) {
        for a in Activity<RendezVous>.activities where id == nil || a.attributes.id == id {
            Task { await a.end(nil, dismissalPolicy: .immediate) }
        }
    }

    /// Les rendez-vous commencés depuis plus d'un quart d'heure s'effacent ; ceux qui proposent quelque chose (le
    /// billet à montrer à l'entrée, la visio, l'itinéraire) restent deux heures.
    static func nettoyer() {
        for a in Activity<RendezVous>.activities where a.content.state.debut.addingTimeInterval(a.content.state.apres == nil ? 900 : 7200) < Date() {
            Task { await a.end(nil, dismissalPolicy: .immediate) }
        }
    }
}

extension NidooPlugin {
    /// Un geste reçu qui attend sa réponse, dans l'île dynamique et sur l'écran verrouillé (Elisa, 25 déc.) : Mamie te fait un
    /// câlin, et le bouton pour le lui rendre. Lancé appli ouverte ; iOS ne le montre qu'une fois l'appli quittée.
    /// { id, k, de, nom, moi, monNom, mot?, s? } → { etat: lancee | refusee | indisponible }
    @objc func geste(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else { return call.resolve(["etat": "indisponible"]) }
        guard let id = call.getString("id"), let k = call.getString("k"), let de = call.getString("de"), let moi = call.getString("moi") else {
            return call.reject("GESTE_INCOMPLET")
        }
        let g = GesteDirect(id: id, de: de, nom: String((call.getString("nom") ?? "").prefix(40)), moi: moi, monNom: String((call.getString("monNom") ?? "").prefix(40)), maison: Maison.pourActivite)
        let etat = GesteDirect.ContentState(k: k, mot: call.getString("mot").map { String($0.prefix(140)) }, s: call.getInt("s"))
        DispatchQueue.main.async { call.resolve(["etat": GesteEnCours.lancer(g, etat)]) }
    }

    /// On a répondu (ou vu) : il quitte l'écran. { sauf? } : celui-là reste.
    @objc func gesteFin(_ call: CAPPluginCall) {
        if #available(iOS 16.2, *) { GesteEnCours.finir(sauf: call.getString("sauf")) }
        call.resolve()
    }

    /// Les nuits du bébé (Elisa, 25 déc.) : la page les a lues, ou vient d'y toucher. L'iPhone les relit avec sa clé, envoie ce
    /// qui attendait le réseau, et si c'est ma garde, l'allume dans l'île dynamique et sur l'écran verrouillé.
    @objc func nuits(_ call: CAPPluginCall) {
        Task {
            await Maison.dans(nil) {
                let avant = NuitsMemoire.etat
                await NuitsEnvoi.commun.actualiser()
                if #available(iOS 16.2, *) { await GardeEnCours.suivre(lancer: true) }
                // (relues chaque minute quand l'appli est ouverte : le widget ne se redessine que si quelque chose a changé)
                if NuitsMemoire.etat != avant { WidgetCenter.shared.reloadTimelines(ofKind: NuitsMemoire.genre) }
            }
            call.resolve()
        }
    }

    /// Un enfant et ses deux maisons (Elisa, 25 déc.) : la page a lu le planning, et il a changé. Le widget le relit avec sa clé.
    @objc func deux(_ call: CAPPluginCall) {
        Task {
            await Maison.dans(nil) {
                let avant = DeuxMemoire.etat
                if await DeuxMemoire.actualiser() != avant { WidgetCenter.shared.reloadTimelines(ofKind: DeuxMemoire.genre) }
            }
            call.resolve()
        }
    }

    /// Les budgets (Elisa, 27 déc.) : la page vient de les lire, et quelque chose a changé. Le widget les relit avec sa clé.
    @objc func budget(_ call: CAPPluginCall) {
        Task {
            await Maison.dans(nil) {
                let avant = BudgetMemoire.etat
                if await BudgetMemoire.actualiser() != avant { WidgetCenter.shared.reloadTimelines(ofKind: BudgetMemoire.genre) }
            }
            call.resolve()
        }
    }

    /// La galerie distante vérifie sa présence avant de proposer les nouveaux formats.
    @objc func widgetsVerrou(_ call: CAPPluginCall) { call.resolve() }
    @objc func widgetRepasPetit(_ call: CAPPluginCall) { call.resolve() }

    /// Les mêmes, avec les trois widgets du mois (« Budget du mois », « Mochi et le budget », « Noter une dépense ») : une seule lecture.
    @objc func budgetMois(_ call: CAPPluginCall) {
        Task {
            await Maison.dans(nil) {
                let montants = BudgetMemoire.etat, mois = MoisMemoire.etat
                await MoisLecture.commune.relire()
                let change = BudgetMemoire.etat != montants
                if change { WidgetCenter.shared.reloadTimelines(ofKind: BudgetMemoire.genre) }
                if change || MoisMemoire.etat != mois { for k in MoisMemoire.genres { WidgetCenter.shared.reloadTimelines(ofKind: k) } }
            }
            call.resolve()
        }
    }

    /// Les images déjà là (bustes, scènes des attentions) : l'appli ne redessine que celles qui manquent. Une coque qui sait
    /// répondre montre les scènes, chacune à son tour. → { noms }
    @objc func scenes(_ call: CAPPluginCall) {
        DispatchQueue.global(qos: .utility).async {
            let fichiers = (try? FileManager.default.contentsOfDirectory(atPath: Partage.dossierPersos.path)) ?? []
            call.resolve(["noms": fichiers.filter { $0.hasSuffix(".png") }.map { String($0.dropLast(4)) }])
        }
    }

    /// Les gestes déjà rendus depuis le widget ou l'île : l'appli ne redemande pas d'y répondre. → { ids }
    @objc func gestesRendus(_ call: CAPPluginCall) {
        var ids: [String] = []
        if let data = Partage.reglages.data(forKey: "local"),
           let local = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let rendus = local["rendus"] as? [String: Double] {
            ids = Array(rendus.keys)
        }
        call.resolve(["ids": ids])
    }

    /// Le jeton d'Apple qui ouvre l'île dynamique à distance (iOS 17.2) : un geste arrive, l'île s'ouvre toute seule, appli
    /// fermée. Apple le change de temps en temps : l'événement « jetonDirect » donne le nouveau. → { jeton? }
    @objc func jetonDirect(_ call: CAPPluginCall) {
        guard #available(iOS 17.2, *) else { return call.resolve() }
        GesteEnCours.suivreJeton()
        var r = JSObject()
        if let jeton = GesteEnCours.jeton { r["jeton"] = jeton }
        call.resolve(r)
    }
}

@available(iOS 16.2, *)
enum GesteEnCours {
    /// Un geste reste au plus quatre heures à l'écran, puis le widget « Câlins et bisous » prend le relais.
    static let duree: Double = 4 * 3600

    private static var suivi = false

    @available(iOS 17.2, *)
    static var jeton: String? { Activity<GesteDirect>.pushToStartToken.map(enTexte) }

    private static func enTexte(_ d: Data) -> String { d.map { String(format: "%02x", $0) }.joined() }

    @available(iOS 17.2, *)
    static func suivreJeton() {
        guard !suivi else { return }
        suivi = true
        Task { @MainActor in
            for await d in Activity<GesteDirect>.pushToStartTokenUpdates {
                NidooPlugin.actif?.notifyListeners("jetonDirect", data: ["jeton": enTexte(d)])
            }
        }
    }

    @available(iOS 17.0, *)
    static func lancer(_ g: GesteDirect, _ etat: GesteDirect.ContentState) -> String {
        guard Direct.possible else { return "refusee" }
        let contenu = ActivityContent(state: etat, staleDate: Date().addingTimeInterval(duree))
        var dejaLa = false
        for a in Activity<GesteDirect>.activities {
            if a.attributes.id == g.id, a.activityState == .active, !dejaLa {
                dejaLa = true
            } else {
                // un seul à la fois : le dernier reçu
                Task { await a.end(nil, dismissalPolicy: .immediate) }
            }
        }
        if dejaLa { return "lancee" }
        do {
            _ = try Activity.request(attributes: g, content: contenu, pushType: nil)
            return "lancee"
        } catch {
            return "indisponible"
        }
    }

    static func finir(sauf id: String?) {
        for a in Activity<GesteDirect>.activities where (id == nil || a.attributes.id != id) && !EnRoute.contient(a.attributes.id) {
            Task { await a.end(nil, dismissalPolicy: .immediate) }
        }
    }

    /// Rendu, ou resté trop longtemps : il s'efface.
    static func nettoyer() {
        for a in Activity<GesteDirect>.activities where (a.activityState == .stale || a.content.state.rendu != nil) && !EnRoute.contient(a.attributes.id) {
            Task { await a.end(nil, dismissalPolicy: .immediate) }
        }
    }
}

extension NidooPlugin: EKEventEditViewDelegate {
    public func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) {
        controller.dismiss(animated: true)
        appelCalendrier?.resolve(["action": action == .saved ? "ajoute" : "annule"])
        appelCalendrier = nil
    }
}

extension NidooPlugin {
    /// Le widget « Urgences » (VuesUrgences.swift) : le prénom de mon contact principal, pour « Prévenir Maman ».
    /// Rien d'autre ne quitte l'appli : ni son numéro (l'appli le garde et ouvre Messages elle-même), ni les autres.
    /// { principal: String | null }
    @objc func urgences(_ call: CAPPluginCall) {
        let nom = (call.getString("principal") ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        let d = Partage.reglages
        if (d.string(forKey: "urgence_principal") ?? "") != nom {
            if nom.isEmpty { d.removeObject(forKey: "urgence_principal") } else { d.set(nom, forKey: "urgence_principal") }
            WidgetCenter.shared.reloadTimelines(ofKind: "NidooUrgences")
        }
        call.resolve()
    }
}

/// « Choisir dans mes contacts » (Elisa, 3 déc. : ajouter un contact d'urgence sans rien retaper) : la fiche Contacts
/// d'Apple, par-dessus l'appli. Elle tourne hors de l'appli : aucune autorisation à demander, NIDOO ne lit jamais le
/// répertoire, seulement la personne et le numéro choisis. Une personne sans numéro est grisée ; une personne qui en a
/// plusieurs ouvre sa fiche, et on touche le bon. → { nom, numero } ou { annule: true }
extension NidooPlugin: CNContactPickerDelegate {
    @objc func choisirContact(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let self, let vue = self.bridge?.viewController else {
                call.reject("Pas de vue")
                return
            }
            let fiche = CNContactPickerViewController()
            fiche.delegate = self
            fiche.displayedPropertyKeys = [CNContactPhoneNumbersKey]
            fiche.predicateForEnablingContact = NSPredicate(format: "phoneNumbers.@count > 0")
            fiche.predicateForSelectionOfContact = NSPredicate(format: "phoneNumbers.@count == 1")
            self.appelContact?.resolve(["annule": true])
            self.appelContact = call
            var dessus = vue
            while let p = dessus.presentedViewController { dessus = p }
            dessus.present(fiche, animated: true)
        }
    }

    /// Le nom (prénom et nom, sinon la société) et le numéro, réduit à ses chiffres et au + (iOS y glisse parfois des
    /// espaces insécables ou des marques de sens d'écriture).
    private func rendreContact(_ contact: CNContact, numero: CNPhoneNumber?) {
        func lire(_ cle: String, _ valeur: () -> String) -> String { contact.isKeyAvailable(cle) ? valeur() : "" }
        let nom = [lire(CNContactGivenNameKey) { contact.givenName }, lire(CNContactFamilyNameKey) { contact.familyName }]
            .filter { !$0.isEmpty }
            .joined(separator: " ")
        let telephone = (numero?.stringValue ?? "").filter { "0123456789+".contains($0) }
        appelContact?.resolve(["nom": nom.isEmpty ? lire(CNContactOrganizationNameKey) { contact.organizationName } : nom, "numero": telephone])
        appelContact = nil
    }

    /// Une personne qui n'a qu'un numéro : choisie d'un toucher.
    public func contactPicker(_ picker: CNContactPickerViewController, didSelect contact: CNContact) {
        rendreContact(contact, numero: contact.isKeyAvailable(CNContactPhoneNumbersKey) ? contact.phoneNumbers.first?.value : nil)
    }

    /// Plusieurs numéros : celui qu'on a touché sur sa fiche.
    public func contactPicker(_ picker: CNContactPickerViewController, didSelect contactProperty: CNContactProperty) {
        rendreContact(contactProperty.contact, numero: contactProperty.value as? CNPhoneNumber)
    }

    public func contactPickerDidCancel(_ picker: CNContactPickerViewController) {
        appelContact?.resolve(["annule": true])
        appelContact = nil
    }
}

/// « Ajouter un ticket » (Elisa, 26 déc. : le budget) : le scanner d'Apple (il trouve les bords, redresse, et prend un long ticket
/// en plusieurs fois), ou une photo et un PDF déjà là. Tout est lu ici, sur l'iPhone (LireTicket.swift) : l'image n'est ni envoyée
/// ni gardée ; une petite vue sert seulement à relire le total à côté.
/// → { mots: [{ t, x, y, w, h, a, page }], vue: String | null }, { annule: true } ou { indisponible: true }
extension NidooPlugin: VNDocumentCameraViewControllerDelegate {
    @objc func ticketScanner(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let self, let vue = self.bridge?.viewController, VNDocumentCameraViewController.isSupported else {
                call.resolve(["indisponible": true])
                return
            }
            let scanner = VNDocumentCameraViewController()
            scanner.delegate = self
            // par-dessus la page, sans la retirer de l'écran : en revenant, elle est encore dessinée (Elisa, 28 déc. : « ça devient blanc »)
            scanner.modalPresentationStyle = .overFullScreen
            self.appelTicket?.resolve(["annule": true])
            self.appelTicket = call
            var dessus = vue
            while let p = dessus.presentedViewController { dessus = p }
            dessus.present(scanner, animated: true)
        }
    }

    /// { fichiers: [String] (en base64), pdf: Bool }
    @objc func ticketLire(_ call: CAPPluginCall) {
        let fichiers = (call.getArray("fichiers") as? [String] ?? []).prefix(5).compactMap { Data(base64Encoded: $0) }
        let pdf = call.getBool("pdf") ?? false
        DispatchQueue.global(qos: .userInitiated).async {
            let images = pdf ? fichiers.flatMap { LireTicket.pages(pdf: $0).map { UIImage(cgImage: $0) } } : fichiers.compactMap { UIImage(data: $0) }
            call.resolve(NidooPlugin.lu(images))
        }
    }

    private static func lu(_ images: [UIImage]) -> [String: Any] {
        var mots: [[String: Any]] = [], vue: String?
        for (n, image) in images.prefix(8).enumerated() {
            guard let cg = image.cgImage else { continue }
            let lue = LireTicket.lire(cg, sens: CGImagePropertyOrientation(image.imageOrientation), page: n)
            mots += lue.mots
            if n == 0 { vue = petite(UIImage(cgImage: lue.image)) }
        }
        return ["mots": mots, "vue": vue ?? NSNull()]
    }

    private static func petite(_ image: UIImage) -> String? {
        let e = min(1, 520 / max(image.size.width, 1))
        let taille = CGSize(width: image.size.width * e, height: min(image.size.height * e, 1400))
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        let vue = UIGraphicsImageRenderer(size: taille, format: format).image { _ in image.draw(in: CGRect(x: 0, y: 0, width: taille.width, height: image.size.height * e)) }
        return vue.jpegData(compressionQuality: 0.7).map { "data:image/jpeg;base64," + $0.base64EncodedString() }
    }

    private func finirTicket(_ scanner: UIViewController, _ rendre: @escaping (CAPPluginCall) -> Void) {
        let appel = appelTicket
        appelTicket = nil
        scanner.dismiss(animated: true) { [weak self] in
            (self?.bridge?.viewController as? NidooViewController)?.verifierLaPage()
        }
        if let appel { rendre(appel) }
    }

    public func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFinishWith scan: VNDocumentCameraScan) {
        let images = (0..<min(8, scan.pageCount)).map { scan.imageOfPage(at: $0) }
        // (la page dit « Mochi lit ton ticket » pendant que le scanner se referme)
        notifyListeners("ticketPris", data: [:])
        finirTicket(controller) { appel in
            DispatchQueue.global(qos: .userInitiated).async { appel.resolve(NidooPlugin.lu(images)) }
        }
    }

    public func documentCameraViewControllerDidCancel(_ controller: VNDocumentCameraViewController) {
        finirTicket(controller) { $0.resolve(["annule": true]) }
    }

    public func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFailWithError error: Error) {
        finirTicket(controller) { $0.resolve(["indisponible": true]) }
    }
}

private extension CGImagePropertyOrientation {
    init(_ o: UIImage.Orientation) {
        switch o {
        case .up: self = .up
        case .down: self = .down
        case .left: self = .left
        case .right: self = .right
        case .upMirrored: self = .upMirrored
        case .downMirrored: self = .downMirrored
        case .leftMirrored: self = .leftMirrored
        case .rightMirrored: self = .rightMirrored
        @unknown default: self = .up
        }
    }
}
