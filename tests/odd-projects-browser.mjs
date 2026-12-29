// Run in CI with an isolated Playwright installation. Never opens a desktop window.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const modulePath = process.env.PLAYWRIGHT_MODULE;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
const baseURL = process.env.ODD_SITE_URL || 'http://127.0.0.1:8765';
const artifactDir = new URL('../artifacts/odd-projects/', import.meta.url);
await mkdir(artifactDir, { recursive: true });

const viewports = [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'mobile', width: 390, height: 844 },
];
const pages = [
  { name: 'projects', path: '/projects.html', links: ['/projects/games/', '/projects/toys/', '/projects/ai/'], interact: switchDirectoryLanguage },
  { name: 'pond', path: '/projects/pond/', interact: switchDirectoryLanguage },
  { name: 'ai', path: '/projects/ai/', links: ['/projects/ai/reactor/', '/projects/ai/physics-paper-eval/', '/projects/ai/research-atlas/'], interact: switchDirectoryLanguage },
  { name: 'physics-paper-eval', path: '/projects/ai/physics-paper-eval/', interact: tryEvaluation },
  { name: 'research-atlas', path: '/projects/ai/research-atlas/', interact: browseAtlas },
  { name: 'games', path: '/projects/games/', links: ['rain-reel', 'night-train', 'quota-arcade', 'rooftop-reunion', 'fog-harbor', 'fog-letter', 'from-shenzhen'].map(name => `/projects/games/${name}/`), interact: switchDirectoryLanguage },
  { name: 'toys', path: '/projects/toys/', links: ['/projects/toys/3d-models/', '/projects/toys/rain-radio/', '/projects/toys/odd-inventions/'], interact: switchDirectoryLanguage },
  { name: '3d-models', path: '/projects/toys/3d-models/', links: ['planetary-engine', 'elevator-cabin', 'gabon-terminal', 'navigator', 'ark', 'counterweight'].map(name => `/projects/toys/${name}/`), interact: switchDirectoryLanguage },
  { name: 'from-shenzhen', path: '/projects/games/from-shenzhen/', interact: exploreShenzhen },
  { name: 'rooftop-reunion', path: '/projects/games/rooftop-reunion/', interact: exploreRooftop },
  { name: 'rain-reel', path: '/projects/games/rain-reel/', interact: investigate },
  { name: 'night-train', path: '/projects/games/night-train/', interact: dispatchTrain },
  { name: 'fog-letter', path: '/projects/games/fog-letter/', interact: readFogLetter },
  { name: 'fog-harbor', path: '/projects/games/fog-harbor/', interact: lightHarbor },
  { name: 'quota-arcade', path: '/projects/games/quota-arcade/', interact: playQuota },
  { name: 'rain-radio', path: '/projects/toys/rain-radio/', interact: tuneRadio },
  { name: 'odd-inventions', path: '/projects/toys/odd-inventions/', interact: makeInvention },
  { name: 'binary-waves', path: '/projects/pond/binary-waves/', interact: observeBinary },
];

async function readFogLetter(page) {
  await page.locator('#mute').click();
  await page.locator('#people').click();
  for (const id of ['lin', 'shen', 'xu']) {
    await page.locator('.profile [data-do="profile"][data-value="' + id + '"]').click();
    for (const outfit of ['Full', 'Daily']) {
      await page.locator('[data-do="dress"][data-value="' + outfit + '"]').click();
      const portrait = page.locator('.costume img');
      await portrait.evaluate(img => img.decode());
      assert.equal(await portrait.evaluate(img => new URL(img.src).pathname),
        '/projects/games/fog-letter/art/' + id + outfit + '.webp');
    }
  }
  await page.keyboard.press('Escape');
  await page.locator('#modal').waitFor({ state: 'hidden' });
  await page.locator('#start').click();
  assert.match(await page.locator('#sentence').innerText(), /一只猫/);
  await page.keyboard.press('Space');
  const secondLine = await page.locator('#sentence').innerText();
  assert.match(secondLine, /汽笛/);
  await page.reload();
  await page.locator('#continue').click();
  assert.equal(await page.locator('#sentence').innerText(), secondLine);
  await page.locator('[data-do="log"]').first().click();
  assert.match(await page.locator('#contents').innerText(), /一只猫/);
  await page.keyboard.press('Escape');
  await page.locator('#modal').waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.querySelector('#art')?.naturalWidth > 0);
}

