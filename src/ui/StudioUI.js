import { NAMED_COLORS, clamp, createEmptyGrid, state, tracks } from '../appState.js';
import { VisualEngine } from '../renderer/VisualEngine.js';
import { haptic, splashAt, uiSound } from './feedback.js';

const $ = (id) => document.getElementById(id);

export function createStudioUI({ audio, storage, showMessagePanel, onVisualReady = () => {} }) {
// ─────────────────────────────────────────────────────────────
// App bootstrap
// ─────────────────────────────────────────────────────────────
let visual = null;

function makeSequencer() {
  const root = $('sequencer');
  if (!root) return;
  root.innerHTML = '';
  root.style.setProperty('--steps', state.patternLength);
  const len = state.patternLength;

  // Ensure grid matches length
  while (state.grid.length < tracks.length) state.grid.push(Array(len).fill(0));
  state.grid.forEach((row, i) => {
    if (row.length < len) {
      state.grid[i] = row.concat(Array(len - row.length).fill(0));
    } else if (row.length > len) {
      state.grid[i] = row.slice(0, len);
    }
  });

  tracks.forEach((name, t) => {
    const label = document.createElement('div');
    const hasSample = audio.trackSamples && audio.trackSamples[t];
    label.className = 'track-name' + (state.muted[t] ? ' muted' : '') + (hasSample ? ' has-sample' : '');
    label.textContent = name + (hasSample ? ' ●' : '');
    label.title = hasSample
      ? 'Sample assigned — click to mute, long-press or use sample list to reassign'
      : 'Click to mute · select a sample first then click track to assign';
    label.onclick = () => {
      // If a sample is selected in library → assign it
      if (state.selectedSampleId) {
        audio.assignSampleToTrack(t, state.selectedSampleId);
        state.selectedSampleId = null;
        renderSampleList();
        makeSequencer();
        uiSound.whoosh();
        haptic(15);
        return;
      }
      state.muted[t] = !state.muted[t];
      label.classList.toggle('muted', state.muted[t]);
      uiSound.tick();
      haptic(8);
    };
    root.append(label);

    for (let s = 0; s < len; s++) {
      const b = document.createElement('button');
      b.className = 'step' + (state.grid[t][s] ? ' on' : '');
      b.dataset.track = t;
      b.dataset.step = s;
      b.setAttribute('aria-label', `${name} step ${s + 1}`);
      b.onclick = () => {
        state.grid[t][s] = state.grid[t][s] ? 0 : 0.8;
        b.classList.toggle('on', !!state.grid[t][s]);
        uiSound.click();
        haptic(6);
      };
      root.append(b);
    }
  });

  if ($('seq-label')) {
    $('seq-label').textContent = `${len}-STEP · ${tracks.length} VOICES · SCROLLABLE`;
  }
}

function updatePlayhead() {
  const cells = [...document.querySelectorAll('#sequencer .step')];
  const len = state.patternLength;
  cells.forEach((c, i) => {
    const stepIdx = i % len;
    c.classList.toggle('playhead', stepIdx === state.step);
  });
}

let timer = null;
let nextTime = 0;

function scheduler() {
  if (!audio.ctx) return;
  const interval = 60 / state.bpm / 4;
  const len = state.patternLength;
  while (nextTime < audio.ctx.currentTime + 0.12) {
    const step = state.step;
    for (let t = 0; t < tracks.length; t++) {
      if (state.grid[t] && state.grid[t][step] > 0 && !state.muted[t]) {
        audio.trigger(t, nextTime, state.grid[t][step], state.tone);
      }
    }
    const delay = Math.max(0, (nextTime - audio.ctx.currentTime) * 1000);
    setTimeout(() => {
      if (state.playing) updatePlayhead();
    }, delay);
    nextTime += interval;
    state.step = (state.step + 1) % len;
  }
}

async function togglePlay() {
  if (!state.playing) {
    try {
      await audio.init();
      state.playing = true;
      state.step = 0;
      nextTime = audio.ctx.currentTime + 0.03;
      timer = setInterval(scheduler, 25);
      $('play').textContent = '■ STOP';
      $('play').classList.add('playing');
      $('engine-status').textContent = 'SEQUENCER RUNNING';
      uiSound.whoosh();
      haptic(20);
    } catch (e) {
      $('engine-status').textContent = e.message;
      showMessagePanel('Audio unavailable', e.message);
    }
  } else {
    state.playing = false;
    clearInterval(timer);
    $('play').textContent = '▶ START';
    $('play').classList.remove('playing');
    $('engine-status').textContent = 'AUDIO READY';
    document.querySelectorAll('.playhead').forEach((x) => x.classList.remove('playhead'));
    uiSound.click();
  }
}

function extendPattern() {
  const next = Math.min(128, state.patternLength * 2);
  if (next === state.patternLength) return;
  state.grid = state.grid.map(row => {
    const copy = row.slice();
    while (copy.length < next) copy.push(...row.slice(0, Math.min(row.length, next - copy.length)));
    return copy.slice(0, next);
  });
  state.patternLength = next;
  makeSequencer();
  uiSound.whoosh();
  haptic(18);
}

function renderSampleList() {
  const list = $('sample-list');
  if (!list || !audio.samples) return;
  const items = audio.getSampleList();
  list.replaceChildren();
  if (!items.length) {
    const empty = document.createElement('div');
    empty.className = 'hint';
    empty.textContent = 'No samples yet — import or record';
    list.append(empty);
    return;
  }

  items.forEach((sample) => {
    const item = document.createElement('div');
    item.className = `sample-item ${state.selectedSampleId === sample.id ? 'selected' : ''}`;
    item.dataset.id = sample.id;
    item.setAttribute('role', 'button');
    item.tabIndex = 0;
    const name = document.createElement('span');
    name.textContent = sample.name;
    const details = document.createElement('span');
    details.className = 'dur';
    details.textContent = `${sample.duration.toFixed(1)}s · ${sample.type}`;
    item.append(name, details);

    const selectSample = () => {
      state.selectedSampleId = sample.id;
      renderSampleList();
      uiSound.tick();
    };
    item.addEventListener('click', selectSample);
    item.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectSample();
      }
    });
    list.append(item);
  });
}

