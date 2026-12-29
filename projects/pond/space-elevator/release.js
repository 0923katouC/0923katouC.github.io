import { T, Forge, v, group, random } from './earth/works.js';
import { smooth, T as duration } from './flight.mjs?v=20261229c';
// Dockside clamps withdraw away from the cabin. In the ground coordinates +Z is the approach gallery.
export function release(pad, texture) {
  const mounts = new Forge('Transport locks');
  const slides = [];
  for (let s of [-1, 1]) {
    mounts.box('iron', s * 21.236, 15.7, 24.527, 4.678, 5.21, 5.66);
    for (let y of [14.82, 16.84]) {
      mounts.cylinder('steel', s * 21.32, y, 23.08, 0.703, 4.7, 20, 0.703, 'metal', Math.PI / 2);
      mounts.cylinder('brass', s * 21.32, y, 20.85, 0.72, 0.42, 20, 0.72, 'metal', Math.PI / 2);
    }
    const f = new Forge('Hold down shackle');
    f.block('brass', 0, 0, 0, 3.11, 3.99, 0.94, 0.18);
    f.block('carbon', 0, 0, -0.516, 2.777, 3.31, 0.56, 0.124);
    f.box('steel', 0, 0, -0.824, 2.49, 2.416, 0.16);
    for (let j of [-1, 1]) {
      f.cylinder('zinc', 0, j * 1.012, 1.97, 0.517, 3.84, 16, 0.517, 'metal', Math.PI / 2);
      f.box('brass', j * 1.563, 0, -0.32, 0.27, 3.738, 0.93);
      f.box('ivory', j * 1.715, 0.056, -0.16, 0.093, 2.22, 0.24);
    }
    for (let i = 0; i < 6; i++) f.box('mid', 0, -1.167 + i * 0.46, -0.91, 1.938, 0.112, 0.109);
    let g = f.finish();
    g.position.set(s * 21.32, 15.81, 18.976);
    pad.add(g);
    slides.push(g);
  }
  pad.add(mounts.finish());
  const bellows = new Forge('Gallery collar');
  for (let s of [-1, 1]) {
    bellows.box('carbon', s * 5.652, 8.511, 0, 0.613, 10.829, 1.669);
    bellows.box('zinc', s * 5.146, 8.511, -0.521, 0.233, 10.325, 0.37);
    bellows.box('brass', s * 5.421, 8.511, -0.861, 0.101, 10.325, 0.091);
    for (let j = 0; j < 8; j++) bellows.box('steel', s * 5.723, 3.863 + j * 1.21, -0.94, 0.748, 0.641, 0.313);
  }
  bellows.box('mid', 0, 13.852, 0, 11.856, 1.647, 1.69);
  for (let i = -6; i <= 6; i++)
    bellows.box(i % 2 ? 'brass' : 'iron', i * 0.763, 13.906, -0.899, 0.601, 1.196, 0.131, 0, 0.0, -0.24);
  const collar = bellows.finish();
  collar.position.z = 17.389;
  pad.add(collar);
  const clouds = group(pad, 'Condensation');
  const steam = [];
  for (let i = 0; i < 104; i++) {
    const m = new T.SpriteMaterial({
      map: texture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      color: i % 4 === 0 ? 0xb1c8df : 0xf1f6f7,
      rotation: random() * 6.28,
    });
    const o = new T.Sprite(m);
    clouds.add(o);
    o.renderOrder = 6;
    const sx = i % 2 ? 1 : -1,
      sz = i % 4 < 2 ? 1 : -1;
    const p = v(sx * (15.5 + random() * 4.7), 4.064 + random() * 2, sz * (11 + random() * 6.22));
    const a = v(sx * (2 + random() * 9), 0.8 + random() * 7.41, sz * (random() * 6.7 + 0.1));
    const start = i < 12 ? -1.78 * random() : 0.29 + 1.51 * random();
    steam.push({ o, p, a, start, d: 0.7 + random() * 0.4, angle: m.rotation });
  }
  const status = [];
  const light = new T.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    color: 0x5ddfff,
    blending: T.AdditiveBlending,
  });
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      let a = new T.Sprite(light);
      a.position.set(i * 15.94, 4.171, j * 11.58);
      a.scale.set(26, 22, 1);
      clouds.add(a);
      status.push(a);
    }
  return {
    slides,
    collar,
    clouds,
    update(f, z) {
      const t = f.down ? duration - f.t : f.t,
        away = smooth(0, 1.03, t);
      for (let g of slides) g.position.z = 18.976 + 2.114 * away;
      collar.position.z = 17.389 + 1.416 * away;
      clouds.visible = t < 10.5;
      if (!clouds.visible) return;
      light.opacity = z.impulse * 0.94;
      for (const { o, p, a, start, d, angle } of steam) {
        let u = (f.down ? 6.6 - t : t) - start;
        o.visible = u >= 0 && u < 7.3;
        if (!o.visible) continue;
        const w = (6 + 10 * u) * d;
        o.material.opacity = (start < 0 ? 0.256 : 0.64) * smooth(0, 0.37, u) * (1 - smooth(1, 7.25, u));
        o.scale.set(w, w * (0.72 + d * 0.36), 1);
        o.material.rotation = angle + 0.135 * u;
        o.position.copy(p).addScaledVector(a, u ** 0.866);
        o.position.y += u * u * 0.813;
      }
    },
  };
}
