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

    /// Au retour de l'appareil photo : la page est-elle toujours là ? (EcranDepart.verifier)
    func verifierLaPage() { depart?.verifier() }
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
    /// L'adresse de la page, gardée : une page arrêtée par iOS ne la connaît parfois plus.
    private var adresse: URL?

    init(_ page: WKWebView) {
        self.page = page
        super.init()
        let c = page.configuration.userContentController
        c.addUserScript(WKUserScript(source: Self.guet, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        c.add(self, name: "nidooDepart")
        poser()
        let n = NotificationCenter.default
        n.addObserver(self, selector: #selector(partir), name: UIApplication.didEnterBackgroundNotification, object: nil)
        n.addObserver(self, selector: #selector(revenir), name: UIApplication.willEnterForegroundNotification, object: nil)
    }

    // Le retour sans flash blanc (Elisa, 29 déc. : « quand on part et revient sur l'application ça fait un flash blanc »).
    // Pendant l'absence, iOS jette ce que la page avait dessiné, et parfois arrête la page elle-même : au retour, on voyait le
    // fond nu le temps qu'elle se redessine. En partant, on garde donc une image de l'écran, posée sur la page ; au retour, elle
    // reste jusqu'à ce que la page ait vraiment redessiné deux images, puis s'efface doucement.
    private var souvenir: UIImageView?
    private var retours = 0

    @objc private func partir() {
        retours += 1
        souvenir?.removeFromSuperview()
        souvenir = nil
        // (sous l'écran « nidoo », ou derrière l'appareil photo : rien à garder)
        guard voile == nil, let page, page.window != nil, page.bounds.width > 0 else { return }
        var entiere = false
        let image = UIGraphicsImageRenderer(bounds: page.bounds).image { _ in
            entiere = page.drawHierarchy(in: page.bounds, afterScreenUpdates: false)
        }
        guard entiere else { return }
        let v = UIImageView(image: image)
        v.frame = page.bounds
        v.isUserInteractionEnabled = false
        v.accessibilityElementsHidden = true
        page.addSubview(v)
        souvenir = v
    }

    @objc private func revenir() {
        guard let page, souvenir != nil else { return }
        retours += 1
        let t = retours
        page.callAsyncJavaScript(Self.redessinee, arguments: [:], in: nil, in: .page) { [weak self] r in
            guard let self, self.retours == t else { return }
            if case .success = r { self.oublier(doucement: true) }
            // sinon la page vient d'être arrêtée : elle repart, et l'écran « nidoo » prendra la place de l'image (poser)
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) { [weak self] in
            guard let self, self.retours == t, self.souvenir != nil else { return }
            self.oublier(doucement: true)
            self.verifier()
        }
    }

    private func oublier(doucement: Bool) {
        guard let v = souvenir else { return }
        souvenir = nil
        guard doucement else { return v.removeFromSuperview() }
        UIView.animate(withDuration: 0.18, animations: { v.alpha = 0 }, completion: { _ in v.removeFromSuperview() })
    }

    /// Deux images dessinées, et les photos à l'écran relues (iOS les oublie aussi) ; une demi-seconde au plus.
    private static let redessinee = """
    const image = () => new Promise((ok) => requestAnimationFrame(() => ok()))
    const vues = [...document.images].filter((i) => { const r = i.getBoundingClientRect(); return i.complete && i.naturalWidth && r.width && r.bottom > 0 && r.top < innerHeight })
    await Promise.race([Promise.all(vues.slice(0, 80).map((i) => i.decode().catch(() => 0))), new Promise((ok) => setTimeout(ok, 500))])
    await image()
    await image()
    return true
    """

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        switch message.body as? String {
        case "peint": adresse = page?.url ?? adresse; lever()
        case "pret": fond(clair)
        case "recharge": poser()
        case "commence": poser() // (déjà posée, sauf si iOS a arrêté la page sans qu'elle le dise)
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
        retours += 1
        oublier(doucement: false)
        fond(Self.violet)
        // la page ne répond pas : on ne la cache pas pour autant (huit secondes, c'était trop court sur un téléphone très lent :
        // le mot s'en allait avant que la page soit là ; les touches, elles, passent au travers)
        tour += 1
        let t = tour
        DispatchQueue.main.asyncAfter(deadline: .now() + 20) { [weak self] in
            if self?.tour == t { self?.lever() }
        }
    }

    /// L'appareil photo prend beaucoup de mémoire : iOS arrête parfois la page derrière lui, et on revenait sur un écran blanc
    /// (Elisa, 28 déc. : « quand on quitte, ça devient blanc »). On demande à la page si elle a encore quelque chose à montrer ;
    /// vide ou muette, elle repart sous l'écran « nidoo ».
    func verifier() {
        guard voile == nil, let page else { return }
        var repondu = false
        page.evaluateJavaScript("(document.getElementById('root') || {}).childElementCount || 0") { [weak self] r, _ in
            guard !repondu else { return }
            repondu = true
            if ((r as? NSNumber)?.intValue ?? 0) == 0 { self?.relancer() }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in
            guard !repondu else { return }
            repondu = true
            self?.relancer()
        }
    }

    private func relancer() {
        guard voile == nil, let page else { return }
        poser()
        if page.url != nil { page.reload() } else if let u = adresse { page.load(URLRequest(url: u)) }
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
      dit('commence')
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
