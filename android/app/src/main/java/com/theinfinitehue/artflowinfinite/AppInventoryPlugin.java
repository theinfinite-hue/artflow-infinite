package com.theinfinitehue.artflowinfinite;

import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.util.Base64;

import java.io.ByteArrayOutputStream;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Minimal, launcher-scoped app inventory; no QUERY_ALL_PACKAGES permission is used. */
@CapacitorPlugin(name = "AppInventory")
public final class AppInventoryPlugin extends Plugin {
    @PluginMethod
    public void listApps(PluginCall call) {
        PackageManager manager = getContext().getPackageManager();
        Intent query = new Intent(Intent.ACTION_MAIN);
        query.addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> matches = manager.queryIntentActivities(query, 0);

        Map<String, ResolveInfo> uniquePackages = new LinkedHashMap<>();
        for (ResolveInfo info : matches) {
            if (info.activityInfo == null) continue;
            String packageName = info.activityInfo.packageName;
            if (packageName == null || packageName.equals(getContext().getPackageName())) continue;
            uniquePackages.putIfAbsent(packageName, info);
        }

        List<ResolveInfo> apps = new ArrayList<>(uniquePackages.values());
        Collections.sort(apps, Comparator.comparing(
                (ResolveInfo info) -> String.valueOf(info.loadLabel(manager)).toLowerCase(java.util.Locale.ROOT)));

        JSArray entries = new JSArray();
        for (ResolveInfo info : apps) {
            String label = String.valueOf(info.loadLabel(manager));
            JSObject entry = new JSObject();
            entry.put("label", label);
            entry.put("packageName", info.activityInfo.packageName);
            entry.put("activityName", info.activityInfo.name);
            String icon = encodeIcon(info.loadIcon(manager));
            if (icon != null) entry.put("iconBase64", icon);
            entries.put(entry);
        }

        JSObject result = new JSObject();
        result.put("apps", entries);
        result.put("count", entries.length());
        call.resolve(result);
    }

    @PluginMethod
    public void launchApp(PluginCall call) {
        String packageName = call.getString("packageName");
        String activityName = call.getString("activityName");
        if (!validComponentPart(packageName) || !validComponentPart(activityName)) {
            call.reject("A valid installed app component is required.");
            return;
        }

        Intent launch = new Intent(Intent.ACTION_MAIN);
        launch.addCategory(Intent.CATEGORY_LAUNCHER);
        launch.setComponent(new ComponentName(packageName, activityName));
        ResolveInfo resolved = getContext().getPackageManager().resolveActivity(launch, 0);
        if (resolved == null || resolved.activityInfo == null
                || !packageName.equals(resolved.activityInfo.packageName)) {
            call.reject("This app is no longer available in the launcher.");
            return;
        }

        try {
            getActivity().startActivity(launch);
            call.resolve();
        } catch (RuntimeException unavailable) {
            call.reject("Android could not launch this app.");
        }
    }

    private String encodeIcon(Drawable drawable) {
        if (drawable == null) return null;
        Bitmap bitmap = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888);
        try {
            Canvas canvas = new Canvas(bitmap);
            drawable = drawable.mutate();
            drawable.setBounds(0, 0, 96, 96);
            drawable.draw(canvas);
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, output)) return null;
            return Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP);
        } catch (RuntimeException unavailable) {
            return null;
        } finally {
            bitmap.recycle();
        }
    }

    private boolean validComponentPart(String value) {
        return value != null && !value.trim().isEmpty() && value.length() <= 240
                && !value.contains("\n") && !value.contains("\r");
    }
}
