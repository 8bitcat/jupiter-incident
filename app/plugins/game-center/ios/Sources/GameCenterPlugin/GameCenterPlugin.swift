import Foundation
import Capacitor
import GameKit

// Game Center för 2011 Jupiter Incident (utbyggnaden 2026-12-14, E5): inloggning, prestationer och topplistan.
// Egen plugin i stället för ett okänt npm-paket – bara GameKit, ingen nätverkskod av vår egen.
// JS: window.Capacitor.Plugins.GameCenter (js/gc.js).
@objc(GameCenterPlugin)
public class GameCenterPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate {
    public let identifier = "GameCenterPlugin"
    public let jsName = "GameCenter"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unlockAchievement", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "submitScore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showLeaderboard", returnType: CAPPluginReturnPromise),
    ]

    private var vantar: [CAPPluginCall] = []
    private var startad = false

    @objc func signIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if GKLocalPlayer.local.isAuthenticated { call.resolve(["ok": true]); return }
            self.vantar.append(call)
            if self.startad { return }
            self.startad = true
            GKLocalPlayer.local.authenticateHandler = { [weak self] vc, error in
                guard let self = self else { return }
                if let vc = vc { self.bridge?.viewController?.present(vc, animated: true); return }
                let ok = GKLocalPlayer.local.isAuthenticated
                let svar = self.vantar; self.vantar = []
                for c in svar {
                    if ok { c.resolve(["ok": true]) } else { c.reject(error?.localizedDescription ?? "not signed in") }
                }
                if !ok { self.startad = false }
            }
        }
    }

    @objc func unlockAchievement(_ call: CAPPluginCall) {
        guard let id = call.getString("achievementID") else { call.reject("achievementID missing"); return }
        let a = GKAchievement(identifier: id)
        a.percentComplete = 100
        a.showsCompletionBanner = true
        GKAchievement.report([a]) { error in
            if let error = error { call.reject(error.localizedDescription) } else { call.resolve() }
        }
    }

    @objc func submitScore(_ call: CAPPluginCall) {
        guard let id = call.getString("leaderboardID"), let v = call.getInt("totalScoreAmount") else {
            call.reject("leaderboardID/totalScoreAmount missing"); return
        }
        GKLeaderboard.submitScore(v, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [id]) { error in
            if let error = error { call.reject(error.localizedDescription) } else { call.resolve() }
        }
    }

    @objc func showLeaderboard(_ call: CAPPluginCall) {
        guard let id = call.getString("leaderboardID") else { call.reject("leaderboardID missing"); return }
        DispatchQueue.main.async {
            let vc = GKGameCenterViewController(leaderboardID: id, playerScope: .global, timeScope: .allTime)
            vc.gameCenterDelegate = self
            self.bridge?.viewController?.present(vc, animated: true) { call.resolve() }
        }
    }

    public func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
        gameCenterViewController.dismiss(animated: true)
    }
}
