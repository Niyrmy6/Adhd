// REFERENCE STUB: not compiled by this repo. See native/README.md.
//
// Detects when a shielded app comes to the foreground and brings Ironclad Quest's
// "Royal Lockdown" screen to the front. Register it in AndroidManifest.xml:
//
//   <service
//       android:name=".ShieldAccessibilityService"
//       android:exported="false"
//       android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE">
//     <intent-filter>
//       <action android:name="android.accessibilityservice.AccessibilityService" />
//     </intent-filter>
//     <meta-data android:name="android.accessibilityservice"
//                android:resource="@xml/shield_accessibility_config" />
//   </service>
//
// res/xml/shield_accessibility_config.xml:
//   <accessibility-service
//       android:accessibilityEventTypes="typeWindowStateChanged"
//       android:accessibilityFeedbackType="feedbackGeneric"
//       android:canRetrieveWindowContent="false"
//       android:description="@string/shield_accessibility_description" />
//
// Alternative without accessibility: poll UsageStatsManager.queryEvents() every ~1s from a
// foreground service and look for ACTIVITY_RESUMED events. Slower and uses more battery.

package com.ironclad.quest

import android.accessibilityservice.AccessibilityService
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.view.accessibility.AccessibilityEvent

class ShieldAccessibilityService : AccessibilityService() {

    companion object {
        var onBlocked: ((pkg: String, label: String) -> Unit)? = null

        fun isEnabled(ctx: Context): Boolean {
            val me = ComponentName(ctx, ShieldAccessibilityService::class.java).flattenToString()
            val enabled = Settings.Secure.getString(ctx.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
            return enabled.split(':').any { it.equals(me, ignoreCase = true) }
        }
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent) {
        if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val pkg = event.packageName?.toString() ?: return
        if (pkg == packageName || !ShieldStore.isBlocked(this, pkg)) return

        val label = try {
            packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString()
        } catch (e: Exception) { pkg }

        onBlocked?.invoke(pkg, label)

        // Bring our app forward on the lockdown route. MainActivity should read the
        // deep link and tell the web layer to open the Siege overlay.
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse("ironcladquest://lockdown?app=" + Uri.encode(label)))
            .setPackage(packageName)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        startActivity(intent)
    }

    override fun onInterrupt() = Unit
}
