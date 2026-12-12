// Run against a local server with the same Playwright installation as the project checks.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const base = process.env.ODD_SITE_URL || 'http://127.0.0.1:8765';
const browser = await chromium.launch({ headless:true });
const errors = [];

async function openPage(width, height, scale, reduced = false) {
  const page = await browser.newPage({
    viewport:{width, height}, deviceScaleFactor:scale, isMobile:width < 641,
    hasTouch:width < 641, reducedMotion:reduced ? 'reduce' : 'no-preference',
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  await page.addInitScript(() => {
    window.enteredCards = [];
    document.addEventListener('animationstart', event => {
      if (event.animationName === 'card-in') window.enteredCards.push(event.target.pathname);
    });
  });
  return page;
}

async function checkNav(page) {
  const layout = await page.evaluate(() => {
    const nav = document.querySelector('.main-nav');
    const buttons = [...nav.querySelectorAll('a,button')].map(el => el.getBoundingClientRect()).filter(r => r.width);
    return {
      fits:document.documentElement.scrollWidth <= innerWidth && nav.scrollWidth <= nav.clientWidth &&
        buttons.every(b => b.left >= 0 && b.right <= innerWidth && b.top >= 0),
      visible:buttons.length,
      rows:new Set(buttons.slice(0,-1).map(b => b.top)).size,
      langVisible:!!document.querySelector('.lang-switch').offsetWidth,
    };
  });
  const width = page.viewportSize().width;
  assert.deepEqual(layout, {fits:true,visible:width <= 640 ? 5 : 6,rows:1,langVisible:true}, page.url() + ' ' + width);
}

async function checkFirstPaint() {
  const page = await openPage(1440,900,2);
  // Reproduce pagereveal firing before the deferred script arrives.
  let unblock;
  const lateScript = new Promise(resolve => { unblock = resolve; });
  await page.route('**/site-motion.js*', async route => { await lateScript; await route.continue(); });
  try {
    await page.goto(base + '/', {waitUntil:'commit'});
    await page.waitForFunction(() => window.enteredCards?.length === 4);
    assert.deepEqual(await page.evaluate(() => window.enteredCards), [
      '/photography.html','/academics.html','/writing.html','/projects.html',
    ]);
    assert.deepEqual(await page.locator('.entry-panel').evaluateAll(cards =>
      cards.map(c => [getComputedStyle(c).animationDuration,getComputedStyle(c).animationDelay])
    ), ['0s','0.04s','0.08s','0.12s'].map(delay => ['0.28s',delay]));
  } finally { unblock(); }
  await page.waitForLoadState('load');
  await page.waitForFunction(() => document.getAnimations().length === 0);
  assert.equal(await page.evaluate(() => window.enteredCards.length), 4);
  assert.match(await page.locator('.home-background img').evaluate(i => i.currentSrc), /homepage-bg-desktop/);
  const button = page.locator('.lang-switch');
  await button.hover();
  await page.mouse.down();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.lang-switch')).scale === '0.97');
  await button.evaluate(b => {
    window.press = [];
    const sample = () => window.press.push(b.getBoundingClientRect().height / b.offsetHeight);
    sample();
    b.addEventListener('click', () => { sample(); requestAnimationFrame(sample); }, {once:true});
  });
  await page.mouse.up();
  await page.waitForFunction(() => window.press.length === 3);
  assert.ok(await page.evaluate(() => window.press.every(value => value >= .969 && value <= 1.001)));
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  await page.locator('.lang-switch').click();
  for (const path of ['/photography.html','/writing.html','/projects.html','/']) {
    await page.locator('.main-nav a[href="' + path + '"]').click();
    await page.waitForURL(base + path);
    await page.waitForLoadState('load');
    await checkNav(page);
  }
  await page.goBack();
  await page.waitForFunction(() => document.body.classList.contains('motion-settled') ||
    document.documentElement.classList.contains('motion-settled'));
  await page.close();
  console.log('PASS first paint, press, language, cross-page navigation and history');
}

async function checkLandings(width, height, scale) {
  const page = await openPage(width,height,scale,true);
  let baseline;
  for (const path of ['/','/photography.html','/writing.html','/projects.html','/academics.html']) {
    await page.goto(base+path);
    await checkNav(page);
    if (path === '/') {
      const bg = await page.locator('.home-background img').evaluate(i => i.currentSrc);
      assert.match(bg, width < 641 ? /homepage-bg-portrait/ : /homepage-bg-desktop/);
      for (const w of [320,360,375,390,430,640,641,820,981,width]) {
        await page.setViewportSize({width:w,height});
        await checkNav(page);
        await page.locator('.lang-switch').click();
        assert.equal(await page.locator('html').getAttribute('lang'), 'en');
        await checkNav(page);
        await page.locator('.lang-switch').click();
      }
    } else if (path === '/academics.html') {
      assert.equal(await page.locator('#academic-black-hole').getAttribute('data-state'), 'still');
      assert.equal(await page.locator('#academic-black-hole').getAttribute('data-trace-peak-cache-bytes'), '0');
      assert.ok(await page.evaluate(() => !performance.getEntriesByType('resource').some(r => r.name.includes('/shaders/'))));
    } else {
      const geometry = await page.evaluate(() => ['h1','main .entry-index','main .entry-arrow'].map(s =>
        Math.round(document.querySelector(s).getBoundingClientRect().top)));
      baseline ??= geometry;
      assert.deepEqual(geometry, baseline, path);
      if (path === '/photography.html') {
        const urls = await page.evaluate(() => performance.getEntriesByType('resource')
          .filter(e => e.name.includes('photography-entries/')).map(e => e.name.split('/').pop()).sort());
        const sizes = width > 640 ? [4096,1920] : scale > 2 ? [3072,1200] : [2048,960];
        assert.deepEqual(urls, ['themes-strip-' + sizes[0] + '.webp','workbench-v3-' + sizes[1] + '.webp']);
      }
    }
    assert.deepEqual(await page.evaluate(() => window.enteredCards), []);
  }
  await page.close();
  console.log('PASS navigation, alignment, selected assets and reduced motion',width,scale);
}

// A per-frame preference read used to suppress Chromium's change event.
// Check with a real renderer so both the visible fallback and cache are covered.
async function checkMotionChanges() {
  const page = await openPage(390,844,3,true);
  await page.goto(base+'/academics.html');
  const canvas = page.locator('#academic-black-hole');
  for (let cycle = 0; cycle < 2; cycle++) {
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.waitForFunction(() => ['ready','fallback'].includes(document.querySelector('canvas').dataset.state));
    if (await canvas.getAttribute('data-state') === 'fallback') {
      console.log('SKIP live renderer toggles on a browser without graphics support');
      await page.close();
      return;
    }
    assert.ok(Number(await canvas.getAttribute('data-ray-cache-bytes')) > 0);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForSelector('.academic-cosmos-fallback #academic-black-hole[data-state="still"]', {state:'attached'});
    assert.equal(await canvas.getAttribute('data-ray-cache-bytes'), '0');
    assert.equal(await canvas.getAttribute('data-trace-peak-cache-bytes'), '0');
  }
  await page.close();
  console.log('PASS live renderer restarts and releases its cache twice');
}

try {
  await checkFirstPaint();
  await checkLandings(390,844,3);
  await checkLandings(360,760,2);
  await checkLandings(1440,900,2);
  await checkMotionChanges();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
