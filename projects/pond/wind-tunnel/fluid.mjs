// Unsteady, low-Mach, incompressible flow. A staggered (MAC) grid stores
// the positive x,y,z faces of cell i at u[i],v[i],w[i]. Storage order x,z,y.
// Velocities are m/s, h is metres and dt is seconds of tunnel time.
// No procedural wake, prescribed vortices or downstream force are used here.
const abs = Math.abs;
function domain(nx, ny, nz, h, origin) {
  const plane = nx * nz,
    n = plane * ny;
  return { nx, ny, nz, h, plane, n, origin, solid: new Uint8Array(n) };
}
export function tunnelGrid(compact = false) {
  // Fixed physical box. One ghost layer on each boundary.
  const k = compact ? 2 : 3,
    h = 0.24 / k;
  return domain(48 * k + 2, 11 * k + 2, 22 * k + 2, h, -3.12 - h);
}

export function obstacleGrid(compact, meshes, voxelize) {
  const g = tunnelGrid(compact);
  const { nx, ny, nz, plane, h, origin } = g;
  // Rasterize the actual car (including the current wing angle) at double
  // resolution, then volume-average the occupancy for the coarser integrator.
  const fine = domain(2 * nx, 2 * ny - 2, 2 * nz, h / 2, origin);
  voxelize(fine, meshes);
  const a = fine.solid,
    w = fine.nx,
    p = fine.plane;
  for (let y = 1; y < ny - 1; y++)
    for (let z = 1; z < nz - 1; z++) {
      let j = (2 * y - 1) * p + 2 * z * w + 2,
        i = y * plane + z * nx + 1;
      for (let x = 1; x < nx - 1; x++, j += 2, i++) {
        const fraction =
          a[j] +
          a[j + 1] +
          a[j + w] +
          a[j + w + 1] +
          a[j + p] +
          a[j + p + 1] +
          a[j + p + w] +
          a[j + p + w + 1];
        g.solid[i] = fraction >= 3 ? 1 : 0;
      }
    }
  return g;
}

// Semi-Lagrangian backtrace. The time step limits each component of the
// displacement to one cell, so a trace cannot jump across a solid voxel.
function sample(q, i, stride, plane, x, y, z) {
  const dx = x >= 0 ? -1 : 1,
    dy = y >= 0 ? -plane : plane,
    dz = z >= 0 ? -stride : stride;
  const a = abs(x),
    b = abs(y),
    c = abs(z);
  let j = i + dy;
  const left = (1 - c) * ((1 - a) * q[i] + a * q[i + dx]) + c * ((1 - a) * q[i + dz] + a * q[i + dz + dx]);
  const right = (1 - c) * ((1 - a) * q[j] + a * q[j + dx]) + c * ((1 - a) * q[j + dz] + a * q[j + dz + dx]);
  return left + (right - left) * b;
}

