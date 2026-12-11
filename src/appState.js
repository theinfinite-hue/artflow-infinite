export const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value) || 0));

export const tracks = ['KICK', 'SNARE', 'HAT', 'LEAD', 'PAD', 'SUB', 'FX', 'VOX'];

export const NAMED_COLORS = {
  cyan: '#37e5ef', magenta: '#f04a9a', violet: '#b66cff', amber: '#ffc45d',
  green: '#48e0a0', blue: '#3979ff', coral: '#ff6b6b', gold: '#ffd166',
  mint: '#00f5d4', rose: '#ff8fab', indigo: '#7b68ee', lime: '#c0ff33',
  peach: '#ff9a76', sky: '#7ec8e3', lavender: '#c3aed6', teal: '#2ec4b6'
};

export const state = {
  mode: 'production',
  visualMode: 'hybrid',
  theme: 'cyan',
  pulse: 7.8,
  rotation: 0.45,
  depth: 0.5,
  brightness: 0.6,
  tone: 528,
  bassMap: 0.7,
  midMap: 0.6,
  highMap: 0.35,
  bpm: 110,
  patternLength: 16,
  grid: null,
  muted: Array(8).fill(false),
  step: 0,
  playing: false,
  audio: null,
  recorder: null,
  chunks: [],
  tool: 'select',
  selectedId: null,
  primaryColor: '#37e5ef',
  secondaryColor: '#f04a9a',
  shapes: [],
  selectedSampleId: null,
  micRecording: false
};

export function createEmptyGrid(length = state.patternLength) {
  return Array.from({ length: tracks.length }, () => Array(length).fill(0));
}

state.grid = createEmptyGrid(16);
state.grid[0] = [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0];
state.grid[1] = [0,0,0,0, 0.85,0,0,0, 0,0,0,0, 0.85,0,0,0];
state.grid[2] = [0,0,0.6,0, 0,0,0.6,0, 0,0,0.6,0, 0,0,0.6,0];
