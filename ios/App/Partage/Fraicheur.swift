import CryptoKit
import Foundation
import WidgetKit

// Les widgets ne se redessinent que si ce qu'ils montrent a changé (Elisa, 25 déc. : « il y a des widgets qui clignotent »).
// Avant : tous, à chaque fois qu'on quittait l'appli, à chaque ouverture, et après chacun des personnages préparés (des
// dizaines de fois de suite après une mise à jour).

enum Fraicheur {
    private static var d: UserDefaults { Partage.reglages }

    /// L'empreinte d'un état de la maison ; l'heure du serveur, qui change à chaque lecture, n'y compte pas.
    static func empreinte(_ data: Data) -> String? {
        guard var o = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else { return nil }
        o["maintenant"] = nil
        guard let propre = try? JSONSerialization.data(withJSONObject: o, options: [.sortedKeys]) else { return nil }
        return SHA256.hash(data: propre).map { String(format: "%02x", $0) }.joined()
    }

    /// Un état vient d'être lu, par un widget ou un bouton. S'il est neuf, les autres widgets ne l'ont pas encore montré :
    /// la prochaine fois, on redessine.
    static func lu(_ data: Data) {
        let e = empreinte(data)
        d.set(e, forKey: "etat_lu")
        if e != d.string(forKey: "etat_dessine") { d.removeObject(forKey: "etat_dessine") }
    }

    static func oublier() { for k in ["etat_lu", "etat_dessine", "photos_vues"] { d.removeObject(forKey: k) } }

    /// Tous les widgets, avec le dernier état lu.
    static func redessiner() {
        d.set(d.string(forKey: "etat_lu"), forKey: "etat_dessine")
        WidgetCenter.shared.reloadAllTimelines()
    }

    /// L'appli passe derrière, ou un proche a fait quelque chose : on relit la maison, et on ne redessine que s'il y a du nouveau.
    /// `images` : des personnages viennent d'arriver, on redessine de toute façon, une seule fois.
    @discardableResult
    static func actualiser(images: Bool = false) async -> Bool {
        let cle = Partage.cle
        async let autres = actualiserLesAutres()
        let r = await NuitsServeur.demander("widget_etat")
        let ailleurs = await autres
        if r.refus == "CLE_INCONNUE" {
            // proche retiré de la maison, autre compte : les widgets demandent d'ouvrir l'appli
            WidgetCenter.shared.reloadAllTimelines()
            return true
        }
        // (sans réseau, rien n'a pu changer ; une autre maison pendant la question : cette réponse n'est plus pour elle)
        guard let data = r.data, Partage.cle == cle, let e = empreinte(data) else {
            if images { WidgetCenter.shared.reloadAllTimelines() }
            return images || ailleurs
        }
        d.set(data, forKey: "etat")
        d.set(Date().timeIntervalSince1970, forKey: "etat_le")
        d.set(e, forKey: "etat_lu")
        guard images || e != d.string(forKey: "etat_dessine") else { return ailleurs }
        redessiner()
        return true
    }

    // ───────── Ceux qui se lisent à part ─────────
    // « Nos nuits », « Ses deux maisons », « Budget » et ceux du mois ont leurs propres lectures : ils attendaient leur tour, une heure
    // ou quatre (28 déc.). On les relit avec le reste, seulement s'ils sont posés, et on ne redessine que ce qui a changé.

    private static func actualiserLesAutres() async -> Bool {
        let poses = await genresPoses()
        func pose(_ g: String) -> Bool { poses?.contains(g) ?? true }
        async let nuits = relireNuits(pose(NuitsMemoire.genre))
        async let deux = relireDeux(pose(DeuxMemoire.genre))
        async let argent = relireArgent(pose(BudgetMemoire.genre), duMois: MoisMemoire.genres.contains(where: pose))
        let l = await [nuits, deux, argent]
        return l.contains(true)
    }

    private static func relireNuits(_ pose: Bool) async -> Bool {
        guard pose, NuitsMemoire.age > 15 else { return false }
        let avant = NuitsMemoire.etat
        await NuitsEnvoi.commun.actualiser()
        return dessiner([NuitsMemoire.genre], NuitsMemoire.etat != avant)
    }

    private static func relireDeux(_ pose: Bool) async -> Bool {
        guard pose, DeuxMemoire.age > 15 else { return false }
        let avant = DeuxMemoire.etat
        return dessiner([DeuxMemoire.genre], await DeuxMemoire.actualiser() != avant)
    }

    private static func relireArgent(_ pose: Bool, duMois: Bool) async -> Bool {
        guard pose || duMois, BudgetMemoire.age > 15 else { return false }
        let avant = BudgetMemoire.etat, mois = MoisMemoire.etat
        if duMois { await MoisLecture.commune.relire() } else { _ = await BudgetMemoire.actualiser() }
        let montants = BudgetMemoire.etat != avant
        let a = dessiner([BudgetMemoire.genre], montants), b = dessiner(MoisMemoire.genres, montants || MoisMemoire.etat != mois)
        return a || b
    }

    private static func dessiner(_ genres: [String], _ change: Bool) -> Bool {
        if change { for g in genres { WidgetCenter.shared.reloadTimelines(ofKind: g) } }
        return change
    }

    /// Les widgets posés sur ce téléphone ; nil : iOS n'a pas répondu, on fait comme s'ils y étaient tous.
    private static func genresPoses() async -> Set<String>? {
        await withCheckedContinuation { suite in
            WidgetCenter.shared.getCurrentConfigurations { r in suite.resume(returning: (try? r.get()).map { Set($0.map(\.kind)) }) }
        }
    }

    // ───────── Plusieurs demandes rapprochées : un seul dessin ─────────

    private static var attente: DispatchWorkItem?

    /// Une fois que les images auront fini d'arriver (sur le fil principal) : une toutes les deux ou trois secondes, et l'appli est
    /// devant, personne ne regarde les widgets. Si on la quitte avant, elles se dessinent à ce moment-là.
    static func bientot() {
        attente?.cancel()
        let t = DispatchWorkItem {
            attente = nil
            WidgetCenter.shared.reloadAllTimelines()
        }
        attente = t
        DispatchQueue.main.asyncAfter(deadline: .now() + 8, execute: t)
    }

    /// L'appli s'en va : ce qui attendait se dessinera avec le reste (vrai : quelque chose attendait).
    static func reprendre() -> Bool {
        guard let t = attente else { return false }
        t.cancel()
        attente = nil
        return true
    }
}
