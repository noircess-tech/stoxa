import Foundation
import Capacitor
import Security

@objc(StoxaSessionVaultPlugin)
public class StoxaSessionVaultPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StoxaSessionVaultPlugin"
    public let jsName = "StoxaSessionVault"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "write", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clear", returnType: CAPPluginReturnPromise)
    ]
    private var query: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "com.noircess.stoxa.session", kSecAttrAccount as String: "organisation"]
    }
    public override func load() {
        // Keychain can survive uninstall. Never restore a previous installation.
        let marker = "stoxa.session.installation.v1"
        if !UserDefaults.standard.bool(forKey: marker) {
            let status = SecItemDelete(query as CFDictionary)
            if status == errSecSuccess || status == errSecItemNotFound {
                UserDefaults.standard.set(true, forKey: marker)
            }
        }
    }
    @objc func read(_ call: CAPPluginCall) {
        guard UserDefaults.standard.bool(forKey: "stoxa.session.installation.v1") else { call.reject("Secure storage initialization failed"); return }
        var request = query
        request[kSecReturnData as String] = true
        request[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        let status = SecItemCopyMatching(request as CFDictionary, &item)
        if status == errSecItemNotFound { call.resolve(); return }
        guard status == errSecSuccess, let data = item as? Data, let token = String(data: data, encoding: .utf8) else { call.reject("Secure storage read failed"); return }
        call.resolve(["token": token])
    }
    @objc func write(_ call: CAPPluginCall) {
        guard UserDefaults.standard.bool(forKey: "stoxa.session.installation.v1"), let token = call.getString("token"), token.range(of: "^[A-Za-z0-9_-]{43}$", options: .regularExpression) != nil else { call.reject("Missing token"); return }
        let data = Data(token.utf8)
        var status = SecItemUpdate(query as CFDictionary, [kSecValueData as String: data] as CFDictionary)
        if status == errSecItemNotFound {
            var request = query
            request[kSecValueData as String] = data
            request[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
            status = SecItemAdd(request as CFDictionary, nil)
        }
        if status == errSecSuccess { call.resolve() } else { call.reject("Secure storage write failed") }
    }
    @objc func clear(_ call: CAPPluginCall) {
        let status = SecItemDelete(query as CFDictionary)
        if status == errSecSuccess || status == errSecItemNotFound { call.resolve() } else { call.reject("Secure storage removal failed") }
    }
}