async function lightHarbor(page) {
  const square = number => page.locator(`#chart [data-cell="${number}"]`);
  await square(1).waitFor();
  await page.locator('#mark-tool').click();
  await square(1).click();
  await page.reload();
  assert.equal(await square(1).locator('.cross').count(), 1);
  await page.locator('#hint').click();
  assert.match(await page.locator('#signal').innerText(), /B1.*×/);
  await page.locator('#undo').click();
  await page.locator('#lamp-tool').click();
  await square(1).focus();
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator(':focus').getAttribute('data-cell'), '5');
  await page.keyboard.press('Space');
  await square(1).click();
  assert.equal(await page.locator('#chart .clash').count(), 2);
  await page.locator('#restart').click();
  assert.equal(await page.locator('#chart .tower').count(), 0);
  await page.locator('#undo').click();
  assert.equal(await page.locator('#chart .clash').count(), 2);
  await page.locator('#restart').click();
  for (let i = 0; i < 4; i++) {
    await page.locator('#hint').click();
    await page.locator('#chart .hinted').click();
  }
  assert.equal(await page.locator('#next').isVisible(), true);
  await page.locator('#next').click();
  assert.equal(await page.locator('#chart-title').innerText(), '弯月湾');
  await page.locator('.lang-switch').click();
  assert.equal(await page.locator('#chart-title').innerText(), 'Crescent Bay');
  await page.locator('#open-atlas').click();
  assert.match(await page.locator('#atlas-count').innerText(), /1 of 8/);
  await page.locator('[data-chart="harbor-mouth"]').click();
  assert.equal(await page.locator('#next').isVisible(), true);
}

async function exploreShenzhen(page) {
  await page.locator('#loading').waitFor({state:'hidden'});
  assert.equal(await page.locator('#route button').count(), 7);
  assert.equal(await page.locator('#city').isVisible(), true, 'The 3D renderer started');
  await page.locator('#section').click();
  assert.equal(await page.locator('#map').getAttribute('data-mode'), 'section');
  await page.locator('#vista').click();
  assert.equal(await page.locator('#sights button').count(), 6);
  await page.locator('#all').click();
  await page.locator('#depart').click();
  await page.waitForFunction(() => Number(document.querySelector('#map').dataset.position) > 0);
  await page.locator('#play').click();
  await page.locator('#travel').fill('2200');
  assert.match(await page.locator('#where').innerText(), /梅林隧道/);
  await page.locator('#road').click();
  assert.equal(await page.locator('#map').getAttribute('data-transport'), 'road');
  assert.equal(await page.locator('#travel').inputValue(), '2200');
  await page.locator('#camera').click();
  assert.equal(await page.locator('#map').getAttribute('data-view'), 'cab');
  await page.locator('#travel').fill('40000');
  await page.locator('#inspect').click();
  assert.equal(await page.locator('#name').innerText(), '福田 CBD');
  await page.locator('#sights button').nth(1).click();
  assert.equal(new URL(page.url()).hash, '#5-2');
  assert.match(await page.locator('#caption').innerText(), /塔冠/);
  await page.keyboard.press('Escape');
  await page.locator('#all').click();
  assert.equal(await page.locator('#map').getAttribute('data-mode'), 'overview');
  for (const i of [2, 3, 4, 6, 7]) await page.keyboard.press(String(i));
  assert.equal(await page.locator('#progress').innerText(), '7 / 7');
  assert.match(await page.locator('#burden').innerText(), /强制上升/);
  await page.locator('#down').click();
  assert.match(await page.locator('#burden').innerText(), /化为牛马/);
  await page.locator('#whistle').click();
  assert.equal(await page.locator('#ending-title').innerText(), '双休');
  await page.locator('#close').click();
  await page.reload();
  assert.equal(await page.locator('#progress').innerText(), '7 / 7');
  assert.equal(await page.locator('#name').innerText(), '南山科技园');

  // Leave the guided line at the platform and board on foot.
  await page.locator('#depart').click();
  await page.locator('#play').click();
  await page.locator('#metro').click();
  await page.locator('#travel').fill('10000');
  await page.locator('#dismount').click();
  const field = page.locator('#explorer');
  assert.equal(await field.getAttribute('data-kind'), 'foot');
  assert.equal(await field.getAttribute('data-layer'), '2');
  assert.equal(await field.getAttribute('data-action'), 'board');
  await page.keyboard.press('e');
  assert.equal(await field.getAttribute('data-phase'), 'choose');
  await page.keyboard.press('5');
  assert.match(await page.locator('#train-go').innerText(), /福田 CBD/);
  await page.keyboard.press('Escape');
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(() => Number(document.querySelector('#explorer').dataset.d) > -7);
  } finally {
    await page.keyboard.up('w');
  }
  await page.keyboard.press('m');
  await page.locator('#return-atlas').click();
  await page.keyboard.press('7');
  await page.locator('#walk').click();
  await page.keyboard.down('Space');
  try {
    await page.waitForFunction(() => Number(document.querySelector('#explorer').dataset.y) > 1.6);
  } finally {
    await page.keyboard.up('Space');
  }
  assert.equal(await field.getAttribute('data-layer'), '7');
  await page.keyboard.press('m');
  await page.locator('#return-atlas').click();
  assert.equal(await page.locator('#map').getAttribute('data-mode'), 'overview');
}

