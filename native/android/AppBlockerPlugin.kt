// REFERENCE STUB: not compiled by this repo. Copy into a Capacitor Android project
// (android/app/src/main/java/<your/package>/) and adapt. See native/README.md.
//
// JS contract: src/services/appBlocker/capacitorAdapter.js
//
// Android pieces used:
//  - UsageStatsManager: which app is in the foreground. Needs the special
//    PACKAGE_USAGE_STATS permission, granted by the user in Settings > Usage access.
//  - AccessibilityService (ShieldAccessibilityService.kt): instant notification when a
//    shielded app comes to the foreground, so we can show the lock screen right away.
//    Google Play requires a prominent disclosure and policy declaration for this use.
//  - SYSTEM_ALERT_WINDOW (optional): draw the Siege overlay on top of the blocked app
//    instead of bringing our own Activity to the front.

package com.ironclad.quest

import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Process
import android.provider.Settings
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "AppBlocker")
class AppBlockerPlugin : Plugin() {

    override fun load() {
        // Let the accessibility service reach JS listeners ('blockedAttempt').
        ShieldAccessibilityService.onBlocked = { pkg, label ->
            notifyListeners("blockedAttempt", JSObject().put("appName", label).put("package", pkg))
        }
    }

    @PluginMethod
    fun getShieldPermissions(call: PluginCall) {
        val usage = hasUsageAccess()
        val accessibility = ShieldAccessibilityService.isEnabled(context)
        val overlay = Settings.canDrawOverlays(context)
        val ret = JSObject()
        ret.put("status", if (usage && accessibility) "granted" else "prompt")
        ret.put("usageAccess", usage)
        ret.put("accessibility", accessibility)
        ret.put("overlay", overlay)
        call.resolve(ret)
    }

    @PluginMethod
    fun requestShieldPermissions(call: PluginCall) {
        // These are special permissions: they can't be requested with a dialog, only by
        // sending the user to the right Settings screen. Explain why first, in the UI.
        val intent = when {
            !hasUsageAccess() -> Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
            !ShieldAccessibilityService.isEnabled(context) -> Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
            else -> null
        }
        intent?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)?.let { context.startActivity(it) }
        call.resolve(JSObject().put("status", "prompt")) // re-check on app resume
    }

    @PluginMethod
    fun listInstalledApps(call: PluginCall) {
        // Android 11+: declare a <queries> element for launcher intents in the manifest,
        // otherwise package visibility filtering hides most apps.
        val pm = context.packageManager
        val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val apps = JSArray()
        pm.queryIntentActivities(launcher, PackageManager.MATCH_ALL)
            .map { it.activityInfo.packageName to it.loadLabel(pm).toString() }
            .distinctBy { it.first }
            .filter { it.first != context.packageName }
            .sortedBy { it.second.lowercase() }
            .forEach { (pkg, label) ->
                apps.put(JSObject().put("id", pkg).put("name", label).put("target", pkg).put("category", "other"))
            }
        call.resolve(JSObject().put("apps", apps))
    }

    @PluginMethod
    fun applyShield(call: PluginCall) {
        val targets = call.getArray("targets")?.toList<String>() ?: emptyList()
        val until = call.getLong("until") ?: 0L
        ShieldStore.save(context, blocked = targets.toSet(), until = until)
        call.resolve()
    }

    @PluginMethod
    fun liftShield(call: PluginCall) {
        ShieldStore.clear(context)
        call.resolve()
    }

    @PluginMethod
    fun grantPass(call: PluginCall) {
        val minutes = call.getInt("minutes") ?: 10
        ShieldStore.setPassUntil(context, System.currentTimeMillis() + minutes * 60_000L)
        call.resolve()
    }

    private fun hasUsageAccess(): Boolean {
        val ops = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        val mode = ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
        return mode == AppOpsManager.MODE_ALLOWED
    }
}

/** Shared between the plugin and the accessibility service. */
object ShieldStore {
    private const val PREFS = "ironclad_shield"

    fun save(ctx: Context, blocked: Set<String>, until: Long) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putStringSet("blocked", blocked).putLong("until", until).apply()
    }
    fun clear(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().apply()
    fun setPassUntil(ctx: Context, t: Long) =
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putLong("passUntil", t).apply()

    fun isBlocked(ctx: Context, pkg: String): Boolean {
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val now = System.currentTimeMillis()
        if (p.getLong("passUntil", 0) > now) return false
        val until = p.getLong("until", 0)
        if (until in 1 until now) return false
        return p.getStringSet("blocked", emptySet())!!.contains(pkg)
    }
}
