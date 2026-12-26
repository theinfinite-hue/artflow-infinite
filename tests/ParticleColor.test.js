import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseHexColor, hexToLinearRgb, linearRgbToHex, linearRgbToOklab,
  oklabToLinearRgb, interpolateColor, interpolatePremultipliedAlpha,
  samplePalette, deriveParticleColor
} from '../src/visual/ParticleColor.js';

test('parses short and long sRGB hex colors and rejects malformed colors', () => {
  assert.deepEqual(parseHexColor('#0af'), [0, 170 / 255, 1]);
  assert.deepEqual(parseHexColor('#00aaff'), [0, 170 / 255, 1]);
  assert.throws(() => parseHexColor('00aaff'), /#RGB or #RRGGBB/);
});

test('linear RGB and Oklab transforms round-trip representative colors', () => {
  for (const color of ['#000000', '#ffffff', '#37e5ef', '#ef3c91', '#777777']) {
    const lab = linearRgbToOklab(hexToLinearRgb(color));
    assert.equal(linearRgbToHex(oklabToLinearRgb(lab)), color);
  }
});

test('interpolates perceptual or linear-light spaces with stable endpoints', () => {
  assert.equal(interpolateColor('#37e5ef', '#ef3c91', 0), '#37e5ef');
  assert.equal(interpolateColor('#37e5ef', '#ef3c91', 1), '#ef3c91');
  const perceptual = interpolateColor('#ff0000', '#0000ff', 0.5);
  const linear = interpolateColor('#ff0000', '#0000ff', 0.5, { space: 'linear-light' });
  assert.match(perceptual, /^#[0-9a-f]{6}$/);
  assert.match(linear, /^#[0-9a-f]{6}$/);
  assert.notEqual(perceptual, linear);
  assert.throws(() => interpolateColor('#fff', '#000', 0.5, { space: 'xyz' }), /Unsupported/);
});

test('premultiplied alpha avoids invisible color contaminating a fade', () => {
  const result = interpolatePremultipliedAlpha(
    { rgb: [1, 0, 0], alpha: 0 }, { rgb: [0, 0, 1], alpha: 1 }, 0.5
  );
  assert.equal(result.alpha, 0.5);
  assert.deepEqual(result.rgb, [0, 0, 1]);
  assert.deepEqual(interpolatePremultipliedAlpha(
    { rgb: [1, 1, 1], alpha: 0 }, { rgb: [0, 0, 0], alpha: 0 }, 0.5
  ).rgb, [0, 0, 0]);
});

test('samples ordered palette stops and maps colors to semantic body zones', () => {
  const palette = {
    space: 'oklch',
    zones: {
      core: [{ at: 0, color: '#ffffff' }, { at: 1, color: '#37e5ef' }],
      rim: [{ at: 0, color: '#ef3c91' }, { at: 1, color: '#7d4dff' }]
    }
  };
  assert.equal(samplePalette(palette.zones.core, 0), '#ffffff');
  assert.equal(deriveParticleColor(palette, { zone: 'rim', position: 0 }), '#ef3c91');
  assert.throws(() => samplePalette([
    { at: 0.5, color: '#fff' }, { at: 0.5, color: '#000' }
  ], 0.4), /unique, ascending/);
  assert.throws(() => deriveParticleColor(palette, { zone: 'aura' }), /missing body zone/);
});
