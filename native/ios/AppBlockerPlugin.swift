// REFERENCE STUB: not compiled by this repo. Copy into a Capacitor iOS project
// (ios/App/App/) and adapt. See native/README.md.
//
// JS contract: src/services/appBlocker/capacitorAdapter.js
//
// iOS pieces used (iOS 16+):
//  - FamilyControls: AuthorizationCenter.shared.requestAuthorization(for: .individual)
//    shows Apple's Screen Time permission sheet. Requires the
//    com.apple.developer.family-controls entitlement, which Apple must approve
//    for distribution.
//  - FamilyActivityPicker (SwiftUI): the ONLY way to choose apps. iOS never reveals which
//    apps are installed; you receive opaque ApplicationTokens. So `listInstalledApps`
//    returns [] and the native side presents the picker instead.
//  - ManagedSettingsStore.shield: applies the system shield to the selected apps.
//  - DeviceActivity + a DeviceActivityMonitor extension: re-applies the shield after a
//    temporary pass and clears it at midnight, even if the app isn't running.
//  - ShieldConfigurationDataSource extension: style the system shield screen in Victorian
//    colours. ShieldActionDelegate extension: handle its buttons. Extensions talk to the
//    app through a shared App Group (UserDefaults(suiteName:)).

import Capacitor
import DeviceActivity
import FamilyControls
import Foundation
import ManagedSettings
import SwiftUI

@objc(AppBlockerPlugin)
public class AppBlockerPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AppBlockerPlugin"
    public let jsName = "AppBlocker"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getShieldPermissions", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestShieldPermissions", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listInstalledApps", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pickApps", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "applyShield", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liftShield", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "grantPass", returnType: CAPPluginReturnPromise),
    ]

    private let store = ManagedSettingsStore()
    private let defaults = UserDefaults(suiteName: "group.com.ironclad.quest")
    private var selection = FamilyActivitySelection()

    @objc func getShieldPermissions(_ call: CAPPluginCall) {
        let status: String
        switch AuthorizationCenter.shared.authorizationStatus {
        case .approved: status = "granted"
        case .denied: status = "denied"
        default: status = "prompt"
        }
        call.resolve(["status": status])
    }

    @objc func requestShieldPermissions(_ call: CAPPluginCall) {
        Task {
            do {
                try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
                call.resolve(["status": "granted"])
            } catch {
                call.resolve(["status": "denied"])
            }
        }
    }

    @objc func listInstalledApps(_ call: CAPPluginCall) {
        call.resolve(["apps": []]) // not possible on iOS; use pickApps
    }

    /// Presents Apple's FamilyActivityPicker so the user chooses which apps to shield.
    @objc func pickApps(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let binding = Binding<FamilyActivitySelection>(
                get: { self.selection },
                set: { self.selection = $0 }
            )
            let picker = NavigationView {
                FamilyActivityPicker(selection: binding)
                    .toolbar {
                        Button("Done") {
                            self.bridge?.viewController?.dismiss(animated: true)
                            self.saveSelection()
                            call.resolve(["count": self.selection.applicationTokens.count])
                        }
                    }
            }
            self.bridge?.viewController?.present(UIHostingController(rootView: picker), animated: true)
        }
    }

    @objc func applyShield(_ call: CAPPluginCall) {
        loadSelection()
        store.shield.applications = selection.applicationTokens.isEmpty ? nil : selection.applicationTokens
        store.shield.applicationCategories = selection.categoryTokens.isEmpty
            ? nil : .specific(selection.categoryTokens)
        store.shield.webDomains = selection.webDomainTokens.isEmpty ? nil : selection.webDomainTokens
        scheduleMidnightReset()
        call.resolve()
    }

    @objc func liftShield(_ call: CAPPluginCall) {
        store.clearAllSettings()
        call.resolve()
    }

    /// Temporary parley: lift now, and let the DeviceActivityMonitor extension re-apply
    /// the shield when the interval ends (intervalDidEnd).
    @objc func grantPass(_ call: CAPPluginCall) {
        let minutes = call.getInt("minutes") ?? 10
        store.clearAllSettings()
        let now = Date()
        let end = now.addingTimeInterval(TimeInterval(minutes * 60))
        let cal = Calendar.current
        let schedule = DeviceActivitySchedule(
            intervalStart: cal.dateComponents([.hour, .minute, .second], from: now),
            intervalEnd: cal.dateComponents([.hour, .minute, .second], from: end),
            repeats: false
        )
        try? DeviceActivityCenter().startMonitoring(.init("ironclad.pass"), during: schedule)
        call.resolve()
    }

    private func scheduleMidnightReset() {
        let schedule = DeviceActivitySchedule(
            intervalStart: DateComponents(hour: 0, minute: 0),
            intervalEnd: DateComponents(hour: 23, minute: 59),
            repeats: true
        )
        try? DeviceActivityCenter().startMonitoring(.init("ironclad.daily"), during: schedule)
    }

    private func saveSelection() {
        if let data = try? JSONEncoder().encode(selection) { defaults?.set(data, forKey: "selection") }
    }

    private func loadSelection() {
        if let data = defaults?.data(forKey: "selection"),
           let saved = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data) {
            selection = saved
        }
    }
}
