// Advanced Audio Engine — samples, layers, record, import/export
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.filter = null;
    this.analyser = null;
    this.streamDest = null;
    this.left = null;
    this.right = null;
    this.binauralGain = null;
    this.isoOsc = null;
    this.isoDepth = null;
    this.isoGate = null;
    this.noiseGain = null;
    this.noiseSource = null;

    // Sample / clip system
    this.samples = new Map(); // id -> { name, buffer, duration, type: 'sample'|'recording' }
    this.trackSamples = Array(8).fill(null); // per-track assigned sample id (or null = synth)
    this.layers = []; // active one-shot layers { source, gain, start }
  }

  async init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('Web Audio not supported');
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.75;
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 9000;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3.5;
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.7;
    this.streamDest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.filter);
    this.filter.connect(comp);
    comp.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    this.analyser.connect(this.streamDest);
    this.createBinaural();
    this.createNoise();
    await this.ctx.resume();
  }

  async resume() {
    if (!this.ctx) {
      await this.init();
      return;
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
  }

  async suspend() {
    if (this.ctx?.state === 'running') await this.ctx.suspend();
  }

  createBinaural() {
    const merger = this.ctx.createChannelMerger(2);
    this.left = this.ctx.createOscillator();
    this.right = this.ctx.createOscillator();
    this.left.type = this.right.type = 'sine';
    this.left.frequency.value = 216;
    this.right.frequency.value = 223.8;
    this.binauralGain = this.ctx.createGain();
    this.binauralGain.gain.value = 0.18;
    this.isoGate = this.ctx.createGain();
    this.isoGate.gain.value = 1;
    this.isoOsc = this.ctx.createOscillator();
    this.isoOsc.frequency.value = 7.8;
    this.isoDepth = this.ctx.createGain();
    this.isoDepth.gain.value = 0;
    this.isoOsc.connect(this.isoDepth);
    this.isoDepth.connect(this.isoGate.gain);
    this.left.connect(merger, 0, 0);
    this.right.connect(merger, 0, 1);
    merger.connect(this.isoGate);
    this.isoGate.connect(this.binauralGain);
    this.binauralGain.connect(this.master);
    this.left.start();
    this.right.start();
    this.isoOsc.start();
  }

  createNoise() {
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.532952;
      b5 = -0.7616 * b5 - w * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.04;
      b6 = w * 0.115926;
    }
    this.noiseSource = this.ctx.createBufferSource();
    this.noiseSource.buffer = buffer;
    this.noiseSource.loop = true;
    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.value = 0;
    this.noiseSource.connect(this.noiseGain);
    this.noiseGain.connect(this.master);
    this.noiseSource.start();
  }

  setBeat(v) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.right.frequency.setTargetAtTime(Number(document.getElementById('carrier')?.value || 216) + v, t, 0.03);
    this.isoOsc.frequency.setTargetAtTime(v, t, 0.03);
  }
  setCarrier(v) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.left.frequency.setTargetAtTime(v, t, 0.03);
    this.right.frequency.setTargetAtTime(v + Number(document.getElementById('beat')?.value || 7.8), t, 0.03);
  }
  setVolume(v) {
    if (this.binauralGain) this.binauralGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.04);
  }
  setFilter(v) {
    if (this.filter) this.filter.frequency.setTargetAtTime(v, this.ctx.currentTime, 0.04);
  }
  setIso(on) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.isoGate.gain.setTargetAtTime(on ? 0.65 : 1, t, 0.04);
    this.isoDepth.gain.setTargetAtTime(on ? 0.35 : 0, t, 0.04);
  }
  setNoise(on) {
    if (this.noiseGain) this.noiseGain.gain.setTargetAtTime(on ? 0.1 : 0, this.ctx.currentTime, 0.08);
  }

  // ── Sample management ──────────────────────────────────────
  async loadSampleFromFile(file, name) {
    await this.init();
    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer.slice(0));
    const id = 'smp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    this.samples.set(id, {
      id,
      name: name || file.name.replace(/\.[^.]+$/, ''),
      buffer: audioBuffer,
      duration: audioBuffer.duration,
      type: 'sample',
      originalName: file.name
    });
    return id;
  }

  async loadSampleFromUrl(url, name) {
    await this.init();
    const res = await fetch(url);
    const arrayBuffer = await res.arrayBuffer();
    const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
    const id = 'smp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    this.samples.set(id, {
      id,
      name: name || 'imported',
      buffer: audioBuffer,
      duration: audioBuffer.duration,
      type: 'sample'
    });
    return id;
  }

  assignSampleToTrack(trackIndex, sampleId) {
    if (trackIndex < 0 || trackIndex >= this.trackSamples.length) return;
    this.trackSamples[trackIndex] = sampleId;
  }

  getSampleList() {
    return Array.from(this.samples.values()).map(s => ({
      id: s.id,
      name: s.name,
      duration: s.duration,
      type: s.type
    }));
  }

  // ── Trigger (synth or sample) ──────────────────────────────
  trigger(track, time, velocity = 0.8, tone = 528) {
    if (!this.ctx || !this.master) return;
    const t = time;
    const v = Math.max(0.05, Math.min(1, velocity));

    const sampleId = this.trackSamples[track];
    if (sampleId && this.samples.has(sampleId)) {
      // Play sample (layerable — multiple can overlap)
      const sample = this.samples.get(sampleId);
      const src = this.ctx.createBufferSource();
      src.buffer = sample.buffer;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(v * 0.9, t + 0.005);
      // natural decay or full play
      const dur = Math.min(sample.duration, 4);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(gain);
      gain.connect(this.master);
      src.start(t);
      src.stop(t + dur + 0.05);
      this.layers.push({ source: src, gain, start: t });
      return;
    }

    // Fallback synth voices
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const presets = [
      ['sine', 135, 38, 0.22, 0.9],
      ['triangle', 260, 90, 0.13, 0.55],
      ['square', 2200, 500, 0.045, 0.18],
      ['sawtooth', tone, tone * 0.65, 0.28, 0.18],
      ['sine', tone / 4, tone / 4, 0.65, 0.12],
      ['triangle', 55, 48, 0.32, 0.5],
      ['sine', 90, 60, 0.4, 0.4],
      ['triangle', 180, 120, 0.2, 0.35]
    ][track] || ['sine', 200, 100, 0.2, 0.4];

    osc.type = presets[0];
    osc.frequency.setValueAtTime(presets[1], t);
    if (track <= 3) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, presets[2]), t + presets[3]);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(presets[4] * v, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + presets[3] + 0.02);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + presets[3] + 0.04);
  }

  // ── Mic recording into a new sample ────────────────────────
  async startMicRecord() {
    await this.init();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks = [];
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise((resolve, reject) => {
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: 'audio/webm' });
        try {
          const arrayBuffer = await blob.arrayBuffer();
          const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer.slice(0));
          const id = 'rec_' + Date.now();
          this.samples.set(id, {
            id,
            name: `Recording ${new Date().toLocaleTimeString()}`,
            buffer: audioBuffer,
            duration: audioBuffer.duration,
            type: 'recording'
          });
          resolve(id);
        } catch (err) {
          reject(err);
        }
      };
    });
    rec.start();
    this._micRec = rec;
    return { recorder: rec, done: stopped };
  }

  stopMicRecord() {
    if (this._micRec && this._micRec.state === 'recording') {
      this._micRec.stop();
    }
  }

  // ── Internal A/V recording ─────────────────────────────────
  async startRecording(canvas) {
    await this.init();
    if (!canvas.captureStream) throw new Error('Canvas capture unavailable');
    const video = canvas.captureStream(30);
    const mixed = new MediaStream([
      ...video.getVideoTracks(),
      ...this.streamDest.stream.getAudioTracks()
    ]);
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      .find(t => MediaRecorder.isTypeSupported(t));
    if (!mime) throw new Error('WebM not supported');
    const rec = new MediaRecorder(mixed, {
      mimeType: mime,
      videoBitsPerSecond: 5000000,
      audioBitsPerSecond: 192000
    });
    const chunks = [];
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `artflow-infinite-${Date.now()}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      video.getTracks().forEach(t => t.stop());
    };
    rec.start(400);
    return rec;
  }

  fft() {
    if (!this.analyser) return null;
    const a = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(a);
    return a;
  }

  // Export samples as base64 for project save (small packs only)
  async exportSamplesAsJSON() {
    const out = [];
    for (const s of this.samples.values()) {
      // Only export short samples to keep size reasonable
      if (s.duration > 8) continue;
      const offline = new OfflineAudioContext(
        s.buffer.numberOfChannels,
        s.buffer.length,
        s.buffer.sampleRate
      );
      const src = offline.createBufferSource();
      src.buffer = s.buffer;
      src.connect(offline.destination);
      src.start();
      const rendered = await offline.startRendering();
      // simple PCM → base64 (mono downsample for size)
      const ch = rendered.getChannelData(0);
      const step = Math.max(1, Math.floor(ch.length / 22050)); // rough
      const reduced = new Float32Array(Math.ceil(ch.length / step));
      for (let i = 0; i < reduced.length; i++) reduced[i] = ch[i * step];
      // convert to Int16
      const int16 = new Int16Array(reduced.length);
      for (let i = 0; i < reduced.length; i++) {
        int16[i] = Math.max(-32768, Math.min(32767, reduced[i] * 32767));
      }
      const b64 = btoa(String.fromCharCode(...new Uint8Array(int16.buffer)));
      out.push({
        id: s.id,
        name: s.name,
        type: s.type,
        sampleRate: 22050,
        duration: s.duration,
        data: b64
      });
    }
    return out;
  }
}
