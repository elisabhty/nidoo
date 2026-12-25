import Foundation
import UIKit
import Capacitor
import AVFoundation
import MediaPlayer

// Dans son propre fichier (comme NidooTele.swift). La méthode reste déclarée dans la liste de NidooPlugin.swift.

/// Les sons doux des nuits du bébé (Elisa, 25 déc.), joués par l'iPhone et non par la page : ils continuent écran
/// verrouillé (UIBackgroundModes « audio », Info.plist), bouclent sans couture, s'éteignent tout doucement à l'heure
/// choisie, et se mettent en pause depuis l'écran verrouillé. La page : src/lib/sonsNuit.ts.
extension NidooPlugin {
    @objc func sonNuit(_ call: CAPPluginCall) {
        let action = call.getString("action") ?? "etat"
        DispatchQueue.main.async {
            let nuit = SonNuit.partage
            nuit.prevenir = { [weak self] etat in self?.notifyListeners("sonNuit", data: etat) }
            switch action {
            case "jouer":
                guard let id = call.getString("id"), let texte = call.getString("donnees"), let donnees = Data(base64Encoded: texte),
                      let duree = call.getDouble("duree"), let secondes = call.getDouble("secondes") else {
                    call.reject("Son incomplet")
                    return
                }
                let demande = SonNuit.Demande(id: id, titre: call.getString("titre") ?? "NIDOO", debut: call.getDouble("debut") ?? 0, duree: duree, secondes: secondes, fondu: call.getDouble("fondu") ?? 90)
                nuit.jouer(donnees, demande) { erreur in
                    if let erreur { call.reject(erreur) } else { call.resolve(nuit.etat) }
                }
                return
            case "minuterie":
                nuit.minuterie(call.getDouble("secondes") ?? 1800)
            case "pause":
                nuit.pause()
            case "reprendre":
                nuit.reprendre()
            case "arreter":
                nuit.arreter()
            default:
                break
            }
            call.resolve(nuit.etat)
        }
    }
}

/// Tout se passe sur le fil principal, sauf la préparation du fichier.
final class SonNuit: NSObject {
    static let partage = SonNuit()

    struct Demande {
        let id: String
        let titre: String
        /// la partie du fichier qui boucle, en secondes
        let debut: Double
        let duree: Double
        /// dans combien de temps il s'éteint, et la durée du fondu de fin
        let secondes: Double
        let fondu: Double
    }

    /// Le son a changé sans l'appli (écran verrouillé, appel, fin) : la page montre la même chose.
    var prevenir: (([String: Any]) -> Void)?

    private var lecteur: AVAudioPlayer?
    private var demande: Demande?
    /// en lecture : l'heure de la fin ; en pause : ce qu'il restait
    private var fin: Date?
    private var reste: Double = 0
    private var attendus: [DispatchWorkItem] = []
    private var tour = 0
    private var avant: (categorie: AVAudioSession.Category, mode: AVAudioSession.Mode, options: AVAudioSession.CategoryOptions)?
    private var branche = false

    var etat: [String: Any] {
        ["id": lecteur == nil ? "" : (demande?.id ?? ""), "pause": fin == nil, "reste": resteMaintenant]
    }

    private var resteMaintenant: Double { fin.map { max(0, $0.timeIntervalSinceNow) } ?? reste }

    // ───── Jouer ─────

    func jouer(_ donnees: Data, _ d: Demande, fini: @escaping (String?) -> Void) {
        tour += 1
        let moi = tour
        DispatchQueue.global(qos: .userInitiated).async {
            let boucle = Result { try SonNuit.preparer(donnees, d) }
            DispatchQueue.main.async {
                // un autre son demandé entre-temps, ou « stop »
                guard moi == self.tour else { return fini(nil) }
                do {
                    try self.lancer(try boucle.get(), d)
                    fini(nil)
                } catch {
                    self.arreter()
                    fini("Lecture impossible : \(error.localizedDescription)")
                }
            }
        }
    }

