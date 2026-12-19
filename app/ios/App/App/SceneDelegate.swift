import UIKit
import Capacitor
import WebKit

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = Stats8Brygga()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

// Kanalbryggan (stats-server README steg 4): JavaScript kan inte se TestFlight, så appen talar om kanalen innan sidan laddas.
class Stats8Brygga: CAPBridgeViewController {
    override func capacitorDidLoad() {
        let kanal = Bundle.main.appStoreReceiptURL?.lastPathComponent == "sandboxReceipt" ? "testflight" : "appstore"
        webView?.configuration.userContentController.addUserScript(WKUserScript(
            source: "window.STATS8_KANAL='\(kanal)';", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
}