export class Fluid {
  constructor(grid, rig = null) {
    Object.assign(this, grid);
    const { n, nx, ny, nz, plane, solid, h, origin } = grid;
    const field = () => new Float32Array(n);
    this.flux = new Float64Array(nx);
    this.openArea = new Uint32Array(nx);
    this.u = field();
    this.v = field();
    this.w = field();
    this.u1 = field();
    this.v1 = field();
    this.w1 = field();
    this.pressure = field();
    this.curl = [field(), field(), field(), field()];
    this.rhs = field();
    this.inv = field();
    this.mx = new Uint8Array(n);
    this.my = new Uint8Array(n);
    this.mz = new Uint8Array(n);
    this.solids = 0;
    this.time = 0;
    this.stepCount = 0;
    this.wall = [];
    // Positive faces open between two air cells. Pressure is fixed to
    // zero at the downstream outlet. Inlet, sides, floor and ceiling have
    // prescribed normal velocity and do not take pressure corrections.
    for (let y = 1; y < ny - 1; y++)
      for (let z = 1; z < nz - 1; z++) {
        let i = y * plane + z * nx + 1;
        for (let x = 1; x < nx - 1; x++, i++) {
          if (solid[i]) {
            this.solids++;
            continue;
          }
          this.mx[i] = 1 - solid[i + 1];
          this.openArea[x] += this.mx[i];
          this.my[i] = y < ny - 2 ? 1 - solid[i + plane] : 0;
          this.mz[i] = z < nz - 2 ? 1 - solid[i + nx] : 0;
          const open =
            this.mx[i] + this.my[i] + this.mz[i] + this.mx[i - 1] + this.my[i - plane] + this.mz[i - nx];
          this.inv[i] = open ? 1 / open : 0;
          // Tangential wall shear is imposed only on adjacent fluid faces.
          // Moving belt runs along x. Local rolling velocity is omega cross r.
          const sx = solid[i - 1] + solid[i + 1],
            sy = solid[i - plane] + solid[i + plane],
            sz = solid[i - nx] + solid[i + nx];
          if (!sx && !sy && !sz && y > 1) continue;
          let vx = 0,
            vy = 0;
          const X = origin + (x + 0.5) * h,
            Y = (y - 0.5) * h,
            Z = (z + 0.5 - nz / 2) * h;
          if (rig && sx + sy + sz > 0)
            for (let k = 0; k < 2; k++) {
              const r = rig.radius[k],
                dx = X - k * rig.base;
              if (
                abs(abs(Z) - rig.track[k]) < rig.tyres[k] * 0.5 + 1.1 * h &&
                Math.hypot(dx, Y - r) < r + 1.21 * h
              ) {
                vx = 1 - Y / r;
                vy = dx / r;
              }
            }
          const road = y === 1 ? 1 : 0;
          this.wall.push(i, sy + sz + road, sx + sz, sx + sy + road, (sy + sz) * vx + road, (sx + sz) * vy);
        }
      }
    this.wall = Float32Array.from(this.wall);
  }

  setInlet(speed, yaw) {
    if (speed === this.speed && yaw === this.yaw) return;
    const angle = (yaw * Math.PI) / 180,
      U = speed / 3.6;
    this.speed = speed;
    this.yaw = yaw;
    this.inlet = U;
    this.xWind = U * Math.cos(angle);
    this.zWind = U * Math.sin(angle);
    this.pressure.fill(0);
    // Reset the tunnel after an operator changes its boundary conditions.
    // Flow is then projected and spun up at the selected wind speed.
    for (let i = 0; i < this.n; i++) {
      this.u[i] = this.mx[i] * this.xWind;
      this.w[i] = this.mz[i] * this.zWind;
      this.v[i] = 0;
    }
    this.time = 0;
    this.stepCount = 0;
    this.boundaries();
    this.project(62);
    // This impulse only enforces the newly inserted solid. Carrying it
    // over as a warm start would apply it again on the first time step.
    this.pressure.fill(0);
    this.boundaries();
  }

  boundaries() {
    const { nx, ny, nz, plane, u, v, w, xWind, zWind } = this;
    for (let y = 1; y < ny - 1; y++) {
      const base = y * plane;
      for (let z = 1; z < nz - 1; z++) {
        const a = base + z * nx,
          b = a + nx - 1;
        u[a] = xWind;
        v[a] = 0;
        w[a] = zWind;
        u[b] = u[b - 1];
        v[b] = v[b - 1];
        w[b] = w[b - 1];
      }
      for (let x = 0; x < nx; x++) {
        const a = base + x,
          b = a + plane - nx;
        u[a] = u[b] = xWind;
        v[a] = v[b] = 0;
        w[a] = w[b - nx] = w[b] = zWind;
      }
    }
    for (let i = 0; i < plane; i++) {
      const j = i + (ny - 1) * plane;
      // No penetration. The belt shear is applied in diffuseWalls.
      u[i] = u[i + plane];
      w[i] = w[i + plane];
      v[i] = 0;
      u[j] = u[j - plane];
      w[j] = w[j - plane];
      v[j] = v[j - plane] = 0;
    }
  }