async function exploreRooftop(page) {
  await page.locator('#world[data-ready="true"]').waitFor();
  assert.equal(await page.locator('#loading').isVisible(), false);
  const canvas = page.locator('#scene');
  const initial = await canvas.screenshot({timeout:30000});
  await page.locator('[data-view="roof"]').click();
  assert.equal(await page.locator('#world').getAttribute('data-view'), 'roof');
  await page.locator('.hotspot').filter({hasText:'秋千'}).click();
  assert.match(await page.locator('#place-no').innerText(), /秋千/);
  await page.locator('#place-action').click();
  assert.equal(await page.locator('#place-action').innerText(), '让秋千停下来');
  await page.locator('#place-action').click();
  await page.locator('[data-view="cinema"]').click();
  assert.equal(await page.locator('#world').getAttribute('data-view'), 'cinema');
  await page.locator('#place-action').click();
  assert.match(await page.locator('#place-action').innerText(), /放映中/);
  await page.locator('#light').click();
  assert.equal(await page.locator('#light').getAttribute('aria-pressed'), 'true');
  assert.ok(!initial.equals(await canvas.screenshot({timeout:30000})), 'Camera and lighting visibly change the scene');
  await page.locator('[data-view="plan"]').click();
  await canvas.press('ArrowRight');
  await canvas.press('Home');
  assert.equal(await page.locator('#world').getAttribute('data-view'), 'building');
  const size = await page.evaluate(() => ({h:innerHeight,doc:document.documentElement.scrollHeight,header:document.querySelector('.site-header').getBoundingClientRect().bottom,main:document.querySelector('main').getBoundingClientRect().top}));
  assert.ok(Math.abs(size.h-size.doc)<=1, 'The scene fills the window without page gaps');
  assert.ok(Math.abs(size.header-size.main)<=1, 'The scene starts directly under the navigation');
}

async function observeBinary(page) {
  const ready = () => page.locator('#time:not(:disabled)').waitFor();
  await ready();
  assert.equal(await page.locator('#play').getAttribute('aria-pressed'), 'false');
  const picture = id => page.locator('#' + id).evaluate(canvas => canvas.toDataURL());
  const originalField = await picture('field');
  await page.locator('#eccentric').click();
  await page.locator('#mass-ratio').press('Home');
  await ready();
  assert.equal(await page.locator('#eccentricity-value').innerText(), '0.65');
  assert.equal(await page.locator('#mass-ratio-value').innerText(), '0.10');
  assert.match(await page.locator('#masses').innerText(), /54.5.+5.5/);
  assert.notEqual(await picture('field'), originalField);
  // Reduced motion keeps the source time fixed while the camera changes.
  await page.locator('#face-on').click();
  const faceField = await picture('field');
  const faceOrbit = await picture('orbit');
  const faceSignal = await picture('signal');
  const clock = await page.locator('#clock').innerText();
  await page.locator('#inclination').press('End');
  assert.equal(await page.locator('#inclination-value').innerText(), '90°');
  assert.notEqual(await picture('field'), faceField, 'The wave sections turn with the observer');
  assert.notEqual(await picture('orbit'), faceOrbit, 'The orbit is projected onto the same sky');
  assert.notEqual(await picture('signal'), faceSignal);
  assert.equal(await page.locator('#clock').innerText(), clock, 'Changing the view preserves the source time');
  await page.locator('#face-on').click();
  assert.equal(await picture('orbit'), faceOrbit, 'Returning to the same view recovers the same projection');
  const canvas = page.locator('#field');
  await canvas.scrollIntoViewIfNeeded();
  const rect = await canvas.boundingBox();
  const dragX = rect.x + rect.width*0.3, dragY = rect.y + rect.height*0.5;
  await page.mouse.move(dragX,dragY);
  await page.mouse.down();
  await page.mouse.move(dragX+50,dragY,{steps:3});
  await page.mouse.up();
  const dragged = Number(await page.locator('#inclination').inputValue());
  assert.ok(dragged > 0 && dragged < 90, 'Dragging the scene updates the inclination control');
  assert.equal(await page.locator('#clock').innerText(), clock);
  await page.locator('#edge-on').click();
  assert.equal(await page.locator('#inclination-value').innerText(), '90°');
  await page.locator('#mass-ratio').press('End');
  await ready();
  await page.locator('#time').press('End');
  assert.match(await page.locator('#status').innerText(), /12 GM/);
  assert.match(await page.locator('#separation').innerText(), /^12.00 /);
  await page.locator('#restart').click();
  assert.match(await page.locator('#clock').innerText(), /^0.000 /);
  await page.locator('#play').click();
  await page.waitForFunction(() => Number(document.querySelector('#time').value) > 0);
  await page.locator('#play').click();
  assert.equal(await page.locator('#play').getAttribute('aria-pressed'), 'false');
  await page.locator('.lang-switch').click();
  assert.equal(await page.locator('h1').innerText(), 'Binary black hole waves');
  await page.locator('#methods summary').click();
  await page.locator('.equations').waitFor({state:'visible'});
}

async function checkLayout(page) {
  const layout = await page.evaluate(() => ({
    viewport: innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    brokenImages: [...document.images].filter(img => img.complete && img.naturalWidth === 0).map(img => img.src),
    overflowing: [...document.querySelectorAll('main *')].filter(element => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && (box.right > innerWidth + 2 || box.left < -2);
    }).slice(0, 12).map(element => `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}.${String(element.className).replaceAll(' ', '.')}`),
  }));
  assert.ok(Math.max(layout.document, layout.body) <= layout.viewport + 2, `Horizontal overflow: ${JSON.stringify(layout)}`);
  assert.deepEqual(layout.brokenImages, [], 'Images must load');
}

