package com.theinfinitehue.artflowinfinite;

import android.app.role.RoleManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Build;
import android.provider.Settings;

import com.getcapacitor.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Explicit, user-approved Android Home-role bridge for the ArtFlow launcher surface. */
@CapacitorPlugin(name = "HomeRole")
public final class HomeRolePlugin extends Plugin {
    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(status());
    }

    @PluginMethod
    public void requestHomeRole(PluginCall call) {
        if (isDefaultHome()) {
            JSObject result = status();
            result.put("alreadyHome", true);
            call.resolve(result);
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            RoleManager roles = getContext().getSystemService(RoleManager.class);
            if (roles != null && roles.isRoleAvailable(RoleManager.ROLE_HOME)) {
                startActivityForResult(call,
                        roles.createRequestRoleIntent(RoleManager.ROLE_HOME),
                        "homeRoleResult");
                return;
            }
        }

        try {
            getActivity().startActivity(new Intent(Settings.ACTION_HOME_SETTINGS));
            JSObject result = status();
            result.put("settingsOpened", true);
            call.resolve(result);
        } catch (RuntimeException unavailable) {
            call.reject("Android Home-app settings are unavailable on this device.",
                    "HOME_SETTINGS_UNAVAILABLE", unavailable);
        }
    }

    @ActivityCallback
    private void homeRoleResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject status = status();
        status.put("requestCompleted", true);
        call.resolve(status);
    }

    private JSObject status() {
        JSObject result = new JSObject();
        result.put("isHome", isDefaultHome());
        result.put("roleRequestSupported", Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q);
        result.put("notificationShadeControlledByAndroid", true);
        return result;
    }

    private boolean isDefaultHome() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            RoleManager roles = getContext().getSystemService(RoleManager.class);
            if (roles != null && roles.isRoleAvailable(RoleManager.ROLE_HOME)) {
                return roles.isRoleHeld(RoleManager.ROLE_HOME);
            }
        }

        Intent home = new Intent(Intent.ACTION_MAIN);
        home.addCategory(Intent.CATEGORY_HOME);
        ResolveInfo resolved = getContext().getPackageManager().resolveActivity(home,
                PackageManager.MATCH_DEFAULT_ONLY);
        return resolved != null && resolved.activityInfo != null
                && getContext().getPackageName().equals(resolved.activityInfo.packageName);
    }
}