function bindRange(id, out, format, fn) {
  const el = $(id);
  if (!el) return;
  el.oninput = (e) => {
    const v = Number(e.target.value);
    if ($(out)) $(out).textContent = format(v);
    fn?.(v);
  };
}

function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function setupColorUI() {
  const hue = $('hue');
  const sat = $('sat');
  const light = $('light');
  const updateFromSliders = () => {
    const hex = hslToHex(Number(hue.value), Number(sat.value), Number(light.value));
    state.primaryColor = hex;
    $('color-primary').value = hex;
    $('hue-out').textContent = Math.round(hue.value) + '°';
    $('sat-out').textContent = Math.round(sat.value) + '%';
    $('light-out').textContent = Math.round(light.value) + '%';
  };
  [hue, sat, light].forEach((el) => (el.oninput = updateFromSliders));

  $('color-primary').oninput = (e) => {
    state.primaryColor = e.target.value;
  };
  $('color-secondary').oninput = (e) => {
    state.secondaryColor = e.target.value;
  };

  $('apply-color').onclick = () => {
    if (visual) visual.applyColorToSelected(state.primaryColor, state.secondaryColor);
    splashAt(window.innerWidth / 2, window.innerHeight / 2, state.primaryColor);
  };

  // Color search
  const search = $('color-search');
  const sug = $('color-suggestions');
  search.oninput = () => {
    const q = search.value.trim().toLowerCase();
    if (!q) {
      sug.hidden = true;
      return;
    }
    const matches = Object.entries(NAMED_COLORS).filter(
      ([name, hex]) => name.includes(q) || hex.includes(q)
    );
    if (!matches.length) {
      sug.hidden = true;
      return;
    }
    sug.innerHTML = matches
      .map(
        ([name, hex]) =>
          `<button type="button" data-hex="${hex}"><span class="swatch" style="background:${hex}"></span>${name} ${hex}</button>`
      )
      .join('');
    sug.hidden = false;
    sug.querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        state.primaryColor = b.dataset.hex;
        $('color-primary').value = b.dataset.hex;
        search.value = '';
        sug.hidden = true;
        uiSound.tick();
      };
    });
  };

  // Palette swatches
  const row = $('palette-swatches');
  row.innerHTML = Object.entries(NAMED_COLORS)
    .slice(0, 12)
    .map(([name, hex]) => `<button type="button" title="${name}" style="background:${hex}" data-hex="${hex}"></button>`)
    .join('');
  row.querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      state.primaryColor = b.dataset.hex;
      $('color-primary').value = b.dataset.hex;
      uiSound.tick();
      haptic(6);
    };
  });
}

