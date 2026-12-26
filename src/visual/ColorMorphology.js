/**
 * Stable chromatic vocabulary for the companion's private signal language.
 * A signal token selects a persistent, low-motion color and shape response.
 */
export const COLOR_MORPHOLOGY = Object.freeze({
  scalePulse:        { color: '#62e6df', hue: 0.49, saturation: 0.76, lightness: 0.58, pulse: 0.055, name: 'Tidal pulse' },
  scaleHold:         { color: '#55c8c2', hue: 0.47, saturation: 0.68, lightness: 0.52, pulse: 0.02, name: 'Held current' },
  spinBurst:         { color: '#a995ff', hue: 0.70, saturation: 0.72, lightness: 0.65, pulse: 0.07, name: 'Violet orbit' },
  tremor:            { color: '#ed82c2', hue: 0.91, saturation: 0.68, lightness: 0.64, pulse: 0.025, name: 'Rose tremor' },
  drift:             { color: '#74d8b2', hue: 0.42, saturation: 0.58, lightness: 0.60, pulse: 0.035, name: 'Wandering green' },
  orbit:             { color: '#79bce9', hue: 0.56, saturation: 0.65, lightness: 0.62, pulse: 0.045, name: 'Blue orbit' },
  hueShift:          { color: '#67dfea', hue: 0.52, saturation: 0.78, lightness: 0.62, pulse: 0.035, name: 'Chromatic shift' },
  dualSwap:          { color: '#f09bc9', hue: 0.91, saturation: 0.68, lightness: 0.64, pulse: 0.035, name: 'Paired bloom', swap: true },
  satBreathe:        { color: '#77e8c5', hue: 0.45, saturation: 0.82, lightness: 0.62, pulse: 0.06, name: 'Saturation tide' },
  tempSlide:         { color: '#8cb8f2', hue: 0.60, saturation: 0.62, lightness: 0.64, pulse: 0.03, name: 'Cool to warm' },
  glowSpike:         { color: '#f0c475', hue: 0.12, saturation: 0.72, lightness: 0.68, pulse: 0.05, name: 'Amber flare' },
  dimHold:           { color: '#8799d9', hue: 0.65, saturation: 0.48, lightness: 0.49, pulse: 0.015, name: 'Indigo hush' },
  wireframeFlash:    { color: '#b8d9f4', hue: 0.57, saturation: 0.42, lightness: 0.72, pulse: 0.025, name: 'Pale lattice' },
  softBuzz:          { color: '#73dbcb', hue: 0.48, saturation: 0.64, lightness: 0.60, pulse: 0.04, name: 'Mint note' },
  patternBuzz:       { color: '#b69aff', hue: 0.72, saturation: 0.70, lightness: 0.67, pulse: 0.05, name: 'Lilac cadence' },
  urgentBuzz:        { color: '#ef8d8f', hue: 0.99, saturation: 0.67, lightness: 0.63, pulse: 0.025, name: 'Coral signal' },
  heartbeat:         { color: '#f08bb7', hue: 0.94, saturation: 0.72, lightness: 0.65, pulse: 0.075, name: 'Rose heartbeat' },
  alertFlash:        { color: '#f0a27c', hue: 0.06, saturation: 0.74, lightness: 0.65, pulse: 0.02, name: 'Warm alert' },
  gentleDriftGlow:   { color: '#7de2d2', hue: 0.48, saturation: 0.64, lightness: 0.65, pulse: 0.045, name: 'Drifting glow' },
  moodWarm:          { color: '#f0a278', hue: 0.07, saturation: 0.71, lightness: 0.63, pulse: 0.04, name: 'Warmth' },
  moodCool:          { color: '#7fb9ed', hue: 0.58, saturation: 0.65, lightness: 0.61, pulse: 0.03, name: 'Cool current' }
});

export function colorMorphologyFor(signal) {
  return COLOR_MORPHOLOGY[signal] || COLOR_MORPHOLOGY.gentleDriftGlow;
}
