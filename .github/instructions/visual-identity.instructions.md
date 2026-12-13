---
applyTo: "src/style.css,index.html"
---

# Visual identity rules

These rules apply to the confirmed UI files: `src/style.css` and `index.html`.

## Design tokens

- Reuse the existing CSS custom properties in `src/style.css` for colors, type sizes, spacing, radii, and durations.
- Do not add literal visual values when an existing token fits.
- Sacred geometry and fractal ideas are inspiration, not requirements. Keep effects named, bounded, and purposeful.
- Do not add decorative complexity unless the issue asks for it.

## Accessibility floor

- Text contrast should meet WCAG AA: 4.5:1 for body text and 3:1 for large text and UI components.
- Every interactive element must be keyboard reachable and have a visible focus state.
- Respect `prefers-reduced-motion` for non-essential animation.
- Color must not be the only way to convey state.
- Meaningful images need alt text; decorative images should be marked decorative.

## Performance

- Prefer transform and opacity for animation.
- Avoid layout animation.
- A visual effect that causes noticeable frame drops on a mid-range laptop is not done.

## Verification

- Record the viewport sizes checked and whether reduced motion was enabled.
- Include a screenshot for visual changes when the review workflow supports it.