function bindUI() {
  $('play').onclick = togglePlay;
  $('bpm').oninput = (e) => {
    state.bpm = clamp(e.target.value, 40, 240);
  };

  bindRange('beat', 'beat-out', (v) => v.toFixed(1) + ' Hz', (v) => audio.setBeat(v));
  bindRange('carrier', 'carrier-out', (v) => v + ' Hz', (v) => audio.setCarrier(v));
  bindRange('tone', 'tone-out', (v) => v + ' Hz', (v) => audio.setTone(v));
  bindRange('volume', 'volume-out', (v) => Math.round(v * 100) + '%', (v) => audio.setVolume(v));
  bindRange('filter', 'filter-out', (v) => Math.round(v).toLocaleString() + ' Hz', (v) => audio.setFilter(v));
  $('iso').onchange = (e) => {
    audio.setIso(e.target.checked);
    uiSound.tick();
  };
  $('noise').onchange = (e) => {
    audio.setNoise(e.target.checked);
    uiSound.tick();
  };

  bindRange('pulse', 'pulse-out', (v) => v.toFixed(1) + ' Hz', (v) => (state.pulse = v));
  bindRange('rotation', 'rotation-out', (v) => Math.round(v * 100) + '%', (v) => (state.rotation = v));
  bindRange('depth', 'depth-out', (v) => Math.round(v * 100) + '%', (v) => (state.depth = v));
  bindRange('brightness', 'brightness-out', (v) => Math.round(v * 100) + '%', (v) => (state.brightness = v));
  bindRange('bass-map', 'bass-map-out', (v) => Math.round(v * 100) + '%', (v) => (state.bassMap = v));
  bindRange('mid-map', 'mid-map-out', (v) => Math.round(v * 100) + '%', (v) => (state.midMap = v));
  bindRange('high-map', 'high-map-out', (v) => Math.round(v * 100) + '%', (v) => (state.highMap = v));

  $('visual-mode').onchange = (e) => {
    state.visualMode = e.target.value;
    $('mode-label').textContent = e.target.value.toUpperCase();
    uiSound.tick();
  };

  // Shape palette
  document.querySelectorAll('#shape-palette button').forEach((btn) => {
    btn.onclick = () => {
      if (visual) visual.addShape(btn.dataset.shape);
      splashAt(
        btn.getBoundingClientRect().left + 20,
        btn.getBoundingClientRect().top + 20,
        state.primaryColor
      );
    };
  });

  // Tools
  document.querySelectorAll('.tool').forEach((btn) => {
    btn.onclick = () => {
      if (visual) visual.setTool(btn.dataset.tool);
      uiSound.click();
      haptic(10);
    };
  });

  $('sel-delete').onclick = () => visual?.deleteSelected();
  $('clear-scene').onclick = () => {
    visual?.clearAll();
    uiSound.whoosh();
  };
  $('randomize').onclick = () => {
    visual?.clearAll();
    const types = ['metatron', 'flower', 'icosahedron', 'torus', 'merkabah', 'sphere', 'octahedron', 'particles'];
    for (let i = 0; i < 4 + Math.floor(Math.random() * 4); i++) {
      visual?.addShape(types[Math.floor(Math.random() * types.length)]);
    }
  };

  $('snapshot').onclick = () => {
    visual?.screenshot();
    uiSound.click();
  };

  async function toggleRecord(button, status) {
    try {
      if (state.recorder?.state === 'recording') {
        state.recorder.stop();
        state.recorder = null;
        button.textContent = '● RECORD A/V';
        status.textContent = 'Finalizing WebM…';
        return;
      }
      await audio.init();
      state.recorder = await audio.startRecording(visual.renderer.domElement);
      button.textContent = '■ STOP & SAVE';
      status.textContent = 'Recording audio + visual…';
      uiSound.whoosh();
    } catch (e) {
      status.textContent = e.message;
      showMessagePanel('Recording unavailable', e.message);
    }
  }
  $('lab-record').onclick = () => toggleRecord($('lab-record'), $('record-state'));
  $('record').onclick = () => toggleRecord($('record'), $('engine-status'));

  $('clear').onclick = () => {
    state.grid = createEmptyGrid(state.patternLength);
    makeSequencer();
    uiSound.click();
  };
  $('random').onclick = () => {
    state.grid = state.grid.map((row, t) =>
      row.map((_, s) =>
        Math.random() < (t === 0 && s % 4 === 0 ? 0.85 : t === 2 && s % 2 === 0 ? 0.65 : 0.18)
          ? 0.45 + Math.random() * 0.5
          : 0
      )
    );
    makeSequencer();
    uiSound.whoosh();
  };

  // Extend pattern length (infinite-feel)
  if ($('btn-extend')) {
    $('btn-extend').onclick = () => extendPattern();
  }

  // Sample import
  if ($('btn-import-sample') && $('sample-import')) {
    $('btn-import-sample').onclick = () => $('sample-import').click();
    $('sample-import').onchange = async (e) => {
      const files = [...(e.target.files || [])];
      const failures = [];
      for (const f of files) {
        try {
          await audio.loadSampleFromFile(f);
        } catch (err) {
          console.error(`Could not load audio file "${f.name}".`, err);
          failures.push(`${f.name}: ${err.message}`);
        }
      }
      renderSampleList();
      if (failures.length) {
        showMessagePanel('Some audio could not be imported', failures.join('\n'));
      }
      uiSound.whoosh();
      haptic(12);
      e.target.value = '';
    };
  }

  // Mic record
  if ($('btn-mic-record')) {
    $('btn-mic-record').onclick = async () => {
      if (!state.micRecording) {
        try {
          const { done } = await audio.startMicRecord();
          state.micRecording = true;
          $('btn-mic-record').textContent = '■ STOP MIC';
          $('btn-mic-record').classList.add('primary');
          done.then(id => {
            state.micRecording = false;
            $('btn-mic-record').textContent = '● MIC REC';
            $('btn-mic-record').classList.remove('primary');
            if (id) {
              renderSampleList();
              uiSound.whoosh();
            }
          }).catch((error) => {
            state.micRecording = false;
            $('btn-mic-record').textContent = '● MIC REC';
            $('btn-mic-record').classList.remove('primary');
            console.error('Could not decode the microphone recording.', error);
            showMessagePanel('Recording could not be saved', error.message || 'The microphone recording could not be decoded.');
          });
        } catch (err) {
          console.error('Could not start microphone recording.', err);
          showMessagePanel('Microphone unavailable', err.message || 'Check the site permission and try again.');
        }
      } else {
        audio.stopMicRecord();
      }
    };
  }

  // Export / import pack (pattern + sample metadata)
  if ($('btn-export-pack')) {
    $('btn-export-pack').onclick = async () => {
      const pack = {
        schemaVersion: 3,
        name: $('session-name')?.value || 'Artflow Pack',
        patternLength: state.patternLength,
        pattern: state.grid,
        muted: state.muted,
        trackSamples: audio.trackSamples,
        samples: await audio.exportSamplesAsJSON(),
        createdAt: new Date().toISOString()
      };
      const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = `artflow-pack-${Date.now()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 20000);
      uiSound.click();
    };
  }

  // Panel toggles
  $('toggle-panel').onclick = () => {
    $('rack').classList.toggle('open');
    uiSound.tick();
    haptic(8);
  };
  $('close-rack').onclick = () => {
    $('rack').classList.remove('open');
    uiSound.tick();
  };
  $('toggle-seq').onclick = () => {
    $('sequencer-bar').classList.toggle('collapsed');
    uiSound.tick();
  };

  $('fullscreen').onclick = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
      uiSound.click();
    } catch (_) {}
  };

  // Presets (simplified)
  $('save-preset').onclick = () => {
    const data = {
      schemaVersion: 2,
      name: $('session-name').value,
      notes: $('notes').value,
      createdAt: new Date().toISOString(),
      settings: {
        bpm: state.bpm,
        beatHz: Number($('beat').value),
        carrierHz: Number($('carrier').value),
        toneHz: Number($('tone').value),
        visualMode: state.visualMode,
        pulseHz: state.pulse,
        rotation: state.rotation,
        depth: state.depth,
        brightness: state.brightness,
        primaryColor: state.primaryColor,
        secondaryColor: state.secondaryColor
      },
      pattern: state.grid,
      muted: state.muted
    };
    try {
      storage.setItem('artflow-infinite-preset', JSON.stringify(data));
    } catch (error) {
      console.error('Could not save the session to browser storage.', error);
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = `${($('session-name').value || 'session').toLowerCase().replace(/\s+/g, '-')}.artflow.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 20000);
    uiSound.click();
  };

  $('load-preset').onclick = () => {
    let raw;
    try {
      raw = storage.getItem('artflow-infinite-preset');
    } catch (error) {
      console.error('Could not load the saved session from browser storage.', error);
      $('record-state').textContent = 'Could not read preset.';
      return;
    }
    if (!raw) {
      $('record-state').textContent = 'No saved preset yet.';
      return;
    }
    try {
      const d = JSON.parse(raw);
      state.bpm = clamp(d.settings.bpm, 40, 240);
      $('bpm').value = state.bpm;
      // apply more settings as needed
      state.grid = d.pattern || state.grid;
      state.muted = d.muted || state.muted;
      makeSequencer();
      $('session-name').value = d.name || 'Loaded';
      $('notes').value = d.notes || '';
      $('record-state').textContent = 'Preset loaded.';
      uiSound.whoosh();
    } catch (error) {
      console.error('The saved preset could not be parsed.', error);
      $('record-state').textContent = 'Could not read preset.';
      showMessagePanel('Preset could not be loaded', 'The saved preset is damaged or uses an unsupported format.');
    }
  };

  setupColorUI();
  makeSequencer();
}

