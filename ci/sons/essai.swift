import AppKit
import WebKit
import AVFoundation
enum E { struct Demande { let id: String; let debut: Double; let duree: Double }
    static func preparer(_ donnees: Data, _ d: Demande) throws -> URL {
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

}
// la même réponse que Capacitor 8.6.2 (WebViewAssetHandler) pour un fichier audio demandé sans Range
final class H: NSObject, WKURLSchemeHandler, WKScriptMessageHandler {
    let sons = URL(fileURLWithPath: "public/sons/nuit")
    func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
        let u = t.request.url!
        if u.pathExtension == "mp3" {
            guard let d = try? Data(contentsOf: sons.appendingPathComponent(u.lastPathComponent)) else { t.didFailWithError(URLError(.fileDoesNotExist)); return }
            t.didReceive(URLResponse(url: u, mimeType: "audio/mpeg", expectedContentLength: d.count, textEncodingName: nil)); t.didReceive(d)
        } else {
            let d = Data("<script>(async()=>{const l=[];for(const n of ['cocon','coeur','chut','nuage','pluie','vagues','voiture','souffle','fredonne','boite','absent']){try{const r=await fetch('./'+n+'.mp3');const b=await r.arrayBuffer();l.push(n+' ok='+r.ok+' status='+r.status+' octets='+b.byteLength)}catch(e){l.push(n+' ECHEC '+e)}}window.webkit.messageHandlers.dit.postMessage(l.join('\\n'))})()</script>".utf8)
            t.didReceive(HTTPURLResponse(url: u, statusCode: 200, httpVersion: nil, headerFields: ["Content-Type": "text/html"])!); t.didReceive(d)
        }
        t.didFinish()
    }
    func webView(_ w: WKWebView, stop t: WKURLSchemeTask) {}
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        print(m.body)
        for (n, b) in [("cocon",38.4),("coeur",29.0),("chut",28.0),("pluie",27.6),("vagues",32.45),("voiture",33.6),("souffle",27.6),("boite",73.631)] {
            do {
                let u = try E.preparer(try Data(contentsOf: sons.appendingPathComponent(n + ".mp3")), .init(id: n, debut: 0.05, duree: b))
                let p = try AVAudioPlayer(contentsOf: u); print("boucle", n, p.duration)
            } catch { print("boucle", n, "ERREUR", error) }
        }
        exit(0)
    }
}
let app = NSApplication.shared, h = H(), conf = WKWebViewConfiguration()
conf.setURLSchemeHandler(h, forURLScheme: "capacitor"); conf.userContentController.add(h, name: "dit")
let w = WKWebView(frame: .zero, configuration: conf)
w.load(URLRequest(url: URL(string: "capacitor://localhost/index.html")!))
DispatchQueue.main.asyncAfter(deadline: .now() + 60) { print("TROP LONG"); exit(1) }
app.run()