// Follow the live catalogue so new shelves and entries are checked automatically.
async function checkParentNavigation(browser, viewport) {
  const page = await browser.newPage({
    viewport: { width: viewport.width, height: viewport.height },
    reducedMotion: 'reduce',
  });
  const parentLink = page.locator('.site-header a.project-back');
  const geometry = () => parentLink.evaluate(link => {
    const { x, y, height } = link.getBoundingClientRect();
    const { borderRadius, fontSize, padding } = getComputedStyle(link);
    return { x, y, height, borderRadius, fontSize, padding };
  });
  const paths = selector => page.locator(selector).evaluateAll(links => links.map(link => link.pathname));
  try {
    await page.goto(baseURL + '/projects.html');
    // Exercise both language settings, including the different header wrap on a phone.
    if (viewport.name !== 'desktop') await page.locator('.lang-switch').click();
    const menu = await paths('.main-nav a');

    async function checkReturn(parentPath, parentTitle) {
      const path = new URL(page.url()).pathname;
      // Keep hover animation separate from the scroll-stability check.
      await page.mouse.move(10, 10);
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.project-back')).transform === 'none');
      await checkLayout(page);
      assert.deepEqual(await paths('.main-nav a'), menu, path + ' section menu');
      const initial = await geometry();
      const shell = await page.evaluate(() => {
        const header = document.querySelector('.site-header').getBoundingClientRect();
        const back = document.querySelector('.project-back').getBoundingClientRect();
        const main = document.querySelector('main').getBoundingClientRect();
        const heading = document.querySelector('main .page-head');
        return { headerTop:header.top, headerBottom:header.bottom, backTop:back.top, backBottom:back.bottom, mainTop:main.top,
          headingPadding:heading ? parseFloat(getComputedStyle(heading).paddingTop) : 0,
          overscroll:getComputedStyle(document.documentElement).overscrollBehaviorY };
      });
      assert.equal(shell.headerTop, 0, path + ' header stays at the viewport top');
      assert.ok(shell.backTop >= 0 && shell.backBottom <= shell.headerBottom, path + ' back link floats inside the fixed header');
      assert.ok(Math.abs(shell.mainTop - shell.headerBottom) <= 1, path + ' no reserved blank band above the page');
      assert.ok(shell.headingPadding <= 24, path + ' compact heading spacing');
      assert.equal(shell.overscroll, 'none', path + ' no exposed overscroll edges');
      await page.evaluate(() => window.scrollTo({top:document.documentElement.scrollHeight, behavior:'instant'}));
      assert.deepEqual(await geometry(), initial, path + ' parent link stays put at the bottom');
      await page.evaluate(() => window.scrollTo({top:0, behavior:'instant'}));
      await page.emulateMedia({ reducedMotion:'no-preference' });
      await page.mouse.move(10, 10);
      await page.mouse.wheel(0, -900);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.deepEqual(await geometry(), initial, path + ' wheel input cannot move the parent link');
      assert.equal(await page.locator('.site-header').evaluate(header => header.getBoundingClientRect().bottom), shell.headerBottom, path + ' header does not stretch');
      await page.emulateMedia({ reducedMotion:'reduce' });
      assert.equal(await parentLink.locator('.back-label').innerText(), parentTitle, path + ' parent name');
      assert.equal(await parentLink.getAttribute('href'), parentPath, path + ' parent route');
      await parentLink.click();
      await page.waitForURL(baseURL + parentPath);
    }

    const root = '/projects.html';
    await page.goto(baseURL + root);
    const rootTitle = await page.locator('h1').innerText();
    const shelves = await paths('main a.collection-card');
    assert.ok(shelves.length >= 3);
    const visited = new Set();
    async function visit(path, parent, parentTitle, directory = false) {
      assert.ok(!visited.has(path), 'Duplicate or cyclic catalogue entry: ' + path);
      visited.add(path);
      await page.goto(baseURL + path);
      const children = await paths('main a.play-card, main a.experiment-card');
      if (directory) assert.ok(children.length, 'No entries linked from ' + path);
      const title = children.length ? await page.locator('h1').innerText() : '';
      await checkReturn(parent, parentTitle);
      for (const child of children) await visit(child, path, title);
    }
    for (const shelf of shelves) await visit(shelf, root, rootTitle, true);
    if (viewport.name === 'desktop') {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(baseURL + '/projects/pond/orbits/');
      for (const destination of ['/projects/pond/', root]) {
        await parentLink.click();
        await page.waitForURL(baseURL + destination);
      }
    }
    console.log('PASS ' + viewport.name + ' parent navigation');
  } finally {
    await page.close();
  }
}