  advect(dt) {
    const { nx, ny, nz, plane: p, u, v, w, u1, v1, w1, mx, my, mz, h } = this;
    const c = dt / h,
      q = c * 0.25;
    for (let y = 1; y < ny - 1; y++)
      for (let z = 1; z < nz - 1; z++) {
        const end = y * p + z * nx + nx - 1;
        for (let i = end - nx + 2; i < end; i++) {
          // Interpolate the transverse components to each face before tracing.
          if (mx[i]) {
            const b = (v[i] + v[i + 1] + v[i - p] + v[i + 1 - p]) * q;
            const a = (w[i] + w[i + 1] + w[i - nx] + w[i + 1 - nx]) * q;
            u1[i] = sample(u, i, nx, p, u[i] * c, b, a);
          }
          if (my[i]) {
            const b = (u[i] + u[i + p] + u[i - 1] + u[i + p - 1]) * q;
            const a = (w[i] + w[i + p] + w[i - nx] + w[i + p - nx]) * q;
            v1[i] = sample(v, i, nx, p, b, v[i] * c, a);
          }
          if (mz[i]) {
            const b = (u[i] + u[i + nx] + u[i - 1] + u[i + nx - 1]) * q;
            const a = (v[i] + v[i + nx] + v[i - p] + v[i + nx - p]) * q;
            w1[i] = sample(w, i, nx, p, b, a, w[i] * c);
          }
        }
      }
    this.u = u1;
    this.v = v1;
    this.w = w1;
    this.u1 = u;
    this.v1 = v;
    this.w1 = w;
  }

  diffuseWalls(dt) {
    // Coarse eddy viscosity (m²/s) represents unresolved mixing. The
    // explicit Laplacian weight stays below the 3D stability limit 1/6.
    const { nx, ny, nz, plane: p, h, wall, mx, my, mz, xWind } = this;
    const mu = Math.min(0.12, ((1.5e-5 + 0.024) * dt) / (h * h));
    for (const [q, prev, mask] of [
      [this.u, this.u1, mx],
      [this.v, this.v1, my],
      [this.w, this.w1, mz],
    ]) {
      for (let y = 1; y < ny - 1; y++)
        for (let z = 1; z < nz - 1; z++) {
          const end = y * p + z * nx + nx - 1;
          for (let i = end - nx + 2; i < end; i++) {
            if (mask[i])
              q[i] =
                (1 - 6 * mu) * q[i] +
                mu * (prev[i - 1] + prev[i + 1] + prev[i - p] + prev[i + p] + prev[i - nx] + prev[i + nx]);
          }
        }
    }
    const { u, v, w } = this;
    // An unresolved boundary layer exchanges tangential momentum with the
    // adjacent wall. The rate scales with time step, grid size and wind.
    const slip = Math.min(0.18, dt * ((2 * 0.024) / (h * h) + (0.2 * this.inlet) / h));
    for (let k = 0; k < wall.length; k += 6) {
      const i = wall[k];
      if (mx[i]) u[i] += slip * (wall[k + 4] * xWind - wall[k + 1] * u[i]);
      if (my[i]) v[i] += slip * (wall[k + 5] * xWind - wall[k + 2] * v[i]);
      if (mz[i]) w[i] -= slip * wall[k + 3] * w[i];
    }
    for (let y = 1; y < ny - 1; y++)
      for (let z = 1; z < nz - 1; z++) {
        const i = y * p + z * nx + nx - 2;
        u[i] = u[i - 1];
      }
  }

