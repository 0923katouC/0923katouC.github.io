// Local model of the wetted underside in the car's rotating frame. Air
// arrives along +Y on descent. The mesh follows the four deployed cooling
// wings and the two grids either side of the central cooling frame.
export const W = 81,
  H = 69,
  STEP = 0.5,
  FIRST = 4053,
  LAST = 4137;
const DT = 0.125,
  N = W * H,
  samples = 1 + Math.round((LAST - FIRST) / DT);
const clamp = (x) => Math.max(0, Math.min(1, x));
function ramp(a, b, x) {
  const f = clamp((x - a) / (b - a));
  return f * f * (3 - 2 * f);
}

// Droplet penetration in the high-speed counterflow. Integrating quadratic
// drag with speed U relative to the car gives a stopping distance
// [log(1+w/U) - w/(U+w)]/k, k = 3 Cd rho/(4 rhoWater diameter).
// A finite gap limits the penetration in thin air.
export function penetration(rho, U, diameter = 0.002, initial = 24) {
  if (rho <= 0 || U <= 0) return 2.35;
  const k = (3 * 0.78 * rho) / (4 * 1000 * diameter),
    a = initial / U;
  // Apply the gap limit before dividing by k. In near vacuum the free
  // stopping distance overflows, while the bounded distance stays finite.
  const travel = Math.log1p(a) - a / (1 + a);
  return (2.35 * travel) / (travel + 2.35 * k);
}
export function coolant(f) {
  const speed = Math.abs(f.v);
  const density = 1.225 * Math.exp(-f.alt / 7200);
  const pressure = 0.5 * density * speed * speed;
  const stress = pressure / (pressure + 1200);
  const valve = f.down ? ramp(FIRST, FIRST + 4, f.t) * (1 - ramp(4126, 4130, f.t)) : 0;
  const spray = valve * (0.42 + 0.58 * Math.sqrt(f.heat));
  const reach = penetration(density, speed);
  return { pressure, stress, reach, spray };
}

// Each patch represents an elongated feed strip on a real part. Positions
// and half spans in metres, oriented with the cooling-wing hinge axes.
// Weight is delivered to the underside, never shot out at the perimeter.
export const pads = [
  [-13.1, 0, 2.7, 5.2],
  [13.1, 0, 2.7, 5.2],
  [0, -10.1, 6.3, 2.45],
  [0, 10.1, 6.3, 2.45],
  [0, -4.3, 3.5, 2.8],
  [0, 4.3, 3.5, 2.8],
];

export function footprint(x, z) {
  const a = Math.abs(x) / 18.1,
    b = Math.abs(z) / 15.25;
  return Math.max(a, b, (a + b) / 1.51);
}
function substrate() {
  const area = new Uint8Array(N),
    source = new Float32Array(N),
    rim = new Float32Array(N);
  const cells = [],
    sx = new Float32Array(N),
    sz = new Float32Array(N);
  for (let j = 1; j < H - 1; j++)
    for (let i = 1; i < W - 1; i++) {
      const k = i + j * W,
        x = (i - W / 2 + 0.5) * STEP,
        z = (j - H / 2 + 0.5) * STEP;
      const r = footprint(x, z);
      if (r > 1) continue;
      area[k] = 1;
      cells.push(k);
      rim[k] = ramp(0.66, 1, r);
      sx[k] = x / 18.1;
      sz[k] = z / 15.25;
      for (const [px, pz, dx, dz] of pads) {
        const u = (x - px) / dx,
          v = (z - pz) / dz;
        const slot = 1.39 * Math.exp(-1.06 * (u * u + v * v));
        source[k] += slot;
      }
    }
  // Cross-feed slots equalise the pressure across the porous support.
  // This redistributes the supply without changing the total flow.
  let mean = 0;
  for (const k of cells) mean += source[k] / cells.length;
  return { area, source, mean, rim, cells: Int32Array.from(cells), sx, sz };
}