async function tryEvaluation(page) {
  const ab = page.locator('#ab');
  assert.equal(await ab.innerText(), '47.46%');
  await page.locator('.pair summary').click();
  assert.match(await page.locator('#pair-result').innerText(), /PRL\s+64\.37%/);
  await page.locator('input[name=S]').fill('82');
  assert.notEqual(await ab.innerText(), '47.46%');
  await page.locator('input[name=S]').fill('101');
  assert.ok(await page.locator('#invalid').isVisible());
  assert.ok(await ab.isHidden());
  await page.locator('#restore').click();
  assert.equal(await ab.innerText(), '47.46%');
  await page.selectOption('#category', 'astro-ph.HE');
  assert.equal(await page.locator('#ranking tr').count(), 9);
  await page.selectOption('#method', 'v22');
  await page.locator('.lang-switch').click();
  assert.equal(await page.locator('#method').inputValue(), 'v22');
  assert.equal(await page.locator('#category').inputValue(), 'astro-ph.HE');
  assert.equal(await page.locator('#restore').innerText(), 'Reset example');
}

async function browseAtlas(page) {
  const visiblePanel = page.locator('[role=tabpanel]:visible');
  for (const name of ['library', 'research', 'writing', 'explore']) {
    await page.locator('#show-' + name).click();
    assert.equal(await visiblePanel.getAttribute('id'), name);
    await checkLayout(page);
  }
  await page.locator('#show-explore').press('ArrowRight');
  assert.equal(await visiblePanel.getAttribute('id'), 'library');
  await page.locator('.lang-switch').click();
  assert.equal(await page.locator('[role=tab][aria-selected=true]').innerText(), 'Library');
}

async function switchDirectoryLanguage(page) {
  const originalViewport = page.viewportSize();
  const cards = page.locator('main a.play-card, main a.experiment-card');
  if (await cards.count()) {
    const entries = await cards.evaluateAll(links => links.map(link => ({
      published: Date.parse(link.querySelector('time').dateTime),
      visible: link.getBoundingClientRect().bottom <= innerHeight,
    })));
    for (const [i, entry] of entries.entries()) {
      assert.ok(Number.isFinite(entry.published), 'Each project has a publication time');
      if (i) assert.ok(entries[i - 1].published >= entry.published, 'Newest projects come first');
    }
    const minimum = originalViewport.width >= 1000 ? 6 : 4;
    assert.ok(entries.filter(row => row.visible).length >= Math.min(minimum, entries.length),
      'The first screen fits multiple rows of projects');
    const details = page.locator('.catalog-details input');
    const descriptions = cards.locator('.play-description:visible, .experiment-copy > p:visible');
    assert.equal(await descriptions.count(), 0);
    await details.check();
    assert.equal(await descriptions.count(), entries.length);
    await checkLayout(page);
    await details.uncheck();
  }
  const chineseHeading = await page.locator('h1').innerText();
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN');
  await page.locator('.lang-switch').click();
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  assert.notEqual(await page.locator('h1').innerText(), chineseHeading, 'The visible heading switches to English');
  await checkLayout(page);
  await page.setViewportSize({ width: 320, height: originalViewport.height });
  await checkLayout(page);
  await page.locator('.lang-switch').click();
  await page.waitForFunction(() => document.documentElement.lang === 'zh-CN');
  assert.equal(await page.locator('h1').innerText(), chineseHeading);
  await checkLayout(page);
  await page.setViewportSize(originalViewport);
  await checkLayout(page);
}

async function emitVisual(page, name, screenshot) {
  // Also expose compact public-page images through the Actions log so they can be
  // inspected without opening the user's browser or downloading an artifact UI.
  const source = `data:image/png;base64,${screenshot.toString('base64')}`;
  const encoded = await page.evaluate(async source => {
    const picture = new Image();
    picture.src = source;
    await picture.decode();
    let width = Math.min(900, picture.naturalWidth);
    const canvas = document.createElement('canvas');
    let data;
    do {
      canvas.width = width;
      canvas.height = Math.round(picture.naturalHeight * width / picture.naturalWidth);
      canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
      data = canvas.toDataURL('image/jpeg', .65).split(',')[1];
      width = Math.max(1, Math.floor(width * .8));
    } while (data.length > 90000 && width > 1);
    return data;
  }, source);
  assert.ok(encoded.length <= 90000, 'Keep all eight visual log previews below 800 KB');
  await writeFile(new URL(`${name}-preview.jpg`, artifactDir), Buffer.from(encoded, 'base64'));
  console.log(`ODD_VISUAL:${name}:${encoded}`);
}

