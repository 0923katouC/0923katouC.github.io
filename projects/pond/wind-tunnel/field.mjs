// Read-only visual copy of a cell-centred velocity field. The staggered
// simulation and its full-precision pressure solve stay in the worker.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
export const centre = 1.45;
const angle = (yaw) => (yaw * Math.PI) / 180;
const trilinear = (a, i, w, p, x, y, z) => {
  const A = (1 - x) * (1 - z),
    B = x * (1 - z),
    C = (1 - x) * z,
    D = x * z;
  const left = A * a[i] + B * a[i + 4] + C * a[i + w] + D * a[i + w + 4];
  i += p;
  return left + y * (A * a[i] + B * a[i + 4] + C * a[i + w] + D * a[i + w + 4] - left);
};
export class VelocityField {
  constructor(data) {
    Object.assign(this, data);
    this.plane = this.nx * this.nz;
    this.dx = Math.cos(angle(data.yaw));
    this.dz = Math.sin(angle(data.yaw));
    this.end = this.origin + (this.nx - 1.5) * this.h;
    this.tmp = new Float64Array(4);
  }
  sample(x, y, z, out = this.tmp) {
    const { field, origin, nx, ny, nz, plane, h } = this;
    const X = Math.min(nx - 2.00001, (x - origin) / h - 0.5),
      Y = Math.max(1, y / h + 0.5),
      Z = z / h + nz * 0.5 - 0.5;
    if (X < 1 || Y >= ny - 2 || Z < 1 || Z >= nz - 2) {
      out[0] = this.dx;
      out[1] = 0;
      out[2] = this.dz;
      out[3] = y < 0 ? 1 : 0;
      return out;
    }
    const i = ((X | 0) + (Y | 0) * plane + (Z | 0) * nx) * 4;
    const u = X % 1,
      v = Y % 1,
      w = Z % 1;
    out[0] = (trilinear(field, i, nx * 4, plane * 4, u, v, w) - 128) / 48;
    out[1] = (trilinear(field, i + 1, nx * 4, plane * 4, u, v, w) - 128) / 48;
    out[2] = (trilinear(field, i + 2, nx * 4, plane * 4, u, v, w) - 128) / 48;
    const nearest = i + 4 * ((u >= 0.5 ? 1 : 0) + (v >= 0.5 ? plane : 0) + (w >= 0.5 ? nx : 0));
    out[3] = y < 0 ? 1 : field[nearest + 3] / 255;
    return out;
  }

  // Midpoint streamline integration. No forced positive x component:
  // separated streamlines can turn all the way back into the wake.
  trace(Y, Z, visit, start = -3.16) {
    let x = start,
      y = Y,
      z = Z + ((x - centre) * this.dz) / this.dx;
    let time = 0;
    for (let k = 0; k < 295; k++) {
      const v = this.sample(x, y, z);
      const speed = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
      if (v[3] || speed < 0.026 || time > 30) break;
      const ds = x < -1.95 ? 0.15 : this.h * 0.72;
      let dt = ds / speed;
      const q = this.sample(x + v[0] * dt * 0.5, y + v[1] * dt * 0.5, z + v[2] * dt * 0.5);
      const mid = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]);
      if (q[3] || mid < 0.02) break;
      dt = ds / mid;
      const X = x + q[0] * dt,
        H = y + q[1] * dt,
        L = z + q[2] * dt;
      if (this.sample(X, H, L)[3] || H < 0.0015 || X > this.end || Math.abs(L) > 3.85) break;
      if (visit(x, y, z, X, H, L, mid, time, time + dt, k) === false) break;
      x = X;
      y = H;
      z = L;
      time += dt;
    }
  }

  // Search for a real upstream filament near a clicked mesh point. Probe
  // selection never changes the velocity field or injects smoke into a solid.
  probe(target) {
    const [x, y, z] = target;
    let pick = { height: y, lateral: z - ((x - centre) * this.dz) / this.dx, error: Infinity };
    for (const [n, step] of [
      [4, 0.18],
      [3, 0.053],
      [2, 0.012],
    ]) {
      const origin = pick;
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++) {
          const height = clamp(origin.height + step * i, 0.05, 1.85);
          const lateral = clamp(origin.lateral + step * j, -2.2, 2.2);
          let error = Infinity;
          this.trace(height, lateral, (X, Y, Z) => {
            if (X > x + 0.65) return false;
            if (X > x - 0.65) error = Math.min(error, (x - X) ** 2 + (y - Y) ** 2 + (z - Z) ** 2);
          });
          if (error < pick.error) pick = { height, lateral, error };
        }
    }
    return pick;
  }
}