  // Vorticity confinement restores part of the rotation lost to interpolation.
  // Compute h*curl(v) at cell centres, then distribute N cross curl(v) back
  // to the open faces. N is the unit gradient of the vorticity magnitude.
  // Skip boundary cells and weak rotation; a uniform inlet gets no forcing.
  confine(dt) {
    const { nx, ny, nz, plane: p, u, v, w, inv } = this;
    const [cx, cy, cz, mag] = this.curl;
    const min = 0.024 * this.inlet;
    for (let y = 2; y < ny - 2; y++)
      for (let z = 2; z < nz - 2; z++) {
        const end = y * p + z * nx + nx - 2;
        for (let i = end - nx + 4; i < end; i++) {
          if (inv[i] > 0.17 || !inv[i]) continue;
          const x =
            (w[i + p] +
              w[i + p - nx] -
              w[i - p] -
              w[i - p - nx] -
              v[i + nx] -
              v[i + nx - p] +
              v[i - nx] +
              v[i - nx - p]) *
            0.25;
          const b =
            (u[i + nx] +
              u[i + nx - 1] -
              u[i - nx] -
              u[i - nx - 1] -
              w[i + 1] -
              w[i + 1 - nx] +
              w[i - 1] +
              w[i - 1 - nx]) *
            0.25;
          const c =
            (v[i + 1] +
              v[i + 1 - p] -
              v[i - 1] -
              v[i - 1 - p] -
              u[i + p] -
              u[i + p - 1] +
              u[i - p] +
              u[i - p - 1]) *
            0.25;
          cx[i] = x;
          cy[i] = b;
          cz[i] = c;
          mag[i] = Math.sqrt(x * x + b * b + c * c);
        }
      }
    const gain = (0.5 * 0.085 * dt * this.inlet) / this.h;
    for (let y = 2; y < ny - 2; y++)
      for (let z = 2; z < nz - 2; z++) {
        const end = y * p + z * nx + nx - 2;
        for (let i = end - nx + 4; i < end; i++) {
          if (mag[i] < min) continue;
          const x = mag[i + 1] - mag[i - 1],
            b = mag[i + p] - mag[i - p],
            c = mag[i + nx] - mag[i - nx];
          const scale = gain / Math.sqrt(x * x + b * b + c * c + min * min);
          const fx = scale * (b * cz[i] - c * cy[i]),
            fy = scale * (c * cx[i] - x * cz[i]),
            fz = scale * (x * cy[i] - b * cx[i]);
          u[i] += fx;
          u[i - 1] += fx;
          v[i] += fy;
          v[i - p] += fy;
          w[i] += fz;
          w[i - nx] += fz;
        }
      }
  }

  // The prescribed side inflows cancel across each x slab. All open
  // cross-sections must therefore carry the inlet volume flux. Local
  // pressure iterations are slow to remove this long-wavelength mode.
  // Project it separately: the least-squares correction is a uniform
  // pressure gradient on all *open* x faces of each cross-section.
  balanceFlux() {
    const { nx, ny, nz, plane, u, mx, flux, openArea } = this;
    const target = (ny - 2) * (nz - 2) * this.xWind;
    let largest = 0;
    flux.fill(0);
    for (let y = 1; y < ny - 1; y++)
      for (let z = 1; z < nz - 1; z++) {
        const base = y * plane + z * nx;
        for (let x = 1; x < nx - 1; x++) flux[x] += u[base + x];
      }
    for (let x = 1; x < nx - 1; x++) flux[x] = (target - flux[x]) / (openArea[x] || 1);
    for (let y = 1; y < ny - 1; y++)
      for (let z = 1; z < nz - 1; z++) {
        const base = y * plane + z * nx;
        for (let x = 1; x < nx - 1; x++) {
          const i = base + x;
          u[i] += mx[i] * flux[x];
          largest = Math.max(largest, abs(u[i]));
        }
      }
    return largest;
  }

  project(iterations) {
    this.balanceFlux();
    const { u, v, w, mx, my, mz, pressure: a, rhs, inv, nx, ny, nz, plane: p } = this;
    for (let y = 1; y < ny - 1; y++)
      for (let z = 1; z < nz - 1; z++) {
        const end = y * p + z * nx + nx - 1;
        for (let i = end - nx + 2; i < end; i++) {
          rhs[i] = u[i - 1] - u[i] + (v[i - p] - v[i]) + (w[i - nx] - w[i]);
          a[i] *= 0.82;
        }
      }
    // SOR on the face-flux Poisson equation. Solid/Neumann neighbours are
    // omitted from the diagonal. Their unused storage remains exactly zero.
    // The pressure variable is scaled by dt/(rho*h), in units of velocity.
    // Red-black order removes the inner loop's serial dependency. Finish
    // with a lightly damped pair of sweeps to suppress checkerboard error.
    for (let pass = 0; pass < iterations * 2; pass++) {
      const omega = pass >= iterations * 2 - 2 ? 0.86 : iterations > 20 ? 1.83 : 1.67;
      for (let y = 1; y < ny - 1; y++)
        for (let z = 1; z < nz - 1; z++) {
          const end = y * p + z * nx + nx - 1;
          for (let i = end - nx + 2 + ((z + y + pass) & 1); i < end; i += 2) {
            const sum = a[i - 1] + a[i + 1] + a[i - p] + a[i + p] + a[i - nx] + a[i + nx] + rhs[i];
            a[i] += omega * (sum * inv[i] - a[i]);
          }
        }
    }
    let peak = this.inlet;
    for (let y = 1; y < ny - 1; y++)
      for (let z = 1; z < nz - 1; z++) {
        const end = y * p + z * nx + nx - 1;
        for (let i = end - nx + 2; i < end; i++) {
          u[i] += mx[i] * (a[i] - a[i + 1]);
          v[i] += my[i] * (a[i] - a[i + p]);
          w[i] += mz[i] * (a[i] - a[i + nx]);
          peak = Math.max(peak, abs(u[i]), abs(v[i]), abs(w[i]));
        }
      }
    this.peak = Math.max(peak, this.balanceFlux());
  }