async function investigate(page) {
  await page.locator('#start').click();
  await page.locator('#game').waitFor({ state: 'visible' });
  await page.locator('[data-location="desk"]').click();
  await page.locator('[data-inspect="e01"]').click();
  await page.locator('#modal').waitFor({ state: 'visible' });
  assert.match(await page.locator('#evidence-count').innerText(), /1\s*\/\s*12/);
  await page.locator('#close-modal').click();
  await page.locator('#notes').fill('浏览器验收：桌上的线索已收好。');
  await page.locator('[data-tab="evidence"]').click();
  await page.reload();
  await page.locator('#start').click();
  assert.match(await page.locator('#evidence-count').innerText(), /1\s*\/\s*12/);
  assert.equal(await page.locator('#notes').inputValue(), '浏览器验收：桌上的线索已收好。');
  for (const [location, clues] of Object.entries({ desk: ['e02', 'e03'], projection: ['e04', 'e05', 'e06'], tea: ['e07', 'e08', 'e09'], luggage: ['e10', 'e11'] })) {
    await page.locator(`[data-location="${location}"]`).click();
    for (const clue of clues) {
      await page.locator(`[data-inspect="${clue}"]`).click();
      await page.locator('#close-modal').click();
    }
  }
  assert.match(await page.locator('#evidence-count').innerText(), /11\s*\/\s*12/);
  async function deduce(id, first, second) {
    await page.locator('[data-tab="deduce"]').click();
    const form = page.locator(`form[data-deduction="${id}"]`);
    await form.locator('[name="first"]').selectOption(first);
    await form.locator('[name="second"]').selectOption(second);
    await form.getByRole('button', { name: '连接证据 →' }).click();
    await page.locator('#modal').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#modal-title').innerText(), '这两条线索对上了。');
    await page.locator('#close-modal').click();
  }
  await deduce('d01', 'e07', 'e08');
  await deduce('d02', 'e04', 'e11');
  await page.locator('[data-tab="people"]').click();
  await page.locator('[data-person="shen"][data-question="shen-open"]').click();
  await page.locator('#close-modal').click();
  assert.match(await page.locator('#evidence-count').innerText(), /12\s*\/\s*12/);
  await deduce('d03', 'e02', 'e12');
  await page.locator('[data-tab="accuse"]').click();
  await page.locator('#culprit').selectOption('shen');
  await page.locator('#method').selectOption('recording');
  await page.locator('#proof').selectOption('e12');
  await page.locator('#accusation-form button[type="submit"]').click();
  await page.locator('#modal').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#modal-title').innerText(), '雨停之前，故事有了结尾。');
  await page.locator('#close-modal').click();
  assert.match(await page.locator('#view').innerText(), /故事找回了结尾/);
}

async function playQuota(page) {
  assert.equal(await page.locator('#hand [data-card]').count(), 3, 'Three playable cards are dealt');
  await page.locator('#hand [data-card]').first().click();
  assert.match(await page.locator('#turn-label').innerText(), /第 2 \/ 12 回合/);
  await page.locator('#undo').click();
  assert.match(await page.locator('#turn-label').innerText(), /第 1 \/ 12 回合/);
  await page.keyboard.press('1');
  assert.match(await page.locator('#turn-label').innerText(), /第 2 \/ 12 回合/);
  await page.reload();
  assert.match(await page.locator('#turn-label').innerText(), /第 2 \/ 12 回合/);
  await page.locator('#help').click();
  await page.locator('#dialog').waitFor({ state: 'visible' });
  assert.match(await page.locator('#dialog-body').innerText(), /40–50/);
  await page.locator('#dialog-close').click();
  await page.locator('#new-game').click();
  await page.locator('#new-seed').fill('NIGHT-045');
  await page.locator('#new-mode').selectOption('cozy');
  await page.getByRole('button', { name: '开始新夜班', exact: true }).click();
  assert.match(await page.locator('#seed-label').innerText(), /NIGHT-045/);
  assert.match(await page.locator('#turn-label').innerText(), /第 1 \/ 12 回合/);
  assert.equal(await page.locator('#quota').innerText(), '100');
  // A fixed, human-playable route exercises the entire run without injecting state.
  for (const card of ['focus', 'sweep', 'polish', 'cool', 'burst', 'cool', 'focus', 'shield', 'sweep', 'cool', 'burst', 'cool']) {
    await page.locator(`#hand [data-card="${card}"]`).click();
  }
  await page.locator('#result').waitFor({ state: 'visible' });
  assert.match(await page.locator('#result').getAttribute('class'), /\bwin\b/);
  assert.equal(await page.locator('#quota').innerText(), '41');
  await page.locator('#result-undo').click();
  assert.match(await page.locator('#turn-label').innerText(), /第 12 \/ 12 回合/);
  await page.locator('#hand [data-card="cool"]').click();
  await page.locator('#result.win').waitFor({ state: 'visible' });
}

async function dispatchTrain(page) {
  assert.equal(await page.locator('#levels [data-level]').count(), 10, 'All ten lines are available');
  const tile = page.locator('#board [data-index][aria-disabled="false"]').first();
  await tile.focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#moves').innerText(), '01', 'Keyboard can rotate a track');
  await page.locator('#undo').click();
  assert.equal(await page.locator('#moves').innerText(), '00');
  await page.locator('#dispatch').click();
  await page.waitForFunction(() => !document.getElementById('dispatch').disabled);
  assert.equal(await page.locator('#win-panel').isVisible(), false, 'An unconnected line cannot win');
  for (let attempt = 0; attempt < 24; attempt++) {
    await page.locator('#hint').click();
    if ((await page.locator('#status').innerText()).includes('轨道已经连通')) break;
  }
  assert.match(await page.locator('#status').innerText(), /轨道已经连通/);
  await page.locator('#dispatch').click();
  await page.locator('#win-panel').waitFor({ state: 'visible' });
  assert.match(await page.locator('#completed-label').innerText(), /1 \/ 10/);
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('#win-panel').waitFor({ state: 'visible' });
  assert.match(await page.locator('#completed-label').innerText(), /1 \/ 10/);
  await page.locator('#reset').click();
  await page.locator('#confirm').waitFor({ state: 'visible' });
  await page.locator('#cancel-reset').click();
  assert.equal(await page.locator('#win-panel').isVisible(), true, 'Cancelling reset preserves completion');
  await page.locator('#next').click();
  assert.match(await page.locator('#line-number').innerText(), /LINE 02/);
  assert.equal(await page.locator('#win-panel').isVisible(), false);
  assert.equal(await page.locator('#moves').innerText(), '00');
}

