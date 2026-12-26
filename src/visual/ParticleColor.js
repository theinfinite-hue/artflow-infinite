/**
 * Palette operations for particle body regions and swarm-wide color harmony.
 *
 * Colors are decoded from display sRGB, interpolated in a perceptual space
 * where requested, and converted back to display sRGB only at the boundary.
 */
const clamp01 = (value) => Math.max(0, Math.min(1, value));
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function srgbToLinearChannel(value) {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function linearToSrgbChannel(value) {
  const safe = Math.max(0, value);
  return safe <= 0.0031308 ? safe * 12.92 : 1.055 * (safe ** (1 / 2.4)) - 0.055;
}

export function parseHexColor(hex) {
  if (typeof hex !== 'string' || !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) {
    throw new TypeError('Color must be #RGB or #RRGGBB');
  }
  let digits = hex.slice(1);
  if (digits.length === 3) digits = digits.split('').map((c) => c + c).join('');
  return [
    parseInt(digits.slice(0, 2), 16) / 255,
    parseInt(digits.slice(2, 4), 16) / 255,
    parseInt(digits.slice(4, 6), 16) / 255
  ];
}

export function hexToLinearRgb(hex) {
  return parseHexColor(hex).map(srgbToLinearChannel);
}

export function linearRgbToHex(rgb) {
  if (!Array.isArray(rgb) || rgb.length !== 3 || rgb.some((v) => !Number.isFinite(v))) {
    throw new TypeError('Linear RGB must contain three finite channels');
  }
  const bytes = rgb.map((channel) => Math.round(clamp01(linearToSrgbChannel(channel)) * 255));
  return `#${bytes.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function linearRgbToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
  ];
}

export function oklabToLinearRgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ];
}

function labToLch([L, a, b]) {
  return { L, C: Math.hypot(a, b), h: Math.atan2(b, a) };
}

function lchToLab({ L, C, h }) {
  return [L, C * Math.cos(h), C * Math.sin(h)];
}

function interpolateOklch(start, end, t) {
  const a = labToLch(linearRgbToOklab(hexToLinearRgb(start)));
  const b = labToLch(linearRgbToOklab(hexToLinearRgb(end)));
  let deltaHue = b.h - a.h;
  while (deltaHue > Math.PI) deltaHue -= Math.PI * 2;
  while (deltaHue < -Math.PI) deltaHue += Math.PI * 2;
  if (a.C < 1e-5) deltaHue = 0;
  if (b.C < 1e-5) deltaHue = 0;
  const mixed = {
    L: a.L + (b.L - a.L) * t,
    C: a.C + (b.C - a.C) * t,
    h: a.h + deltaHue * t
  };
  return oklabToLinearRgb(lchToLab(mixed));
}

export function interpolateColor(start, end, amount, { space = 'oklch' } = {}) {
  if (!Number.isFinite(amount)) throw new TypeError('Interpolation amount must be finite');
  const t = clamp01(amount);
  if (space === 'linear-light') {
    const a = hexToLinearRgb(start);
    const b = hexToLinearRgb(end);
    return linearRgbToHex(a.map((channel, i) => channel + (b[i] - channel) * t));
  }
  if (space === 'oklab') {
    const a = linearRgbToOklab(hexToLinearRgb(start));
    const b = linearRgbToOklab(hexToLinearRgb(end));
    return linearRgbToHex(oklabToLinearRgb(a.map((channel, i) => channel + (b[i] - channel) * t)));
  }
  if (space === 'oklch') return linearRgbToHex(interpolateOklch(start, end, t));
  throw new TypeError(`Unsupported interpolation space: ${space}`);
}

export function interpolatePremultipliedAlpha(start, end, amount) {
  const t = clamp01(amount);
  const valid = (item) => item && typeof item === 'object'
    && Array.isArray(item.rgb) && item.rgb.length === 3
    && item.rgb.every(Number.isFinite)
    && Number.isFinite(item.alpha) && item.alpha >= 0 && item.alpha <= 1;
  if (!valid(start) || !valid(end)) throw new TypeError('RGBA inputs need linear rgb channels and alpha from zero to one');
  const alpha = start.alpha + (end.alpha - start.alpha) * t;
  const premultiplied = start.rgb.map((channel, i) => (
    channel * start.alpha * (1 - t) + end.rgb[i] * end.alpha * t
  ));
  return {
    alpha,
    rgb: alpha > 1e-8 ? premultiplied.map((channel) => channel / alpha) : [0, 0, 0]
  };
}

export function samplePalette(stops, amount, { space = 'oklch' } = {}) {
  if (!Array.isArray(stops) || stops.length < 2) throw new TypeError('A palette needs at least two stops');
  if (!Number.isFinite(amount)) throw new TypeError('Palette sample position must be finite');
  let previous = -Infinity;
  for (const stop of stops) {
    if (!stop || !Number.isFinite(stop.at) || stop.at < 0 || stop.at > 1 || stop.at <= previous) {
      throw new TypeError('Palette stops must have unique, ascending positions from zero to one');
    }
    parseHexColor(stop.color);
    previous = stop.at;
  }
  const t = clamp01(amount);
  if (t <= stops[0].at) return stops[0].color.toLowerCase();
  if (t >= stops.at(-1).at) return stops.at(-1).color.toLowerCase();
  for (let i = 0; i < stops.length - 1; i += 1) {
    const left = stops[i];
    const right = stops[i + 1];
    if (t >= left.at && t <= right.at) {
      const localT = (t - left.at) / (right.at - left.at);
      return interpolateColor(left.color, right.color, localT, { space });
    }
  }
  return stops.at(-1).color.toLowerCase();
}

export function deriveParticleColor(palette, {
  zone,
  position = 0.5,
  variation = 0,
  phase = 0
} = {}) {
  if (!palette || typeof palette !== 'object' || !palette.zones || !palette.zones[zone]) {
    throw new TypeError(`Palette is missing body zone: ${zone}`);
  }
  if (!Number.isFinite(variation) || variation < 0 || variation > 1) {
    throw new RangeError('variation must be between zero and one');
  }
  const stops = palette.zones[zone];
  const drift = variation * Math.sin(phase);
  return samplePalette(stops, clamp(position + drift, 0, 1), { space: palette.space ?? 'oklch' });
}


/**
 * Sample a closed palette cycle. The final stop blends back to the first,
 * allowing independent body features to travel around the same palette.
 */
export function sampleCyclicPalette(stops, phase, { space = 'oklch' } = {}) {
  if (!Number.isFinite(phase)) throw new TypeError('Palette phase must be finite');
  samplePalette(stops, 0, { space });
  const t = ((phase % 1) + 1) % 1;
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (t >= first.at && t <= last.at) return samplePalette(stops, t, { space });

  const span = (1 - last.at) + first.at;
  const wrappedPosition = t < first.at ? t + 1 : t;
  const localT = span > 0 ? (wrappedPosition - last.at) / span : 0;
  return interpolateColor(last.color, first.color, localT, { space });
}

/**
 * Assign independently phase-shifted colors to stable feature addresses.
 * For a triangle, pass vertex:0/1/2; each tip travels through the palette at
 * a one-third cycle offset. A line bundle can use strand or segment addresses.
 */
export function deriveFeatureColors(stops, featureIds, {
  phase = 0,
  cycles = 1,
  spread = 1,
  direction = 'forward',
  space = 'oklch'
} = {}) {
  if (!Array.isArray(featureIds) || featureIds.length < 1) {
    throw new TypeError('featureIds must be a non-empty array');
  }
  if (new Set(featureIds).size !== featureIds.length
    || featureIds.some((id) => typeof id !== 'string' || id.length === 0)) {
    throw new TypeError('featureIds must contain unique non-empty strings');
  }
  if (!Number.isFinite(phase) || !Number.isFinite(cycles) || cycles < 0
    || !Number.isFinite(spread) || spread < 0 || spread > 1) {
    throw new RangeError('phase and cycles must be finite; spread must be from zero to one');
  }
  if (!['forward', 'reverse'].includes(direction)) {
    throw new TypeError('direction must be forward or reverse');
  }
  return featureIds.map((id, index) => {
    const offset = featureIds.length > 1 ? (index / featureIds.length) * spread : 0;
    const signedOffset = direction === 'reverse' ? -offset : offset;
    return {
      id,
      color: sampleCyclicPalette(stops, phase * cycles + signedOffset, { space })
    };
  });
}
