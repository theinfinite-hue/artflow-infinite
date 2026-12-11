/**
 * Stage-1 Environmental Nervous System
 */
export class EventWatcher {
  constructor(formsGetter) {
    this.getForms = formsGetter;
    this.last = { battery: null, light: null, orient: null, audio: 0, touch: Date.now() };
    this.started = false;
  }

  start() {
    if (this.started) return;
    this.started = true;

    // Battery
    if (navigator.getBattery) {
      navigator.getBattery().then(bat => {
        const evalBat = () => {
          const level = bat.level;
          if (this.last.battery !== null) {
            if (level < 0.18 && this.last.battery >= 0.18) this.broadcast('batteryLow', 0.85);
            if (level > 0.88 && this.last.battery <= 0.88) this.broadcast('batteryHigh', 0.4);
          }
          if (bat.charging) this.broadcast('batteryCharging', 0.35);
          this.last.battery = level;
        };
        bat.addEventListener('levelchange', evalBat);
        bat.addEventListener('chargingchange', evalBat);
        evalBat();
      }).catch(() => {});
    }

    // Ambient light
    if ('AmbientLightSensor' in window) {
      try {
        const s = new AmbientLightSensor();
        s.onreading = () => {
          const lux = s.illuminance;
          if (this.last.light !== null) {
            if (lux < 12 && this.last.light >= 12) this.broadcast('ambientDark', 0.55);
            if (lux > 180 && this.last.light <= 180) this.broadcast('ambientBright', 0.4);
          }
          this.last.light = lux;
        };
        s.start();
      } catch (_) {}
    }

    // Orientation
    window.addEventListener('deviceorientation', (e) => {
      const beta = e.beta || 0, gamma = e.gamma || 0;
      let o = 'tilted';
      if (Math.abs(beta) < 18 && Math.abs(gamma) < 18) o = 'flat';
      else if (Math.abs(beta) > 55) o = 'upright';
      else if (beta < -35) o = 'faceDown';
      if (o !== this.last.orient) {
        if (o === 'flat') this.broadcast('orientationFlat', 0.35);
        if (o === 'upright') this.broadcast('orientationUpright', 0.35);
        if (o === 'faceDown') this.broadcast('orientationFaceDown', 0.65);
        this.last.orient = o;
      }
    }, { passive: true });

    // Neglect
    setInterval(() => {
      if (Date.now() - this.last.touch > 15 * 60 * 1000) {
        this.broadcast('userNeglect', 0.6);
        this.last.touch = Date.now();
      }
    }, 60000);

    // Time of day (approximate)
    setInterval(() => {
      const h = new Date().getHours();
      if (h === 6 || h === 7) this.broadcast('timeDawn', 0.45);
      if (h === 21 || h === 22) this.broadcast('timeNight', 0.45);
    }, 120000);
  }

  notifyTouch() {
    this.last.touch = Date.now();
    this.broadcast('userTouch', 0.55);
  }

  notifyAudioSpike(level) {
    if (level > 0.58 && Date.now() - this.last.audio > 3500) {
      this.broadcast('audioSpike', Math.min(1, level));
      this.last.audio = Date.now();
    }
  }

  // Explicit safety-style signal that can be triggered by future sensors
  notifySafety(intensity = 0.8) {
    this.broadcast('safetyConcern', intensity);
  }

  broadcast(eventType, intensity = 0.7) {
    const forms = this.getForms() || [];
    forms.forEach(f => {
      if (!f.language) {
        // lazy init
        if (typeof f.initLanguage === 'function') f.initLanguage();
      }
      if (f.language) f.language.communicate(eventType, intensity, f);
    });
  }
}
