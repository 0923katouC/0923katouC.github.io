// Optional WebGL check against a local site or a deployed Pages revision.
// The browser, downloads and profile are temporary. No fixtures are uploaded.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright'
);
const base = (process.env.ODD_SITE_URL || 'http://127.0.0.1:8765').replace(/\/$/, '') + '/projects/pond/';
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--enable-webgl', '--enable-unsafe-swiftshader'],
});
const errors = [];
const settle = (p) =>
  p.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  );
const waitForField = async (page) => {
  await page.waitForFunction(() => document.querySelector('#state')?.dataset.run !== 'pending');
  assert.equal(await page.locator('#fallback').isVisible(), false);
  assert.notEqual(await page.locator('#state').getAttribute('data-run'), 'error');
  await settle(page);
};
async function elevation(page) {
  await page.goto(base + 'space-elevator/');
  await page.locator('#viewport[data-ready=true]').waitFor();
  await page.locator('#loading').waitFor({ state: 'hidden' });
  const button = async (selector) => page.locator(selector).click();
  const phase = async (name) => {
    await button('#chapter');
    await page.locator('#steps button').filter({ hasText: name }).click();
    await page.waitForFunction((n) => document.querySelector('#phase').textContent === n, name);
    await settle(page);
  };
  await button('#viewBtn');
  await button('#views [data-id="planet"]');
  await settle(page);
  assert.equal(await page.locator('#viewName').textContent(), '行星发动机');
  const coastal = await page.evaluate(async () => {
    const { engine, T } = await import('./earth/works.js');
    const body = engine.getObjectByName('PLANETARY_ENGINE');
    const column = engine.getObjectByName('Exhaust envelope');
    let weather = 0;
    body.traverse((o) => {
      if (o.isInstancedMesh && o.material.customProgramCacheKey().includes('pe01-weather'))
        weather += o.count;
    });
    return {
      installations: engine.children.length,
      power: column.children[0].material.uniforms.power.value,
      size: new T.Box3().setFromObject(body, true).getSize(new T.Vector3()).y,
      layers: body.children.length,
      weather,
      position: body.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3()),
    };
  });
  assert.equal(coastal.installations, 1);
  assert.equal(coastal.power, 0.5);
  assert.equal(coastal.size, 11000);
  assert.equal(coastal.layers, 9);
  assert.ok(coastal.weather > 100);
  assert.ok(Math.abs(coastal.position - Math.hypot(17650, 8960)) < 1e-6);
  await page.keyboard.press('n');
  await settle(page);
  assert.equal(await page.locator('#viewName').textContent(), '行星喷口');
  assert.match(await page.locator('#liveCue').textContent(), /PE–01.*50%/);
  await page.keyboard.press('p');
  assert.equal(await page.locator('#viewName').textContent(), '行星发动机');
  await button('#follow');
  await phase('突破音障');
  assert.match(await page.locator('#position').textContent(), /2\.00 km/);
  assert.match(await page.locator('#liveCue').textContent(), /M 1\.00/);
  await phase('涡轮接力');
  assert.match(await page.locator('#position').textContent(), /1\.00 km/);
  assert.match(await page.locator('#accel').textContent(), /2\.97 g/);
  await phase('冲出云层');
  await phase('火箭推进');
  await phase('恒加速上行');
  assert.match(await page.locator('#accel').textContent(), /10\.00 g/);
  assert.match(await page.locator('#liveCue').textContent(), /100%/);
  await phase('引擎翻转');
  await page.keyboard.press('e');
  assert.equal(await page.locator('#viewName').textContent(), '动力舱');
  await page.keyboard.press('1');
  await phase('反推制动');
  await phase('接驳完成');
  await button('#inbound');
  assert.equal(await page.locator('#play').getAttribute('aria-label'), '离站');
  await phase('三次点推');
  // Sample the displayed bells, including a coast between each actual burn.
  // A short ray along each plume checks the occupied berth geometry.
  for (const [s, power] of [
    [3.1, 15],
    [3.55, 0],
    [4, 28],
    [4.48, 0],
    [4.9, 40],
    [5.3, 0],
    [6.2, 100],
  ]) {
    await page.locator('#progress').evaluate((slider, s) => {
      slider.value = s;
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }, s);
    await settle(page);
    const plume = await page.evaluate(async () => {
      const { root } = await import('./car/kit.js');
      const { asset } = await import('./ark/core.js');
      const { Vector3, Raycaster } = await import('./three.mjs');
      const jets = [],
        structure = [];
      root.traverseVisible((o) => {
        if (o.name.startsWith('Exhaust_')) jets.push(o);
      });
      asset.traverseVisible((o) => {
        if (o.isMesh) structure.push(o);
      });
      return jets.map((o) => {
        const point = o.getWorldPosition(new Vector3());
        const axis = new Vector3(0, -1, 0).transformDirection(o.matrixWorld);
        const ray = new Raycaster(point, axis, 0.01, o.scale.y);
        return { clear: axis.y > 0.999 && !ray.intersectObjects(structure, false).length, length: o.scale.y };
      });
    });
    assert.equal(plume.length, power ? 8 : 0);
    for (const { clear, length } of plume) {
      assert.ok(clear, 'A plume points at the station structure');
      const nominal = 54 * Math.sqrt(power / 100);
      assert.ok(Math.abs(length / nominal - 1) < 0.08);
    }
  }
  await phase('全功率下行');
  assert.match(await page.locator('#accel').textContent(), /-10\.00 g/);
  assert.match(await page.locator('#liveCue').textContent(), /100%/);
  await phase('冰层凝结');
  await page.keyboard.press('i');
  assert.equal(await page.locator('#viewName').textContent(), '冰盾下方');
  await page.keyboard.press('1');
  await phase('冰盾烧蚀');
  const inspectShield = async (s) => {
    await page.locator('#progress').evaluate((slider, s) => {
      slider.value = s;
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }, s);
    await settle(page);
    return page.evaluate(async () => {
      const { root } = await import('./car/kit.js');
      const film = root.getObjectByName('Wetted cooling grids');
      const drops = root.getObjectByName('Entrained coolant');
      const vapor = root.getObjectByName('Steam from the wetted face');
      const water = root.getObjectByName('Grid water supply');
      const u = film.material.uniforms;
      const data = u.coating.value.image.data;
      const ice = data.reduce((m, v, i) => (i % 4 === 1 ? m + v : m), 0);
      return {
        wet: film.visible,
        feeding: water.visible,
        mist: vapor.visible,
        moving: drops.visible,
        reach: u.reach.value,
        stress: u.stress.value,
        ice,
        shared: [water, drops, vapor].every((o) => o.material.uniforms.coating.value === u.coating.value),
        spokes: !!root.getObjectByName('Radial slurry streams'),
      };
    });
  };
  const cold = await inspectShield(480);
  const hot = await inspectShield(506);
  const dense = await inspectShield(520);
  for (const item of [cold, hot, dense]) assert.ok(item.wet && item.feeding && item.shared && !item.spokes);
  assert.ok(hot.mist && hot.moving && hot.ice < cold.ice);
  assert.ok(cold.reach > hot.reach && hot.reach > dense.reach && hot.stress < dense.stress);
  assert.match(await page.locator('#liveCue').textContent(), /动压/);
  const recovered = await inspectShield(540);
  assert.ok(!recovered.wet && !recovered.feeding && !recovered.mist && !recovered.moving);
  assert.match(await page.locator('#speed').textContent(), /^-/);
  await button('#real');
  await button('#cine');
  await phase('着陆完成');
  assert.match(await page.locator('#speed').textContent(), /^0\.00 m\/s/);
  await button('#openCurves');
  await page.locator('#svg path').first().waitFor();
  assert.equal(await page.locator('#trip').inputValue(), 'return');
  assert.equal(await page.locator('#svg path').count(), 5);
  await page.locator('#events').selectOption({ label: '大气再入' });
  assert.match(await page.locator('#jump').getAttribute('href'), /trip=return/);
  assert.match(await page.locator('#csv').getAttribute('href'), /return\.csv/);
}
async function wind(page) {
  await page.goto(base + 'wind-tunnel/');
  const click = async (s) => {
    await page.locator(s).click();
    await waitForField(page);
  };
  await waitForField(page);
  assert.equal(await page.locator('#viewport').getAttribute('data-solver'), 'classic');
  await click('button[data-solver=real]');
  assert.match(await page.locator('#gridInfo').textContent(), /^(8|12) cm/);
  await click('[data-view=top]');
  await click('#slice');
  assert.equal(await page.locator('#height').isVisible(), true);
  await click('[data-mode=smoke]');
  await click('#heat');
  for (const [key, value] of [
    ['yaw', 12],
    ['speed', 280],
    ['height', 0.35],
  ]) {
    await page.locator('#' + key).evaluate((el, v) => {
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
    await waitForField(page);
  }
  await click('#wing');
  await click('[data-wing=straight]');
  await click('#nextCar');
  assert.equal(await page.locator('#viewport').getAttribute('data-car'), 'f2005');
  assert.equal(await page.locator('#speed').inputValue(), '280');
  assert.equal(await page.locator('#yaw').inputValue(), '12');
  assert.equal(await page.locator('#slice').getAttribute('aria-pressed'), 'true');
  await click('[data-mode=points]');
  await click('[data-mode=car]');
  await click('[data-mode=lines]');
  await click('button[data-solver=classic]');
  assert.equal(await page.locator('#fieldTools').isVisible(), false);
}
try {
  for (const viewport of [
    { width: 1360, height: 840 },
    { width: 390, height: 844 },
  ]) {
    for (const check of [elevation, wind]) {
      const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
      page.setDefaultTimeout(90000);
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.url() + ' ' + r.status());
      });
      await check(page);
      assert.deepEqual(errors, []);
      console.log(check.name, viewport.width, 'OK');
      await page.close();
    }
  }
} finally {
  await browser.close();
}