  step() {
    if (!this.inlet) return 0;
    const dt = (0.96 * this.h) / Math.max(this.peak, 1.3 * this.inlet);
    this.advect(dt);
    this.diffuseWalls(dt);
    this.boundaries();
    this.confine(dt);
    this.project(this.stepCount < 4 ? 15 : 9);
    this.boundaries();
    this.stepCount++;
    this.time += dt;
    return dt;
  }

  // Dimensionless RMS of the divergence, scaled by h/U.
  residual() {
    const { u, v, w, inv, nx, ny, nz, plane: p } = this;
    let sum = 0,
      count = 0;
    for (let y = 1; y < ny - 1; y++)
      for (let z = 1; z < nz - 1; z++) {
        const end = y * p + z * nx + nx - 1;
        for (let i = end - nx + 2; i < end; i++) {
          if (!inv[i]) continue;
          const div = u[i] - u[i - 1] + v[i] - v[i - p] + w[i] - w[i - nx];
          sum += div * div;
          count++;
        }
      }
    return Math.sqrt(sum / Math.max(1, count)) / (this.inlet || 1);
  }

  snapshot(buffer) {
    // Quantize only the visual copy. The integrator never reads it back.
    const { n, u, v, w, solid, nx, ny, nz, plane, origin, h, inlet } = this;
    const bytes = buffer?.byteLength === 4 * n ? new Uint8ClampedArray(buffer) : new Uint8ClampedArray(n * 4);
    const k = 24 / (inlet || 1);
    for (let i = plane; i < n - plane; i++) {
      bytes[4 * i] = 128 + k * (u[i] + u[i - 1]);
      bytes[4 * i + 1] = 128 + k * (v[i] + v[i - plane]);
      bytes[4 * i + 2] = 128 + k * (w[i] + w[i - nx]);
      bytes[4 * i + 3] = solid[i] ? 255 : 0;
    }
    return {
      nx,
      ny,
      nz,
      h,
      origin,
      field: bytes,
      time: this.time,
      steps: this.stepCount,
      solids: this.solids,
      peak: this.peak,
    };
  }
}

// The page grants work in small batches. No free-running timer survives a
// pause, a hidden tab or a model switch. A single old buffer is recycled.
export function startFluid(data, voxelize) {
  const { compact, version, shape } = data;
  const fluid = new Fluid(obstacleGrid(compact, data.meshes, voxelize), shape.rig);
  const advance = ({ speed, yaw, distance, buffer, request }) => {
    const reset = fluid.speed !== speed || fluid.yaw !== yaw;
    fluid.setInlet(speed, yaw);
    const start = performance.now();
    const before = fluid.time;
    let n = 0;
    if (speed > 0) {
      const desired = reset ? 0.91 : distance;
      do {
        fluid.step();
        n++;
      } while (
        (fluid.time - before) * fluid.inlet < desired &&
        n < (reset ? 30 : 4) &&
        performance.now() - start < (reset ? 760 : 52)
      );
    }
    const snapshot = fluid.snapshot(buffer);
    snapshot.advanced = (fluid.time - before) * fluid.inlet;
    postMessage({ type: 'field', version, request, speed, yaw, reset, ...snapshot }, [snapshot.field.buffer]);
  };
  self.onmessage = ({ data: next }) => {
    if (next.version !== version || next.type !== 'advance') return;
    try {
      advance(next);
    } catch (e) {
      postMessage({ type: 'error', message: String(e.stack || e), version });
    }
  };
  advance(data);
}