async function tuneRadio(page) {
  assert.equal(await page.locator('#play').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.evaluate(() => window.__oddAudioContexts.length), 0, 'Opening the radio is silent');
  assert.equal(await page.locator('#stations [data-station]').count(), 8);
  const initialStation = await page.locator('#station-name').innerText();
  await page.locator('#next').click();
  assert.notEqual(await page.locator('#station-name').innerText(), initialStation);
  await page.locator('#tuner').focus();
  await page.keyboard.press('ArrowRight');
  const savedStation = await page.locator('#station-name').innerText();
  await page.locator('#favorite').click();
  assert.equal(await page.locator('#favorite').getAttribute('aria-pressed'), 'true');
  assert.match(await page.locator('#favorite-list').innerText(), new RegExp(savedStation));
  const firstBroadcast = await page.locator('#broadcast-text').innerText();
  await page.locator('#next-broadcast').click();
  assert.notEqual(await page.locator('#broadcast-text').innerText(), firstBroadcast);
  assert.equal(await page.evaluate(() => window.__oddAudioContexts.length), 0, 'Tuning and reading do not start audio');
  await page.locator('#sleep').selectOption('30');
  await page.locator('#play').click();
  await page.waitForFunction(() => document.getElementById('play').getAttribute('aria-pressed') === 'true');
  await page.waitForFunction(() => window.__oddAudioContexts.some(audio => audio.state === 'running'));
  await page.locator('#play').click();
  await page.waitForFunction(() => document.getElementById('play').getAttribute('aria-pressed') === 'false' && window.__oddAudioContexts.every(audio => audio.state !== 'running'));
  await page.locator('#play').click();
  await page.waitForFunction(() => document.getElementById('play').getAttribute('aria-pressed') === 'true');
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('#station-name').innerText(), savedStation);
  assert.equal(await page.locator('#favorite').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#play').getAttribute('aria-pressed'), 'false', 'Reload must never autoplay');
  assert.equal(await page.evaluate(() => window.__oddAudioContexts.length), 0);
}

async function makeInvention(page) {
  await page.locator('#blueprint svg').waitFor({ state: 'visible' });
  await page.locator('#problem').selectOption({ index: 1 });
  await page.locator('#material').selectOption({ index: 1 });
  await page.locator('#absurdity').focus();
  await page.keyboard.press('End');
  await page.locator('#custom-name').fill('午后 <灯> & 茶');
  await page.locator('.seed-details summary').click();
  await page.locator('#seed').fill('123456');
  await page.locator('#generate').click();
  assert.equal(await page.locator('#invention-title').innerText(), '午后 <灯> & 茶');
  assert.equal(await page.locator('#blueprint script').count(), 0);
  const title = await page.locator('#invention-title').innerText();
  const serial = await page.locator('#file-number').innerText();
  const blueprint = await page.locator('#blueprint').innerHTML();
  const sharedURL = page.url();
  assert.equal(new URL(sharedURL).searchParams.get('s'), '123456');
  await page.locator('#favorite').click();
  assert.equal(await page.locator('#favorites-list li').count(), 1);
  assert.equal(await page.locator('#favorite').isDisabled(), true);
  await page.locator('#remix').click();
  assert.notEqual(await page.locator('#file-number').innerText(), serial);
  await page.locator('[data-open-favorite]').first().click();
  assert.equal(await page.locator('#file-number').innerText(), serial);
  assert.equal(await page.locator('#blueprint').innerHTML(), blueprint, 'A saved invention restores exactly');
  const downloadEvent = page.waitForEvent('download');
  await page.locator('#download').click();
  const download = await downloadEvent;
  assert.match(download.suggestedFilename(), /^cmc-invention-.*\.svg$/);
  const exportPath = new URL(`invention-${page.viewportSize().width}.svg`, artifactDir).pathname;
  await download.saveAs(exportPath);
  assert.equal(await download.failure(), null);
  const svg = await readFile(exportPath, 'utf8');
  assert.match(svg, /<svg\b/);
  assert.match(svg, /&lt;灯&gt; &amp; 茶/);
  assert.doesNotMatch(svg, /<script\b/i);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(baseURL).origin });
  await page.locator('#share').click();
  await page.waitForFunction(() => document.getElementById('status').textContent.includes('分享链接已复制'));
  const copiedURL = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(copiedURL, sharedURL);
  await page.locator('#remix').click();
  await page.goto(copiedURL, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('#invention-title').innerText(), title);
  assert.equal(await page.locator('#blueprint').innerHTML(), blueprint, 'A shared seed reproduces the exact blueprint');
  assert.equal(await page.locator('#favorites-list li').count(), 1, 'Favorites survive reload');
}

