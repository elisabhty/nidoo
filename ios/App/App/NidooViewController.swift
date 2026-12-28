import UIKit
import WebKit
import Capacitor

/// L'écran de l'appli, avec le pont vers les widgets en plus des plugins habituels.
class NidooViewController: CAPBridgeViewController {
    private var depart: EcranDepart?

    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(NidooPlugin())
        if let page = webView { depart = EcranDepart(page) }
    }
}

/// Le départ sans page blanche (Elisa, 28 déc. : « en ouvrant, il y a une page blanche, après ça met la page violette »).
/// L'image de lancement de l'iPhone (LaunchScreen) est la page violette « nidoo ». Elle disparaît dès que l'appli
/// démarre, alors que la page web n'est pas encore dessinée : on garde donc la même image posée dessus jusqu'à ce que la
/// page dise qu'elle est peinte (index.html dessine le même écran). Pareil quand elle se recharge (mise à jour, langue).
final class EcranDepart: NSObject, WKScriptMessageHandler {
    private static let violet = UIColor(red: 0x2c / 255, green: 0x1b / 255, blue: 0x70 / 255, alpha: 1)
    private weak var page: WKWebView?
    private let clair = UIColor(red: 248.0 / 255, green: 247.0 / 255, blue: 252.0 / 255, alpha: 1)
    private var voile: UIView?
    private var tour = 0

    init(_ page: WKWebView) {
        self.page = page
        super.init()
        let c = page.configuration.userContentController
        c.addUserScript(WKUserScript(source: Self.guet, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        c.add(self, name: "nidooDepart")
        poser()
    }

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        switch message.body as? String {
        case "peint": lever()
        case "pret": fond(clair)
        case "recharge": poser()
        default: break
        }
    }

    private func poser() {
        guard voile == nil, let page, let v = UIStoryboard(name: "LaunchScreen", bundle: nil).instantiateInitialViewController()?.view else { return }
        v.frame = page.bounds
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        v.isUserInteractionEnabled = false
        v.accessibilityElementsHidden = true
        page.addSubview(v)
        voile = v
        fond(Self.violet)
        // la page ne répond pas : on ne la cache pas pour autant (huit secondes, c'était trop court sur un téléphone très lent :
        // le mot s'en allait avant que la page soit là ; les touches, elles, passent au travers)
        tour += 1
        let t = tour
        DispatchQueue.main.asyncAfter(deadline: .now() + 20) { [weak self] in
            if self?.tour == t { self?.lever() }
        }
    }

    private func lever() {
        voile?.removeFromSuperview()
        voile = nil
    }

    private func fond(_ c: UIColor?) {
        page?.backgroundColor = c
        page?.scrollView.backgroundColor = c
        if #available(iOS 15.0, *) { page?.underPageBackgroundColor = c }
        page?.superview?.backgroundColor = c
    }

    /// Dans la page, avant tout le reste : « l'iPhone est déjà violet » (index.html prend la suite dans la même couleur),
    /// puis « c'est peint », « l'écran de chargement est parti », « la page s'en va ».
    private static let guet = """
    (function () {
      var m = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.nidooDepart
      if (!m) return
      window.nidooDepart = 'violet'
      var t0 = Date.now(), dit = function (x) { try { m.postMessage(x) } catch (e) {} }
      function finir() { if (document.querySelector('.demarrage')) setTimeout(finir, 300); else dit('pret') }
      ;(function voir() {
        if (!document.querySelector('.demarrage') && Date.now() - t0 < 5000) return requestAnimationFrame(voir)
        requestAnimationFrame(function () { requestAnimationFrame(function () { dit('peint'); finir() }) })
      })()
      addEventListener('pagehide', function (e) { if (!e.persisted) dit('recharge') })
      addEventListener('pageshow', function (e) { if (e.persisted) { dit('peint'); finir() } })
    })()
    """
}
