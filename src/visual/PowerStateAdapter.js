import { Capacitor, registerPlugin } from '@capacitor/core';

const NativePowerState = registerPlugin('PowerState');

/**
 * Reads external-power state from the native Android bridge where available,
 * then falls back to the browser Battery Status API. Unsupported platforms
 * return supported:false so the UI can expose an honest manual-start action.
 */
export class PowerStateAdapter {
  constructor({
    nativePlugin = NativePowerState,
    nativePlatform = Capacitor.isNativePlatform(),
    navigatorRef = globalThis.navigator
  } = {}) {
    this.nativePlugin = nativePlugin;
    this.nativePlatform = nativePlatform;
    this.navigatorRef = navigatorRef;
    this.mode = 'stopped';
    this.nativeListener = null;
    this.battery = null;
    this.onBatteryChange = null;
  }

  async start(onChange = () => {}) {
    await this.stop();

    if (this.nativePlatform && this.nativePlugin) {
      try {
        this.nativeListener = await this.nativePlugin.addListener(
          'powerStateChanged', (state) => onChange({ ...state, source: 'android' })
        );
        const current = await this.nativePlugin.getStatus();
        this.mode = 'native';
        onChange({ ...current, source: 'android' });
        return { supported: true, source: 'android', charging: !!current.charging };
      } catch (_) {
        if (this.nativeListener?.remove) await this.nativeListener.remove();
        this.nativeListener = null;
      }
    }

    if (typeof this.navigatorRef?.getBattery === 'function') {
      try {
        this.battery = await this.navigatorRef.getBattery();
        this.onBatteryChange = () => onChange({
          charging: !!this.battery.charging,
          plugged: null,
          source: 'web-battery'
        });
        this.battery.addEventListener('chargingchange', this.onBatteryChange);
        this.mode = 'web-battery';
        this.onBatteryChange();
        return {
          supported: true,
          source: 'web-battery',
          charging: !!this.battery.charging
        };
      } catch (_) {
        this.battery = null;
        this.onBatteryChange = null;
      }
    }

    this.mode = 'unsupported';
    return { supported: false, source: 'manual', charging: false };
  }

  async stop() {
    if (this.nativeListener?.remove) await this.nativeListener.remove();
    if (this.battery && this.onBatteryChange) {
      this.battery.removeEventListener('chargingchange', this.onBatteryChange);
    }
    this.nativeListener = null;
    this.battery = null;
    this.onBatteryChange = null;
    this.mode = 'stopped';
  }
}
