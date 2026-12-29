// A streakline connects successive parcels of dye from one nozzle. Each
// parcel samples the current field, so a changing wake bends already-released
// smoke. A circular history keeps both allocation and work bounded.
const sat = (v) => Math.max(0, Math.min(1, v));
const SIZE = 380,
  SPACING = 0.043,
  INLET = -3.06;
export class Smoke {
  constructor(grid, opts, shape, rand, compact) {
    const layers = 1 + Math.round(opts.density * (compact ? 7 : 11));
    const nozzles = opts.probe ? 4 : 9;
    const spacing = opts.probe
      ? opts.probe.target
        ? 0.026
        : 0.052
      : Math.max(0.205, Math.min(0.396, shape.width * 0.161));
    this.lines = [];
    this.density = 1 / Math.sqrt(layers);
    for (let i = 0; i < nozzles * layers; i++) {
      const seed = rand();
      const y = opts.height + (rand() - 0.5) * 0.052;
      const z =
        (opts.probe?.lateral ?? 0) + ((i % nozzles) - 0.5 * (nozzles - 1)) * spacing + (rand() - 0.5) * 0.048;
      const track = new Float32Array(4 * SIZE);
      const remainder = seed * SPACING;
      let count = 0;
      // Initialise from the instantaneous streamline, resampled at constant
      // release intervals. Subsequently the field can change between releases.
      grid.trace(
        y,
        z,
        (x0, y0, z0, x1, y1, z1, v, t0, t1) => {
          while (count * SPACING + remainder < t1 && count < SIZE) {
            const f = sat((count * SPACING + remainder - t0) / (t1 - t0)),
              j = 4 * count;
            track[j] = x0 + (x1 - x0) * f;
            track[j + 1] = y0 + (y1 - y0) * f;
            track[j + 2] = z0 + (z1 - z0) * f;
            track[j + 3] = v;
            count++;
          }
          return count < SIZE;
        },
        INLET
      );
      this.lines.push({ seed, y, z, track, head: 0, count, remainder });
    }
  }

  advance(grid, distance, strokes) {
    const n = Math.max(1, Math.ceil(distance / (0.53 * grid.h)));
    const dt = distance / n;
    for (const line of this.lines) {
      const { track: q, seed } = line;
      let { head, count, remainder } = line;
      for (let k = 0; k < count && dt > 0; k++) {
        const j = ((head + k) % SIZE) * 4;
        let x = q[j],
          y = q[j + 1],
          z = q[j + 2];
        if (q[j + 3] < 0) continue;
        for (let i = 0; i < n; i++) {
          const a = grid.sample(x, y, z);
          if (a[3]) {
            q[j + 3] = -1;
            break;
          }
          const b = grid.sample(x + a[0] * dt * 0.5, y + a[1] * dt * 0.5, z + a[2] * dt * 0.5);
          if (b[3]) {
            q[j + 3] = -1;
            break;
          }
          x += b[0] * dt;
          y += b[1] * dt;
          z += b[2] * dt;
          q[j + 3] = Math.sqrt(b[0] * b[0] + b[1] * b[1] + b[2] * b[2]);
        }
        q[j] = x;
        q[j + 1] = y;
        q[j + 2] = z;
        if (y < 0.002 || x > grid.end || Math.abs(z) > 3.96 || grid.sample(x, y, z)[3]) q[j + 3] = -1;
      }
      remainder += distance;
      while (remainder >= SPACING) {
        remainder -= SPACING;
        head = (head + SIZE - 1) % SIZE;
        count = Math.min(SIZE, count + 1);
        const j = head * 4;
        q[j] = INLET + remainder * grid.dx;
        q[j + 1] = line.y;
        q[j + 2] = line.z + ((INLET - 1.45) * grid.dz) / grid.dx + remainder * grid.dz;
        q[j + 3] = 1;
      }
      line.count = count;
      line.head = head;
      line.remainder = remainder;
      let start = strokes.count;
      for (let k = 1; k < count; k++) {
        const a = ((head + k - 1) % SIZE) * 4,
          b = ((head + k) % SIZE) * 4;
        const len2 = (q[b] - q[a]) ** 2 + (q[b + 1] - q[a + 1]) ** 2 + (q[b + 2] - q[a + 2]) ** 2;
        // A filament can tear at a separation point. Never draw a chord
        // through the car when adjacent particles leave on different sides.
        if (
          q[a + 3] < 0 ||
          q[b + 3] < 0 ||
          len2 > 0.036 ||
          len2 < 1e-8 ||
          (len2 > 0.002 &&
            grid.sample(0.5 * (q[a] + q[b]), 0.5 * (q[a + 1] + q[b + 1]), 0.5 * (q[a + 2] + q[b + 2]))[3])
        ) {
          strokes.join(start);
          start = strokes.count;
          continue;
        }
        const t = k * SPACING + remainder;
        const alpha = this.density * sat(1.23 - len2 * 32) * sat((SIZE - k) / 17);
        strokes.put(
          q[a],
          q[a + 1],
          q[a + 2],
          q[b],
          q[b + 1],
          q[b + 2],
          q[b + 3],
          t - SPACING,
          t,
          seed,
          alpha
        );
      }
      strokes.join(start);
    }
    strokes.flush();
  }
}
