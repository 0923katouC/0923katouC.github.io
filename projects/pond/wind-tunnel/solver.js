// Shared triangle voxelization and worker entry. The original mode below
// combines potential flow and an illustrative wake. The unsteady mode
// transfers control to fluid.mjs. Distances are in model metres.
// x runs downstream, y is up, z points to the car's left.
const centre = 1.45,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => {
  let t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t,
  tau = 2 * Math.PI;
let grid, shape, version;
function newGrid(level) {
  const k = 1 << level,
    nx = 64 * k,
    ny = 18 * k + 2,
    nz = 32 * k,
    plane = nx * nz,
    n = plane * ny,
    h = 0.144 / k;
  return {
    nx,
    ny,
    nz,
    n,
    plane,
    h,
    origin: centre - nx * 0.5 * h,
    solid: new Uint8Array(n),
    px: new Float32Array(n),
    pz: new Float32Array(n),
  };
}
function voxelize(G, objects) {
  const { nx, ny, nz, h, origin, solid, plane } = G;
  const scale = 1 / h;
  for (let { pos, idx } of objects) {
    for (let i = 0; i < pos.length; i += 3) {
      pos[i] = (pos[i] - origin) * scale;
      pos[i + 1] = pos[i + 1] * scale + 1;
      pos[i + 2] = pos[i + 2] * scale + nz * 0.5;
    }
    const count = idx ? idx.length : pos.length / 3;
    for (let k = 0; k + 2 < count; k += 3) {
      const a = 3 * (idx ? idx[k] : k),
        b = 3 * (idx ? idx[k + 1] : k + 1),
        c = 3 * (idx ? idx[k + 2] : k + 2);
      let x = pos[a],
        y = pos[a + 1],
        z = pos[a + 2],
        bx = pos[b] - x,
        by = pos[b + 1] - y,
        bz = pos[b + 2] - z,
        cx = pos[c] - x,
        cy = pos[c + 1] - y,
        cz = pos[c + 2] - z;
      let l = Math.max(
        Math.abs(bx),
        Math.abs(by),
        Math.abs(bz),
        Math.abs(cx),
        Math.abs(cy),
        Math.abs(cz),
        Math.abs(cx - bx),
        Math.abs(cy - by),
        Math.abs(cz - bz)
      );
      const m = Math.max(1, Math.ceil(l * 1.54)),
        f = 1 / m;
      for (let j = 0; j <= m; j++) {
        const xx = x + cx * (j * f),
          yy = y + cy * (j * f),
          zz = z + cz * (j * f);
        for (let i = 0; i <= m - j; i++) {
          let X = Math.floor(xx + bx * (i * f)),
            Y = Math.max(1, Math.floor(yy + by * (i * f))),
            Z = Math.floor(zz + bz * (i * f));
          if (X > 0 && X < nx - 1 && Y < ny - 1 && Z > 0 && Z < nz - 1) solid[X + nx * Z + Y * plane] = 1;
        }
      }
    }
  }
  seal(G);
}
function seal(G) {
  const { nx, ny, nz, n, solid, plane } = G;
  // Boundary cells are a guard layer. Flood the connected air volume only.
  for (let y = 1; y < ny - 1; y++) {
    const base = y * plane;
    for (let z = 0; z < nz; z++) solid[base + z * nx] = solid[base + z * nx + nx - 1] = 2;
    solid.fill(2, base, base + nx);
    solid.fill(2, base + plane - nx, base + plane);
  }
  solid.fill(2, 0, plane);
  solid.fill(2, n - plane);
  let list = new Int32Array(n),
    read = 0,
    stop = 0;
  list[stop++] = plane + nx + 1;
  solid[plane + nx + 1] = 3;
  const step = [1, -1, nx, -nx, plane, -plane];
  while (read < stop) {
    let i = list[read++];
    for (let d = 0; d < 6; d++) {
      const j = i + step[d];
      if (!solid[j]) {
        solid[j] = 3;
        list[stop++] = j;
      }
    }
  }
  let count = 0;
  for (let i = 0; i < n; i++) {
    if (solid[i] < 2) {
      solid[i] = 1;
      count++;
    } else solid[i] = 0;
  }
  G.count = count;
}
function coarse(fine, k) {
  let g = newGrid(k);
  const { nx, ny, nz, plane, solid } = g,
    fs = fine.solid,
    W = fine.nx,
    P = fine.plane;
  for (let y = 1; y < ny - 1; y++)
    for (let z = 1; z < nz - 1; z++) {
      let a = y * plane + z * nx + 1,
        b = (2 * y - 1) * P + 2 * z * W + 2;
      for (let x = 1; x < nx - 1; x++, a++, b += 2) {
        const n =
          fs[b] +
          fs[b + 1] +
          fs[b + W] +
          fs[b + W + 1] +
          fs[b + P] +
          fs[b + P + 1] +
          fs[b + P + W] +
          fs[b + P + W + 1];
        solid[a] = n >= 3 ? 1 : 0;
      }
    }
  seal(g);
  return g;
}
function refine(low, G) {
  const { nx, ny, nz, plane, px, pz } = G,
    w = low.nx,
    p = low.plane,
    u = low.px,
    v = low.pz;
  const interp = (A, i, fx, fy, fz) => {
    let a = mix(mix(A[i], A[i + 1], fx), mix(A[i + w], A[i + w + 1], fx), fz);
    i += p;
    return 2 * mix(a, mix(mix(A[i], A[i + 1], fx), mix(A[i + w], A[i + w + 1], fx), fz), fy);
  };
  for (let y = 1; y < ny - 1; y++)
    for (let z = 1; z < nz - 1; z++) {
      const yy = (y + 0.5) * 0.5,
        zz = (z - 0.5) * 0.5,
        base = (yy | 0) * p + (zz | 0) * w;
      let d = y * plane + z * nx + 1;
      for (let x = 1; x < nx - 1; x++, d++) {
        const xx = (x - 0.5) * 0.5,
          b = base + (xx | 0);
        const fx = xx % 1,
          fy = yy % 1,
          fz = zz % 1;
        px[d] = interp(u, b, fx, fy, fz);
        pz[d] = interp(v, b, fx, fy, fz);
      }
    }
}
function relax(G, loops, omega) {
  const { nx, ny, nz, px, pz, solid, plane, n } = G;
  // Homogeneous perturbation potential on the far boundary. At every air/solid
  // face, zero normal flux of the total potential gives a signed source term.
  const tag = new Uint8Array(n);
  const borders = [];
  const dir = [-1, 1, -nx, nx, -plane, plane];
  for (let y = 1; y < ny - 1; y++)
    for (let z = 1; z < nz - 1; z++) {
      let i = y * plane + z * nx + 1;
      for (let x = 1; x < nx - 1; x++, i++) {
        if (solid[i]) {
          tag[i] = 1;
          continue;
        }
        if (
          solid[i - 1] +
          solid[i + 1] +
          solid[i - nx] +
          solid[i + nx] +
          solid[i - plane] +
          solid[i + plane]
        ) {
          tag[i] = 2;
          let num = 0;
          borders.push(i);
          for (let m = 0; m < 6; m++) {
            const j = i + dir[m];
            if (solid[j]) borders.push(0);
            else {
              borders.push(j);
              num++;
            }
          }
          borders.push(solid[i - 1] - solid[i + 1], solid[i - nx] - solid[i + nx], num || 1);
        }
      }
    }
  const edge = new Int32Array(borders);
  const w = omega / 6,
    a = 1 - omega,
    wo = 1.32;
  for (let k = 0; k < loops; k++) {
    px.copyWithin(0, plane, 2 * plane);
    pz.copyWithin(0, plane, 2 * plane);
    for (let y = 1; y < ny - 1; y++)
      for (let z = 1; z < nz - 1; z++) {
        for (let i = y * plane + z * nx + 1, end = i + nx - 2; i < end; i++) {
          if (!tag[i]) {
            px[i] =
              a * px[i] +
              w * (px[i - 1] + px[i + 1] + px[i - nx] + px[i + nx] + px[i - plane] + px[i + plane]);
            pz[i] =
              a * pz[i] +
              w * (pz[i - 1] + pz[i + 1] + pz[i - nx] + pz[i + nx] + pz[i - plane] + pz[i + plane]);
          }
        }
      }
    for (let j = 0; j < edge.length; j += 10) {
      let i = edge[j],
        d1 = edge[j + 1],
        d2 = edge[j + 2],
        d3 = edge[j + 3],
        d4 = edge[j + 4],
        d5 = edge[j + 5],
        d6 = edge[j + 6],
        den = wo / edge[j + 9];
      px[i] = (1 - wo) * px[i] + den * (px[d1] + px[d2] + px[d3] + px[d4] + px[d5] + px[d6] + edge[j + 7]);
      pz[i] = (1 - wo) * pz[i] + den * (pz[d1] + pz[d2] + pz[d3] + pz[d4] + pz[d5] + pz[d6] + edge[j + 8]);
    }
  }
}
function prepare(G) {
  const { n, nx, ny, nz, solid, plane, h, origin } = G;
  // Chamfer distance and a small downstream silhouette map for the wake model.
  const dist = (G.dist = new Float32Array(n).fill(8)),
    last = (G.last = new Float32Array(ny * nz).fill(-20));
  let ds = [],
    cost = [];
  for (let j = -1; j <= 1; j++)
    for (let k = -1; k <= 1; k++)
      for (let i = -1; i <= 1; i++)
        if (i + j * plane + k * nx < 0) {
          ds.push(i + j * plane + k * nx);
          cost.push(Math.sqrt(i * i + j * j + k * k));
        }
  for (let y = 1; y < ny - 1; y++)
    for (let z = 1; z < nz - 1; z++)
      for (let x = 1, i = y * plane + z * nx + 1; x < nx - 1; x++, i++) {
        if (solid[i]) {
          dist[i] = 0;
          last[y * nz + z] = origin + (x + 0.5) * h;
          continue;
        }
        if (dist[i - 1] + dist[i - nx] + dist[i - plane] === 24) continue;
        let val = 8;
        for (let k = 0; k < 13; k++) val = Math.min(val, dist[i + ds[k]] + cost[k]);
        dist[i] = val;
      }
  for (let y = ny - 2; y >= 1; y--)
    for (let z = nz - 2; z >= 1; z--)
      for (let x = nx - 2, i = y * plane + z * nx + x; x >= 1; x--, i--) {
        if (!solid[i]) {
          let val = dist[i];
          for (let k = 0; k < 13; k++) val = Math.min(val, dist[i - ds[k]] + cost[k]);
          dist[i] = val;
        }
      }
  dist.copyWithin(0, plane, 2 * plane);
  solid.copyWithin(0, plane, 2 * plane);
  G.velX = new Float32Array(n);
  G.velY = new Float32Array(n);
  G.velZ = new Float32Array(n);
  G.p = new Float32Array(n);
}
function setYaw(G, dx, dz) {
  const { n, plane, nx, ny, nz, px, pz, solid, p, velX, velY, velZ } = G;
  for (let i = 0; i < n; i++) p[i] = dx * px[i] + dz * pz[i];
  for (let y = 1; y < ny - 1; y++)
    for (let z = 1; z < nz - 1; z++) {
      let i = y * plane + z * nx + 1;
      for (let x = 1; x < nx - 1; x++, i++) {
        if (solid[i]) continue;
        let a = p[i];
        velX[i] = 0.5 * ((solid[i + 1] ? 0 : dx + p[i + 1] - a) + (solid[i - 1] ? 0 : dx + a - p[i - 1]));
        velY[i] =
          0.5 * ((solid[i + plane] ? 0 : p[i + plane] - a) + (solid[i - plane] ? 0 : a - p[i - plane]));
        velZ[i] = 0.5 * ((solid[i + nx] ? 0 : dz + p[i + nx] - a) + (solid[i - nx] ? 0 : dz + a - p[i - nx]));
      }
    }
  for (let A of [velX, velZ]) A.copyWithin(0, plane, 2 * plane);
  for (let i = 0; i < plane; i++) velY[i] = -velY[i + plane];
}
const sam = new Float64Array(8);
function read(G, x, y, z, dx, dz) {
  const { nx, ny, nz, origin, h, plane, velX, velY, velZ, dist } = G;
  const X = (x - origin) / h - 0.5,
    Y = y / h + 0.5,
    Z = z / h + nz * 0.5 - 0.5;
  if (X < 1 || X >= nx - 2 || Y < 0 || Y >= ny - 2 || Z < 1 || Z >= nz - 2) {
    sam[0] = dx;
    sam[1] = 0;
    sam[2] = dz;
    sam[3] = 8;
    return;
  }
  let i = (X | 0) + (Y | 0) * plane + (Z | 0) * nx,
    a = X % 1,
    b = Y % 1,
    c = Z % 1;
  let A = (1 - a) * (1 - c),
    B = a * (1 - c),
    C = (1 - a) * c,
    D = a * c;
  let x0 = 0,
    y0 = 0,
    z0 = 0,
    r0 = 0,
    n = 0;
  for (let layer = 0; layer < 2; layer++, i += plane) {
    const F = layer ? b : 1 - b;
    x0 += F * (A * velX[i] + B * velX[i + 1] + C * velX[i + nx] + D * velX[i + nx + 1]);
    y0 += F * (A * velY[i] + B * velY[i + 1] + C * velY[i + nx] + D * velY[i + nx + 1]);
    z0 += F * (A * velZ[i] + B * velZ[i + 1] + C * velZ[i + nx] + D * velZ[i + nx + 1]);
    r0 += F * (A * dist[i] + B * dist[i + 1] + C * dist[i + nx] + D * dist[i + nx + 1]);
  }
  sam[0] = x0;
  sam[1] = y0;
  sam[2] = z0;
  sam[3] = r0;
  if (r0 < 3.2) {
    const j = ((X + 0.5) | 0) + ((Y + 0.5) | 0) * plane + ((Z + 0.5) | 0) * nx;
    let gx = dist[j + 1] - dist[j - 1],
      gy = Y < 1.3 ? 0 : dist[j + plane] - dist[j - plane],
      gz = dist[j + nx] - dist[j - nx];
    let u = 1 / (Math.sqrt(gx * gx + gy * gy + gz * gz) || 1);
    sam[4] = gx * u;
    sam[5] = gy * u;
    sam[6] = gz * u;
  }
}
function vortex(z, y, core, circ) {
  const f = circ / (z * z + y * y + core * core);
  sam[1] -= f * z;
  sam[2] += f * y;
}
function wake(x, y, z, dx, dz) {
  // The transverse vortex pair and velocity deficit below are visual guides.
  // These are superposed after the potential solve. They do not predict loads.
  const { rig, straight, maxX, height, width } = shape;
  let q = x - maxX,
    side = z - (Math.max(0, q) * dz) / dx;
  if (rig) {
    const strength = straight ? 0.36 : 1;
    const frontStrength = rig.system === 'active' ? strength : 1;
    let scale = smooth(rig.tip + 0.17, -0.32, x) * Math.exp(-Math.max(0, x - 0.42) * 1.8);
    if (scale > 0.001) {
      for (let sign of [-1, 1])
        vortex(z - sign * rig.frontCore, y - rig.frontHeight, 0.106, 0.023 * sign * scale * frontStrength);
    }
    if (x > 0) {
      for (let wheel = 0; wheel < 2; ++wheel) {
        const axle = wheel * rig.base;
        const radius = rig.radius[wheel];
        let k = x - axle,
          a = smooth(0.12, 0.56, k) * Math.exp(-0.75 * Math.max(0, k - 0.65));
        if (a < 0.001) continue;
        let t = z - (dz / dx) * Math.max(0, k - 0.28);
        for (let sign of [-1, 1]) {
          let b = t - sign * (rig.track[wheel] + 0.021 * k),
            r = rig.tyres[wheel] * 0.48 + 0.054 * k;
          let f = Math.exp((-b * b) / (r * r) - (y - radius) ** 2 / (radius * radius * 0.91));
          sam[0] *= 1 - 0.36 * f * a;
          vortex(b - 0.064 * sign, y - radius * 1.17, 0.133 + 0.016 * k, 0.028 * a * sign);
          vortex(b + 0.03 * sign, y - radius * 0.43, 0.115 + 0.012 * k, -0.018 * a * sign);
        }
      }
    }
    if (q > -0.86) {
      let k = Math.max(0, q),
        a = smooth(-0.73, 0.26, q) * Math.exp(-0.27 * k) * strength;
      const rise = rig.rearHeight + strength * 0.32 * (1 - Math.exp(-k * 0.94));
      for (let sign of [-1, 1]) {
        let d = side - sign * (rig.rearSpan * 0.955 + 0.038 * k);
        vortex(d, y - rise, 0.1 + 0.026 * k, 0.061 * a * sign);
      }
      let w =
        smooth(-0.38, 0.33, q) *
        Math.exp(-0.51 * k) *
        Math.exp((-side * side) / 0.49 - (y - 0.5) ** 2 / 0.21);
      sam[0] *= 1 - 0.36 * w;
      sam[1] += 0.108 * w + 0.086 * a * Math.exp((-side * side) / 0.36 - (y - rise) ** 2 / 0.162);
    }
  } else {
    let k = Math.max(0, q),
      a = smooth(-0.34, 0.32, q) * Math.exp(-k * 0.6);
    const top = height * 0.74;
    for (let sign of [-1, 1]) {
      vortex(side - sign * width * 0.38, y - top, 0.16 + 0.036 * k, 0.03 * sign * a);
    }
    let j =
      clamp(Math.round(y / grid.h + 0.5), 1, grid.ny - 2) * grid.nz +
      clamp(Math.round(side / grid.h + grid.nz / 2 - 0.5), 1, grid.nz - 2);
    let dd = x - grid.last[j];
    if (dd > 0 && dd < 5) sam[0] *= 1 - 0.38 * smooth(0, 0.31, dd) * Math.exp(-0.64 * dd);
  }
  if (q > 0) {
    const t =
      smooth(0.04, 1.83, q) *
      Math.exp(-Math.max(0, q - 3) * 0.24) *
      Math.exp(
        -((y - height * 0.59) ** 2) / (0.62 + q * 0.11) - (side * side) / (width * width * 0.238 + q * 0.27)
      );
    sam[1] +=
      t * (0.091 * Math.sin(5.2 * q + side * 5.2 + y * 2.34) + 0.053 * Math.sin(8.6 * q - y * 7 + side * 3));
    sam[2] +=
      t * (0.108 * Math.cos(4.9 * q + y * 5 - side * 3) - 0.056 * Math.sin(9.2 * q - side * 4.8 + y * 3));
  }
}
function velocity(x, y, z, dx, dz) {
  read(grid, x, y, z, dx, dz);
  wake(x, y, z, dx, dz);
  const r = sam[3];
  if (r < 3.2) {
    const X = sam[4],
      Y = sam[5],
      Z = sam[6];
    const proj = sam[0] * X + sam[1] * Y + sam[2] * Z;
    const repulsion = 0.59 * Math.max(0, 1.54 - r);
    let c = Math.max(0, repulsion - proj) * smooth(3.13, 1.15, r);
    sam[0] += X * c;
    sam[1] += Y * c;
    sam[2] += Z * c;
    if (r < 1.78 && X < -0.75) {
      let away = 0.35 * (1.78 - r);
      sam[1] += (Y < -0.1 && y > 0.15 ? -1 : 1) * away;
      sam[2] += (Z < -0.05 ? -1 : Z > 0.05 ? 1 : z >= 0 ? 1 : -1) * away;
    }
  }
  if (y < 0.1 && sam[1] < 0) sam[1] *= smooth(0.014, 0.11, y);
  const m = Math.sqrt(sam[0] ** 2 + sam[1] ** 2 + sam[2] ** 2);
  sam[7] = clamp(m, 0.17, 1.84);
}
function trace(y, z, dx, dz) {
  const path = [];
  const X0 = -3.055;
  let x = X0,
    t = 0;
  z += ((x - centre) * dz) / dx;
  for (let k = 7; k >= 1; k--) {
    let d = k * 0.77;
    path.push(x - d, y, z - (d * dz) / dx, -d / dx, 1, 8);
  }
  let stagnant = 0;
  for (let k = 0; k < 445; k++) {
    velocity(x, y, z, dx, dz);
    let speed = sam[7],
      r = sam[3];
    if (r < 0.585 || !Number.isFinite(speed)) break;
    path.push(x, y, z, t, speed, r);
    if (x > 11.5) break;
    let dl = r < 3.1 ? 0.024 : r < 6 ? 0.042 : x > 6.4 ? 0.083 : 0.063;
    let scale = dl / speed;
    let a = sam[0],
      b = sam[1],
      c = sam[2];
    velocity(x + a * scale * 0.5, Math.max(0.019, y + b * scale * 0.5), z + c * scale * 0.5, dx, dz);
    let rate = dl / sam[7];
    if (sam[0] * rate < 0.0024) stagnant++;
    else stagnant = 0;
    if (stagnant > 14 || sam[3] < 0.555) break;
    x += sam[0] * rate;
    y = Math.max(0.019, y + sam[1] * rate);
    z += sam[2] * rate;
    t += rate;
  }
  // Round voxel-scale changes of direction without cutting corners into a body.
  for (let pass = 0; pass < 2; pass++) {
    let old = path.slice();
    for (let i = 6; i < path.length - 6; i += 6) {
      for (let j = 0; j < 5; j++)
        if (j !== 3) path[i + j] = (old[i + j - 6] + old[i + j] * 2 + old[i + j + 6]) * 0.25;
    }
  }
  return path;
}
function radical(n, base) {
  let f = 1,
    result = 0;
  while (n > 0) {
    f /= base;
    result += (n % base) * f;
    n = (n / base) | 0;
  }
  return result;
}
// Pick the upstream seed whose trajectory approaches a selected piece of bodywork.
// The probe searches in the inlet plane, so no markers are emitted inside the mesh.
function findProbe(target, dx, dz) {
  const [x, y, z] = target,
    guess = z - ((x - centre) * dz) / dx;
  let best = { error: Infinity, height: y, lateral: guess };
  const consider = (h, b) => {
    h = clamp(h, 0.05, 1.85);
    b = clamp(b, -2.15, 2.15);
    let path = trace(h, b, dx, dz),
      err = Infinity;
    for (let i = 6; i < path.length; i += 6) {
      const a = path[i] - x;
      if (a < -0.52) continue;
      if (a > 0.51) break;
      err = Math.min(err, a * a + (path[i + 1] - y) ** 2 + (path[i + 2] - z) ** 2);
    }
    // Prefer a path that continues through the wake over one that stagnates.
    if (path[path.length - 6] < shape.maxX) err += 0.008;
    if (err < best.error) best = { error: err, height: h, lateral: b };
  };
  for (let [delta, n] of [
    [0.167, 4],
    [0.041, 3],
    [0.011, 2],
  ]) {
    let base = best;
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) consider(base.height + delta * i, base.lateral + delta * j);
  }
  return { height: best.height, lateral: best.lateral, distance: Math.sqrt(best.error) };
}
function paths(params) {
  const { yaw, mode, height, probe, request } = params;
  const angle = (yaw * Math.PI) / 180,
    dx = Math.cos(angle),
    dz = Math.sin(angle);
  if (grid.yaw !== yaw) {
    setYaw(grid, dx, dz);
    grid.yaw = yaw;
  }
  const list = [];
  let total = 0,
    stopped = 0;
  const envelopeY = clamp(shape.height + 0.46, 1.35, 2.23),
    envelopeZ = clamp(shape.width * 0.5 + 0.48, 1.1, 1.875);
  const focus =
    mode === 'smoke' && probe
      ? probe.target
        ? findProbe(probe.target, dx, dz)
        : { height, lateral: probe.lateral }
      : null;
  const count = mode === 'smoke' ? (focus ? 45 : 81) : mode === 'points' ? 620 : 246;
  for (let i = 0; i < count; i++) {
    let yy = 0.051 + radical(i + 3, 2) * envelopeY,
      zz = (radical(i + 3, 3) * 2 - 1) * envelopeZ;
    if (mode === 'smoke') {
      const slot = i % 9,
        col = (slot * 5 + 4) % 9;
      zz = (col - 4) * envelopeZ * 0.198 + (radical(i + 7, 2) - 0.5) * 0.047;
      yy = height + (radical(i + 5, 3) - 0.5) * 0.072;
      if (focus) {
        const width = probe.target ? 0.62 : 1;
        zz = focus.lateral + ((col - 4) * 0.018 + (radical(i + 7, 2) - 0.5) * 0.024) * width;
        yy = focus.height + (radical(i + 5, 3) - 0.5) * 0.068 * width;
        if (i === 0) {
          zz = focus.lateral;
          yy = focus.height;
        }
      }
    }
    const line = trace(yy, zz, dx, dz);
    if (line.length < 120) continue;
    list.push(line);
  }
  if (focus && probe.target) {
    const [x, y, z] = probe.target;
    for (let line of list) {
      let err = Infinity;
      for (let k = 0; k < line.length; k += 6)
        err = Math.min(err, (line[k] - x) ** 2 + (line[k + 1] - y) ** 2 + (line[k + 2] - z) ** 2);
      line.score = err + (line[line.length - 6] < shape.maxX ? 0.012 : 0);
    }
    list.sort((a, b) => a.score - b.score);
  }
  for (let line of list) {
    total += line.length;
    if (line[line.length - 6] < shape.maxX + 0.12) stopped++;
  }
  const starts = new Uint32Array(list.length + 1),
    values = new Float32Array(total);
  let n = 0;
  for (let i = 0; i < list.length; i++) {
    starts[i] = n / 6;
    values.set(list[i], n);
    n += list[i].length;
  }
  starts[list.length] = n / 6;
  postMessage(
    {
      type: 'lines',
      version,
      request,
      mode,
      focus,
      values,
      starts,
      stats: { count: list.length, points: total / 6, stopped, solids: grid.count, h: grid.h },
    },
    [starts.buffer, values.buffer]
  );
}
self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'init') {
      version = data.version;
      if (data.real) {
        const { startFluid } = await import('./fluid.mjs');
        startFluid(data, voxelize);
        return;
      }
      shape = data.shape;
      let start = performance.now();
      grid = null;
      let fine = newGrid(2);
      voxelize(fine, data.meshes);
      let mid = coarse(fine, 1),
        low = coarse(mid, 0);
      relax(low, 75, 1.67);
      refine(low, mid);
      relax(mid, 27, 1.68);
      refine(mid, fine);
      relax(fine, 14, 1.63);
      prepare(fine);
      grid = fine;
      postMessage({ type: 'ready', version, elapsed: Math.round(performance.now() - start) });
    } else if (grid && data.version === version) paths(data);
  } catch (e) {
    postMessage({ type: 'error', message: String(e.stack || e), version });
  }
};