// A small finite-volume balance for the supplied layer. Neighbour exchange
// and a pressure-driven surface drift move liquid. Frozen material stays on
// the truss. Heating consumes both phases; edge loss grows with dynamic
// pressure. Stocks and rates are dimensionless display quantities.
// Precompute only this 84-second segment. A seek sees exactly the same
// history as a continuous run, even when crossing it at 64x.
export function buildCoating(sample, supply = 1) {
  const { area, source, mean, rim, cells, sx, sz } = substrate();
  const layers = new Uint8Array(samples * N * 4);
  const stats = [];
  let liquid = new Float32Array(N),
    next = new Float32Array(N);
  const ice = new Float32Array(N);
  let fed = 0,
    spent = 0,
    shed = 0,
    flowTime = 0;
  stats.push({ flowTime: 0, liquid: 0, ice: 0, vapor: 0, shed: 0, feed: 0, balance: 0 });
  for (let frame = 1; frame < samples; frame++) {
    const f = sample(FIRST + (frame - 0.5) * DT);
    const { spray, stress } = coolant(f);
    // Integrate the phase of moving surface detail rather than multiplying
    // elapsed time by a changing rate, which can reverse a particle trail.
    flowTime += DT * stress;
    const wetLoss = 1 - Math.exp(-DT * (1.55 * f.heat + 0.31 * stress));
    const frostLoss = 1 - Math.exp(-DT * (0.16 * f.heat + 0.12 * stress));
    const freeze = 1 - Math.exp(-DT * (0.74 - 0.32 * f.heat) * (1 - 0.95 * stress));
    const feedRate = spray * supply * 0.86 * DT;
    const spread = stress * 0.29 + 0.12 * f.heat;
    const drift = 0.02 + 0.19 * stress;
    const diffusion = 0.177 - 0.048 * stress;
    const clear = ramp(4128, 4135, f.t);
    const index = frame * N * 4;
    let water = 0,
      frozen = 0,
      steam = 0,
      lost = 0,
      input = 0;
    // The transfer weights are non-negative and sum to unity. Material
    // leaving an unsupported cell goes into the slipstream.
    next.fill(0);
    for (let n = 0; n < cells.length; n++) {
      const k = cells[n],
        add = (source[k] + spread * (mean - source[k])) * feedRate,
        m = liquid[k] + add;
      input += add;
      const ax = sx[k] * drift,
        az = sz[k] * drift;
      const l = m * (diffusion + Math.max(0, -ax)),
        r = m * (diffusion + Math.max(0, ax));
      const d = m * (diffusion + Math.max(0, -az)),
        u = m * (diffusion + Math.max(0, az));
      next[k] += m - l - r - d - u;
      if (area[k - 1]) next[k - 1] += l;
      else lost += l;
      if (area[k + 1]) next[k + 1] += r;
      else lost += r;
      if (area[k - W]) next[k - W] += d;
      else lost += d;
      if (area[k + W]) next[k + W] += u;
      else lost += u;
    }
    for (let n = 0; n < cells.length; n++) {
      const k = cells[n],
        m = next[k],
        solid = ice[k],
        edge = rim[k];
      const boil = wetLoss * m,
        ablate = frostLoss * solid;
      const binding = (m - boil) * freeze * clamp(1 - solid * 0.88);
      const peel = (0.004 + 0.09 * stress * edge + 0.75 * clear) * (solid - ablate + binding);
      const drain = (0.035 + 0.23 * stress * edge + 0.69 * clear) * (m - boil - binding);
      const wet = (next[k] = m - boil - binding - drain);
      const cold = (ice[k] = solid - ablate + binding - peel);
      steam += boil + ablate;
      lost += peel + drain;
      water += wet;
      frozen += cold;
      const p = index + 4 * k;
      layers[p] = Math.round(255 * clamp(wet * 1.55));
      layers[p + 1] = Math.round(255 * clamp(cold));
      layers[p + 2] = Math.round(255 * clamp((boil + ablate) * 13));
      layers[p + 3] = Math.round(255 * clamp((peel + drain) * 24));
    }
    fed += input;
    spent += steam;
    shed += lost;
    stats.push({
      flowTime,
      liquid: water / cells.length,
      ice: frozen / cells.length,
      vapor: steam / (cells.length * DT),
      shed: lost / (cells.length * DT),
      feed: input / (cells.length * DT),
      balance: Math.abs(fed - spent - shed - water - frozen) / Math.max(1, fed),
    });
    [liquid, next] = [next, liquid];
  }
  function at(t, out) {
    const frame = Math.min(samples - 1, Math.max(0, (t - FIRST) / DT));
    const i = Math.min(samples - 2, Math.floor(frame)),
      mix = frame - i;
    const a = i * N * 4,
      b = a + N * 4;
    if (out)
      for (let k = 0; k < 4 * N; k++)
        out[k] = Math.round(layers[a + k] + mix * (layers[b + k] - layers[a + k]));
    const lo = stats[i],
      hi = stats[i + 1];
    return {
      flowTime: lo.flowTime + mix * (hi.flowTime - lo.flowTime),
      liquid: lo.liquid + mix * (hi.liquid - lo.liquid),
      ice: lo.ice + mix * (hi.ice - lo.ice),
      vapor: lo.vapor + mix * (hi.vapor - lo.vapor),
      shed: lo.shed + mix * (hi.shed - lo.shed),
      feed: lo.feed + mix * (hi.feed - lo.feed),
    };
  }
  return { at, stats };
}
