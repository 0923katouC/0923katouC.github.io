// Run with Node from any directory to regenerate both public telemetry tables.
import { writeFile } from 'node:fs/promises';
import {
  display,
  screen,
  state,
  phases,
  returnPhases,
  drives,
  PULSES,
  T,
} from '../projects/pond/space-elevator/flight.mjs';

for (const down of [false, true]) {
  const times = new Set(Array.from({ length: T + 1 }, (_, i) => i));
  // Densely sample the two terminals and all off-second events.
  for (let i = 1; i < 800; i++) times.add(down ? T - i / 100 : i / 100);
  for (const [t] of down ? returnPhases : phases) times.add(t);
  if (down) {
    for (let i = 0; i <= 1000; i++) times.add(i / 100);
    for (const [start, end] of PULSES) {
      times.add(start);
      times.add(end);
    }
  } else {
    // Resolve the handover between the electromagnetic guide and the jets.
    for (let i = 800; i <= 3000; i += 5) times.add(i / 100);
  }
  const lines = [
    '\ufeff飞行时间 [s],放映时间 [s],当前倍速,距地面站 [m],距海平面 [m],距方舟泊位 [m],沿缆速度 [m/s],沿缆加速度 [m/s²],支承加速度径向分量 [m/s²],支承加速度向东分量 [m/s²],乘员过载 [g],飞行阶段,喷流功率 [%],标称焰长 [m],供水比例 [%],损失中汽化占比 [%],迎风动压 [Pa],平均水膜存量 [相对量],平均冰层存量 [相对量]',
  ];
  for (const t of [...times].sort((a, b) => a - b)) {
    const q = state(t, down),
      s = display(t);
    const values = [q.h, q.alt, q.rem, q.v, q.a, q.radial, q.east, q.n].map((v) => v.toFixed(7));
    const z = drives(t, down, q);
    const extra = [
      100 * q.power,
      q.jetLength,
      100 * z.spray,
      100 * z.evaporated,
      z.pressure,
      z.stock.liquid,
      z.stock.ice,
    ].map((x) => x.toFixed(6));
    lines.push([t, s.toFixed(7), screen(s).rate.toFixed(7), ...values, q.phase[1], ...extra].join(','));
  }
  const name = down ? 'return' : 'flight';
  const path = new URL('../projects/pond/space-elevator/curves/' + name + '.csv', import.meta.url);
  await writeFile(path, lines.join('\n') + '\n');
}
