package com.theinfinitehue.artflowinfinite;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.BatteryManager;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Foreground-only, permission-free Android external-power state bridge. */
@CapacitorPlugin(name = "PowerState")
public final class PowerStatePlugin extends Plugin {
    private boolean receiverRegistered;

    private final BroadcastReceiver batteryReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent != null && Intent.ACTION_BATTERY_CHANGED.equals(intent.getAction())) {
                notifyListeners("powerStateChanged", stateFrom(intent));
            }
        }
    };

    @PluginMethod
    public void getStatus(PluginCall call) {
        Intent sticky = getContext().registerReceiver(
                null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        call.resolve(sticky == null ? emptyState() : stateFrom(sticky));
    }

    @Override
    protected void handleOnStart() {
        super.handleOnStart();
        if (receiverRegistered) return;
        IntentFilter filter = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
        if (Build.VERSION.SDK_INT >= 33) {
            getContext().registerReceiver(batteryReceiver, filter, Context.RECEIVER_EXPORTED);
        } else {
            getContext().registerReceiver(batteryReceiver, filter);
        }
        receiverRegistered = true;
    }

    @Override
    protected void handleOnStop() {
        if (receiverRegistered) {
            try {
                getContext().unregisterReceiver(batteryReceiver);
            } catch (IllegalArgumentException ignored) {
                // Lifecycle teardown may already have removed the receiver.
            }
            receiverRegistered = false;
        }
        super.handleOnStop();
    }

    @Override
    protected void handleOnDestroy() {
        if (receiverRegistered) {
            try {
                getContext().unregisterReceiver(batteryReceiver);
            } catch (IllegalArgumentException ignored) {
                // Best-effort cleanup; no persistent receiver is used.
            }
            receiverRegistered = false;
        }
        super.handleOnDestroy();
    }

    private JSObject emptyState() {
        JSObject result = new JSObject();
        result.put("charging", false);
        result.put("plugged", 0);
        result.put("powerSource", "unknown");
        return result;
    }

    private JSObject stateFrom(Intent intent) {
        int plugged = intent.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0);
        int status = intent.getIntExtra(BatteryManager.EXTRA_STATUS,
                BatteryManager.BATTERY_STATUS_UNKNOWN);
        boolean charging = plugged != 0
                || status == BatteryManager.BATTERY_STATUS_CHARGING
                || status == BatteryManager.BATTERY_STATUS_FULL;

        String source = "none";
        if ((plugged & BatteryManager.BATTERY_PLUGGED_AC) != 0) source = "ac";
        else if ((plugged & BatteryManager.BATTERY_PLUGGED_USB) != 0) source = "usb";
        else if ((plugged & BatteryManager.BATTERY_PLUGGED_WIRELESS) != 0) source = "wireless";
        else if (plugged != 0) source = "other";

        JSObject result = new JSObject();
        result.put("charging", charging);
        result.put("plugged", plugged);
        result.put("powerSource", source);
        return result;
    }
}
