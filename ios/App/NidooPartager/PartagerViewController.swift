import UIKit
import UniformTypeIdentifiers

/// « Partager › NIDOO » (Elisa, 26 déc.) : une recette, une vidéo ou un produit vu dans une autre appli arrive dans Nidoo
/// d'un toucher, sans copier ni coller. Ici, on ne lit que l'adresse : c'est l'appli qui lit la page, et rien n'est ajouté
/// sans qu'on le valide.
///
/// Le lien part avec l'ouverture de l'appli (nidoo://ouvrir/partage/…). Il est aussi posé dans le trousseau partagé
/// (Coffre.swift) : si l'iPhone ne laisse pas ouvrir l'appli d'ici, elle le prend la prochaine fois qu'on l'ouvre.
@objc(PartagerViewController)
final class PartagerViewController: UIViewController {
    private let fond = CAGradientLayer()
    private let titre = UILabel()
    private let detail = UILabel()
    private let bouton = UIButton(type: .system)
    private var parti = false

    override func viewDidLoad() {
        super.viewDidLoad()
        overrideUserInterfaceStyle = .light
        dessiner()
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard !parti else { return }
        parti = true
        Task { @MainActor in await partager() }
    }

    @MainActor private func partager() async {
        guard let u = await lien() else {
            return dire("Pas de lien ici", "Nidoo sait lire un lien : une recette, une vidéo, un produit.")
        }
        let chemin = LienPartage.chemin(u)
        let garde = Coffre.ecrire("partage", Data(chemin.utf8))
        if await ouvrir(Partage.lien(chemin)) {
            try? await Task.sleep(nanoseconds: 400_000_000)
            return finir()
        }
        if garde { dire("C’est gardé", "Ouvre Nidoo : ton lien t’y attend.") }
        else { dire("Je n’ai pas pu ouvrir Nidoo", "Copie le lien, puis dans Nidoo : Organiser, Courses, « Colle un lien ».") }
    }

    /// L'adresse partagée d'abord ; sinon, la première écrite dans le texte.
    @MainActor private func lien() async -> URL? {
        let recus = (extensionContext?.inputItems as? [NSExtensionItem]) ?? []
        let pieces = recus.flatMap { $0.attachments ?? [] }
        for p in pieces where p.hasItemConformingToTypeIdentifier(UTType.url.identifier) {
            let x = try? await p.loadItem(forTypeIdentifier: UTType.url.identifier)
            let u = (x as? URL) ?? (x as? Data).flatMap { URL(dataRepresentation: $0, relativeTo: nil) }
            if let u, LienPartage.bon(u) { return u }
        }
        for p in pieces where p.hasItemConformingToTypeIdentifier(UTType.plainText.identifier) {
            let x = try? await p.loadItem(forTypeIdentifier: UTType.plainText.identifier)
            let t = (x as? String) ?? (x as? Data).flatMap { String(data: $0, encoding: .utf8) }
            if let u = t.flatMap(LienPartage.dans) { return u }
        }
        return recus.compactMap { $0.attributedContentText?.string }.compactMap(LienPartage.dans).first
    }

    /// Une extension n'a pas de bouton « ouvrir mon appli » : on le demande à l'application qui la porte.
    @MainActor private func ouvrir(_ u: URL) async -> Bool {
        var r: UIResponder? = self
        while let x = r {
            if let app = x as? UIApplication {
                return await withCheckedContinuation { c in app.open(u, options: [:]) { c.resume(returning: $0) } }
            }
            r = x.next
        }
        return false
    }

    @objc private func finir() { extensionContext?.completeRequest(returningItems: nil) }

    // ───── L'écran : le lavande de Nidoo, Mochi au milieu, une phrase ─────

    private func police(_ taille: CGFloat, _ poids: UIFont.Weight, _ style: UIFont.TextStyle) -> UIFont {
        let f = UIFont.systemFont(ofSize: taille, weight: poids)
        let rond = f.fontDescriptor.withDesign(.rounded).map { UIFont(descriptor: $0, size: taille) } ?? f
        return UIFontMetrics(forTextStyle: style).scaledFont(for: rond)
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        fond.frame = view.bounds
    }

    private func dessiner() {
        let encre = UIColor(red: 0x3C / 255, green: 0x38 / 255, blue: 0x52 / 255, alpha: 1)
        let violet = UIColor(red: 0x68 / 255, green: 0x40 / 255, blue: 0xCC / 255, alpha: 1)
        // le même ciel que le haut des feuilles de l'appli
        fond.colors = [UIColor(red: 0xE9 / 255, green: 0xE0 / 255, blue: 0xFC / 255, alpha: 1).cgColor, UIColor(red: 0xF8 / 255, green: 0xF7 / 255, blue: 0xFC / 255, alpha: 1).cgColor]
        fond.locations = [0, 0.7]
        view.layer.insertSublayer(fond, at: 0)

        let mochi = UIImageView(image: UIImage(named: "mochi.png"))
        mochi.contentMode = .scaleAspectFit
        mochi.isAccessibilityElement = false
        titre.text = Langue.tr("Je l’emmène dans Nidoo…")
        titre.font = police(22, .bold, .title2)
        titre.textColor = encre
        titre.accessibilityTraits = .header
        detail.font = police(17, .regular, .body)
        detail.textColor = encre.withAlphaComponent(0.72)
        detail.isHidden = true
        for l in [titre, detail] {
            l.numberOfLines = 0
            l.textAlignment = .center
            l.adjustsFontForContentSizeCategory = true
        }
        var r = UIButton.Configuration.filled()
        r.attributedTitle = AttributedString("D’accord", attributes: AttributeContainer([.font: police(17, .semibold, .headline)]))
        r.baseBackgroundColor = violet
        r.baseForegroundColor = .white
        r.cornerStyle = .capsule
        r.contentInsets = NSDirectionalEdgeInsets(top: 15, leading: 20, bottom: 15, trailing: 20)
        bouton.configuration = r
        bouton.addTarget(self, action: #selector(finir), for: .touchUpInside)
        bouton.isHidden = true

        let tout = UIStackView(arrangedSubviews: [mochi, titre, detail])
        tout.axis = .vertical
        tout.alignment = .center
        tout.spacing = 8
        tout.setCustomSpacing(18, after: mochi)
        for v in [tout, mochi, bouton] { v.translatesAutoresizingMaskIntoConstraints = false }
        view.addSubview(tout)
        view.addSubview(bouton)
        let zone = view.safeAreaLayoutGuide
        let milieu = tout.centerYAnchor.constraint(equalTo: zone.centerYAnchor, constant: -28)
        milieu.priority = .defaultHigh
        NSLayoutConstraint.activate([
            mochi.widthAnchor.constraint(equalToConstant: 132),
            mochi.heightAnchor.constraint(equalToConstant: 112),
            milieu,
            tout.topAnchor.constraint(greaterThanOrEqualTo: zone.topAnchor, constant: 24),
            tout.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 32),
            tout.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -32),
            tout.bottomAnchor.constraint(lessThanOrEqualTo: bouton.topAnchor, constant: -16),
            bouton.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 20),
            bouton.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -20),
            bouton.bottomAnchor.constraint(equalTo: zone.bottomAnchor, constant: -16),
        ])
    }

    @MainActor private func dire(_ t: String, _ d: String) {
        titre.text = Langue.tr(t)
        detail.text = Langue.tr(d)
        detail.isHidden = false
        bouton.isHidden = false
        UINotificationFeedbackGenerator().notificationOccurred(.warning)
        UIAccessibility.post(notification: .screenChanged, argument: titre)
    }
}
