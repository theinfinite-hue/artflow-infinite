// Pure transform composition shared by the visual runtime and unit tests.
const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;

export function composeVisualTransform({
  baseScale = 1,
  audioScale = 1,
  organismScale = 1,
  rotation = { x: 0, y: 0, z: 0 },
  rotationDelta = { x: 0, y: 0, z: 0 },
  rotationZ,
  position = { x: 0, y: 0, z: 0 },
  positionDelta = { x: 0, y: 0, z: 0 }
} = {}) {
  return {
    scale: finite(baseScale, 1) * finite(audioScale, 1) * finite(organismScale, 1),
    rotation: {
      x: finite(rotation.x) + finite(rotationDelta.x),
      y: finite(rotation.y) + finite(rotationDelta.y),
      z: finite(rotationZ, finite(rotation.z)) + finite(rotationDelta.z)
    },
    position: {
      x: finite(position.x) + finite(positionDelta.x),
      y: finite(position.y) + finite(positionDelta.y),
      z: finite(position.z) + finite(positionDelta.z)
    }
  };
}
