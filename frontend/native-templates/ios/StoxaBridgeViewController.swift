import Capacitor
import UIKit

@objc(StoxaBridgeViewController)
class StoxaBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(StoxaSessionVaultPlugin())
    }
}