// Intro sequence
async function runIntro() {
  const bar = $('intro-bar');
  const enter = $('enter-app');
  let p = 0;
  const tick = () => {
    p += 1.8 + Math.random() * 2;
    if (p >= 100) {
      p = 100;
      bar.style.width = '100%';
      enter.hidden = false;
      return;
    }
    bar.style.width = p + '%';
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  enter.onclick = async () => {
    uiSound.whoosh();
    haptic(30);
    $('intro').classList.add('fade-out');
    $('app').hidden = false;
    // init visual after layout
    setTimeout(() => {
      visual = new VisualEngine($('visual-stage'));
      // seed a couple of starter forms
      visual.addShape('metatron');
      visual.addShape('flower');
      visual.select(null);
      $('rack').classList.add('open');
      onVisualReady(visual);
    }, 100);
  };
}



  state.audio = audio;
  bindUI();
  runIntro();

  function resumeAudioScheduling() {
    if (!state.playing || !audio.ctx) return;
    clearInterval(timer);
    nextTime = audio.ctx.currentTime + 0.03;
    timer = setInterval(scheduler, 25);
  }

  function pauseAudioScheduling() {
    clearInterval(timer);
    timer = null;
  }

  return { resumeAudioScheduling, pauseAudioScheduling, getVisual: () => visual };
}