    /// La boucle seule, décompressée : un fichier sans compression se répète à l'échantillon près, sans petit blanc.
    private static func preparer(_ donnees: Data, _ d: Demande) throws -> URL {
        let dossier = FileManager.default.temporaryDirectory
        let recu = dossier.appendingPathComponent("nuit-recu-\(UUID().uuidString).mp3")
        try donnees.write(to: recu)
        defer { try? FileManager.default.removeItem(at: recu) }
        let source = try AVAudioFile(forReading: recu)
        let format = source.processingFormat
        let sr = format.sampleRate
        source.framePosition = min(source.length, AVAudioFramePosition(d.debut * sr))
        var manque = min(source.length - source.framePosition, AVAudioFramePosition(d.duree * sr))
        guard manque > 0, let tampon = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: 32768) else {
            throw NSError(domain: "NidooNuit", code: 1, userInfo: [NSLocalizedDescriptionKey: "fichier vide"])
        }
        let sortie = dossier.appendingPathComponent("nuit-\(d.id).caf")
        try? FileManager.default.removeItem(at: sortie)
        let reglages: [String: Any] = [
            AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: sr, AVNumberOfChannelsKey: format.channelCount,
            AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false,
        ]
        let ecrit = try AVAudioFile(forWriting: sortie, settings: reglages, commonFormat: format.commonFormat, interleaved: format.isInterleaved)
        while manque > 0 {
            try source.read(into: tampon, frameCount: AVAudioFrameCount(min(manque, 32768)))
            if tampon.frameLength == 0 { break }
            try ecrit.write(from: tampon)
            manque -= AVAudioFramePosition(tampon.frameLength)
        }
        return sortie
    }

    private func lancer(_ fichier: URL, _ d: Demande) throws {
        brancher()
        try ouvrirSession()
        let nouveau = try AVAudioPlayer(contentsOf: fichier)
        nouveau.numberOfLoops = -1
        nouveau.volume = 0
        nouveau.prepareToPlay()
        guard nouveau.play() else { throw NSError(domain: "NidooNuit", code: 2, userInfo: [NSLocalizedDescriptionKey: "le son ne part pas"]) }
        // d'un son à l'autre : l'ancien s'efface pendant que le nouveau arrive
        if let ancien = lecteur {
            ancien.setVolume(0, fadeDuration: 0.8)
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.9) { ancien.stop() }
        }
        lecteur = nouveau
        demande = d
        planifier(d.secondes, arrivee: 1.6)
    }

    // ───── La minuterie ─────

    /// Le volume qu'il doit avoir à tant de secondes de la fin : 1, puis de 1 à 0 pendant le fondu.
    private func planifier(_ secondes: Double, arrivee: Double) {
        attendus.forEach { $0.cancel() }
        attendus = []
        guard let lecteur, let d = demande else { return }
        fin = Date().addingTimeInterval(secondes)
        let fondu = max(1, d.fondu)
        lecteur.setVolume(Float(min(1, secondes / fondu)), fadeDuration: arrivee)
        let avantFondu = max(arrivee, secondes - fondu)
        plusTard(avantFondu) { [weak self] in self?.lecteur?.setVolume(0, fadeDuration: max(0.1, secondes - avantFondu)) }
        plusTard(secondes) { [weak self] in
            self?.arreter()
            self?.dire()
        }
        afficher()
    }

    private func plusTard(_ s: Double, _ faire: @escaping () -> Void) {
        let t = DispatchWorkItem(block: faire)
        attendus.append(t)
        DispatchQueue.main.asyncAfter(wallDeadline: .now() + s, execute: t)
    }

    func minuterie(_ secondes: Double) {
        guard lecteur != nil else { return }
        if fin == nil {
            reste = secondes
            afficher()
        } else {
            planifier(secondes, arrivee: 0.6)
        }
    }

    // ───── Pause, reprise, arrêt ─────

    func pause() {
        guard let lecteur, fin != nil else { return }
        reste = max(1, resteMaintenant)
        fin = nil
        attendus.forEach { $0.cancel() }
        attendus = []
        lecteur.pause()
        afficher()
    }

    func reprendre() {
        guard let lecteur, fin == nil else { return }
        do {
            try ouvrirSession()
            guard lecteur.play() else { return }
            planifier(reste, arrivee: 0.8)
        } catch {
            // un appel en cours : il reste en pause
        }
    }

    func arreter() {
        tour += 1
        attendus.forEach { $0.cancel() }
        attendus = []
        fin = nil
        reste = 0
        demande = nil
        guard let ancien = lecteur else { return }
        lecteur = nil
        ancien.setVolume(0, fadeDuration: 0.5)
        let moi = tour
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) {
            ancien.stop()
            // rien d'autre n'a démarré entre-temps : le son de l'appli redevient comme avant
            guard moi == self.tour, self.lecteur == nil else { return }
            let session = AVAudioSession.sharedInstance()
            try? session.setActive(false, options: .notifyOthersOnDeactivation)
            if let a = self.avant { try? session.setCategory(a.categorie, mode: a.mode, options: a.options) }
            self.avant = nil
        }
        afficher()
    }

    private func ouvrirSession() throws {
        let session = AVAudioSession.sharedInstance()
        if avant == nil { avant = (session.category, session.mode, session.categoryOptions) }
        try session.setCategory(.playback, mode: .default)
        try session.setActive(true)
    }

    private func dire() { prevenir?(etat) }

    // ───── L'écran verrouillé, les appels, les écouteurs ─────

    private func afficher() {
        let centre = MPNowPlayingInfoCenter.default()
        let ici = lecteur != nil
        let c = MPRemoteCommandCenter.shared()
        for bouton in [c.playCommand, c.pauseCommand, c.togglePlayPauseCommand, c.stopCommand] { bouton.isEnabled = ici }
        guard ici, let d = demande else {
            centre.nowPlayingInfo = nil
            return
        }
        centre.nowPlayingInfo = [
            MPMediaItemPropertyTitle: d.titre,
            MPMediaItemPropertyArtist: "NIDOO",
            // la barre montre le temps jusqu'à ce qu'il s'éteigne
            MPMediaItemPropertyPlaybackDuration: resteMaintenant,
            MPNowPlayingInfoPropertyElapsedPlaybackTime: 0,
            MPNowPlayingInfoPropertyPlaybackRate: fin == nil ? 0.0 : 1.0,
        ]
    }

    private func brancher() {
        guard !branche else { return }
        branche = true
        let c = MPRemoteCommandCenter.shared()
        c.playCommand.addTarget { [weak self] _ in self?.depuisEcran { $0.reprendre() } ?? .commandFailed }
        c.pauseCommand.addTarget { [weak self] _ in self?.depuisEcran { $0.pause() } ?? .commandFailed }
        c.stopCommand.addTarget { [weak self] _ in self?.depuisEcran { $0.arreter() } ?? .commandFailed }
        c.togglePlayPauseCommand.addTarget { [weak self] _ in self?.depuisEcran { $0.fin == nil ? $0.reprendre() : $0.pause() } ?? .commandFailed }

        let avis = NotificationCenter.default
        avis.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] n in
            guard let self, self.lecteur != nil, let brut = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt, let genre = AVAudioSession.InterruptionType(rawValue: brut) else { return }
            switch genre {
            case .began:
                self.pause()
            case .ended:
                let options = AVAudioSession.InterruptionOptions(rawValue: n.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt ?? 0)
                if options.contains(.shouldResume) { self.reprendre() }
            @unknown default:
                break
            }
            self.dire()
        }
        // les écouteurs ou l'enceinte retirés : pas de son qui part d'un coup sur le téléphone, à côté du lit
        avis.addObserver(forName: AVAudioSession.routeChangeNotification, object: nil, queue: .main) { [weak self] n in
            guard let self, self.lecteur != nil, let brut = n.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt, AVAudioSession.RouteChangeReason(rawValue: brut) == .oldDeviceUnavailable else { return }
            self.pause()
            self.dire()
        }
    }

    private func depuisEcran(_ faire: @escaping (SonNuit) -> Void) -> MPRemoteCommandHandlerStatus {
        guard lecteur != nil else { return .noActionableNowPlayingItem }
        DispatchQueue.main.async {
            faire(self)
            self.dire()
        }
        return .success
    }
}
