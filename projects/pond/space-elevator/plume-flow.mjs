// Texture transport is independent of the location of the shock and of the
// power envelope. On the real-time clock this is the integral of relative
// airspeed, up to a constant. A hot region is only a few dozen metres long.
// Limit the transport step in time-lapse shots to avoid temporal aliasing.
export function plumeFlow(f, previous, frameSeconds) {
  const sameLeg = previous && previous.down === f.down;
  const dt = sameLeg ? f.t - previous.t : -1;
  if (dt === 0) return previous.flow;
  const reset = dt < 0 || !(frameSeconds > 0) || dt > 64.01 * frameSeconds;
  if (reset) return { seconds: f.t, metres: -f.h };
  const elapsed = Math.min(frameSeconds, dt);
  // Re-anchor outside the atmosphere, before any plasma is visible. This
  // keeps the positions precise when transferred to single-precision GLSL.
  const metres =
    f.down && previous.h < 250000 ? previous.flow.metres + (previous.h - f.h) * (elapsed / dt) : -f.h;
  return { seconds: previous.flow.seconds + elapsed, metres };
}