const browser = await chromium.launch({ headless: true });
const results = [];
try {
  for (const viewport of [...viewports, { name: 'narrow', width: 320, height: 800 }]) {
    await checkParentNavigation(browser, viewport);
  }
  for (const viewport of viewports) {
    for (const spec of pages) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, reducedMotion: 'reduce', locale: 'zh-CN', acceptDownloads: true });
      if (spec.name === 'rain-radio') {
        // Observe real WebAudio state; no audio is created or resumed by the test itself.
        await context.addInitScript(() => {
          window.__oddAudioContexts = [];
          const NativeContext = window.AudioContext;
          if (NativeContext) window.AudioContext = new Proxy(NativeContext, {
            construct(target, args) {
              const audio = Reflect.construct(target, args);
              window.__oddAudioContexts.push(audio);
              return audio;
            },
          });
        });
      }
      const page = await context.newPage();
      // Headless Linux may render this full 3D scene in software.
      page.setDefaultTimeout(spec.name === 'from-shenzhen' ? 30000 : 10000);
      const errors = [];
      page.on('pageerror', error => errors.push(`JavaScript: ${error.message}`));
      page.on('console', message => {
        if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico')) errors.push(`Console: ${message.text()}`);
      });
      page.on('response', response => {
        const url = new URL(response.url());
        if (url.origin === new URL(baseURL).origin && response.status() >= 400 && url.pathname !== '/favicon.ico') errors.push(`HTTP ${response.status()}: ${url.pathname}`);
      });
      page.on('requestfailed', request => {
        if (request.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(`Request: ${request.url()} ${request.failure()?.errorText}`);
      });
      const name = `${viewport.name}-${spec.name}`;
      const visualPreview = ['night-train', 'quota-arcade', 'rain-radio', 'odd-inventions'].includes(spec.name);
      let visualEmitted = false;
      try {
        const response = await page.goto(`${baseURL}${spec.path}`, { waitUntil: 'networkidle' });
        assert.equal(response.status(), 200, `${spec.path} should load`);
        await page.locator('main').waitFor({ state: 'visible' });
        // The static map can paint before the asynchronous 3D scene on a
        // software GPU. Check readiness before capturing or starting a trip.
        if (spec.name === 'from-shenzhen') {
          await page.locator('#loading').waitFor({ state: 'hidden', timeout: 45000 });
          assert.equal(await page.locator('#city').isVisible(), true, 'Live WebGL map');
        }
        assert.ok((await page.locator('h1').innerText()).trim(), 'Page has a visible heading');
        await checkLayout(page);
        for (const path of spec.links || []) {
          const link = page.locator(`a[href="${path}"]`).first();
          assert.ok(await link.isVisible(), `Directory entry is visible: ${path}`);
        }
        const initialScreenshot = await page.screenshot({ path: new URL(`${name}-initial.png`, artifactDir).pathname, fullPage: true, animations: 'disabled' });
        if (visualPreview) { await emitVisual(page, name, initialScreenshot); visualEmitted = true; }
        if (spec.interact) await spec.interact(page);
        await page.waitForLoadState('networkidle');
        await checkLayout(page);
        assert.deepEqual(errors, [], 'No browser errors or missing resources');
        await page.screenshot({ path: new URL(`${name}-played.png`, artifactDir).pathname, fullPage: true, animations: 'disabled' });
        results.push({ name, status: 'passed', screenshots: [`${name}-initial.png`, `${name}-played.png`] });
        console.log(`PASS ${name}`);
      } catch (error) {
        results.push({ name, status: 'failed', error: error.stack || String(error), browserErrors: errors, screenshots: [`${name}-failed.png`] });
        console.error(`FAIL ${name}: ${error.message}`);
        try {
          const failureScreenshot = await page.screenshot({ path: new URL(`${name}-failed.png`, artifactDir).pathname, fullPage: true, animations: 'disabled' });
          if (visualPreview && !visualEmitted) await emitVisual(page, name, failureScreenshot);
        } catch (screenshotError) { console.error(`Screenshot failed for ${name}: ${screenshotError.message}`); }
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  await writeFile(new URL('results.json', artifactDir), `${JSON.stringify(results, null, 2)}\n`);
  const index = [
    '# Odd projects browser check',
    '',
    `Chromium, desktop 1440 × 1000 and mobile 390 × 844. ${results.filter(result => result.status === 'passed').length}/${results.length} checks passed.`,
    '',
    '| Page / viewport | Result | Screenshots |',
    '| --- | --- | --- |',
    ...results.map(result => `| ${result.name} | ${result.status} | ${result.screenshots.map(file => `[${file.endsWith('-initial.png') ? 'Initial' : file.endsWith('-played.png') ? 'After interaction' : 'Failure'}](${file})`).join(' · ')} |`),
    '',
    'See [results.json](results.json) for errors and [server.log](server.log) for resource requests.',
    '',
  ].join('\n');
  await writeFile(new URL('README.md', artifactDir), index);
}

const failed = results.filter(result => result.status === 'failed');
console.log(`${results.length - failed.length}/${results.length} desktop/mobile checks passed.`);
if (failed.length) process.exitCode = 1;
