export function haptic(ms = 12) {
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch (_) {}
}

class UISound {
  constructor() {
    this.ctx = null;
  }

  async ensure() {
    if (this.ctx) return this.ctx;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    this.ctx = new AudioContextClass();
    return this.ctx;
  }

  async blip(freq = 880, duration = 0.04, type = 'sine', gain = 0.08) {
    const ctx = await this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') await ctx.resume();
    const oscillator = ctx.createOscillator();
    const volume = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = freq;
    volume.gain.setValueAtTime(gain, ctx.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    oscillator.connect(volume);
    volume.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration + 0.02);
  }

  click() { this.blip(1200, 0.03, 'triangle', 0.06); }
  tick() { this.blip(600, 0.025, 'sine', 0.04); }
  whoosh() { this.blip(220, 0.12, 'sawtooth', 0.05); }
}

export const uiSound = new UISound();

export function splashAt(x, y, color = '#37e5ef') {
  const element = document.createElement('div');
  element.className = 'splash';
  element.style.left = `${x - 40}px`;
  element.style.top = `${y - 40}px`;
  element.style.width = '80px';
  element.style.height = '80px';
  element.style.background = `radial-gradient(circle, ${color}aa 0%, transparent 70%)`;
  document.body.appendChild(element);
  setTimeout(() => element.remove(), 650);
}
