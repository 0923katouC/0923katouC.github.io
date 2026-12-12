const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../assets/js/site-motion.js'), 'utf8');
const styles = fs.readFileSync(path.join(__dirname, '../assets/css/site-motion.css'), 'utf8');

function createPage({ reduced = false, hidden = false, history = false, preSettled = false, intersection = true } = {}) {
  const events = { page:new Map(), window:new Map(), document:new Map() };
  const listen = scope => (name, callback) => events[scope].set(name, callback);
  const emit = (scope, name, event = {}) => events[scope].get(name)?.(event);
  const classes = () => {
    const names = new Set();
    return {
      add: name => names.add(name),
      remove: name => names.delete(name),
      replace: (from, to) => names.delete(from) && names.add(to),
      contains: name => names.has(name),
      list: () => [...names]
    };
  };
  let selector;
  const card = () => ({
    classList:classes(), focused:false,
    closest(query) { return query === selector ? this : null; },
    matches(query) { return query.includes(':focus-within') && this.focused; }
  });
  const first = card(), below = card();
  const page = {
    classList:classes(), addEventListener:listen('page'),
    querySelectorAll(query) { selector = query; return [first, below]; }
  };
  const document = {
    documentElement:{ classList:classes() },
    hidden, addEventListener:listen('document'),
    querySelector:query => query === 'body.ui-page' ? page : null
  };
  if (preSettled) document.documentElement.classList.add('motion-settled');
  let changeMotion, callback;
  const media = { matches:reduced, addEventListener(name, listener) { changeMotion = listener; } };
  const observed = new Set();
  class Observer {
    constructor(listener) { callback = listener; }
    observe(target) { observed.add(target); }
    unobserve(target) { observed.delete(target); }
    disconnect() { observed.clear(); }
  }
  const window = {
    matchMedia:() => media, addEventListener:listen('window'),
    performance:{ getEntriesByType:() => [{ type:history ? 'back_forward' : 'navigate' }] }
  };
  if (intersection) window.IntersectionObserver = Observer;
  vm.runInNewContext(source, { document, window, IntersectionObserver:Observer });
  const entry = (target, isIntersecting) => ({ target, isIntersecting, boundingClientRect:{bottom:1200} });
  return {
    first, below, selector, observed, emit, classes:page.classList,
    layout() { callback([entry(first, true), entry(below, false)]); },
    // Deliver queued entries even if unobserve() was called in the interim.
    show() { callback([entry(below, true)]); },
    reduced(value) { media.matches = value; changeMotion?.(); },
    visible(value) { document.hidden = !value; emit('document', 'visibilitychange'); },
  };
}

test('CSS starts the four cards at first paint and leaves headings and navigation still', () => {
  const p = createPage();
  assert.match(styles, /@keyframes card-in\s*\{\s*from\s*\{\s*opacity:\.32;\s*translate:0 10px;/);
  assert.match(styles, /animation:card-in 280ms/);
  for (const delay of [40,80,120]) assert.ok(styles.includes('--card-delay:' + delay + 'ms'));
  assert.doesNotMatch(p.selector, /home-intro|page-head|main-nav|lang-switch/);
  assert.ok(styles.includes(p.selector.slice('main '.length)));
  assert.deepEqual(p.first.classList.list(), []);
  p.layout();
  assert.deepEqual(p.first.classList.list(), [], 'a late script leaves an already visible card alone');
  assert.deepEqual([...p.observed], [p.below]);
});

test('a below-fold card enters only once, without another stagger', () => {
  const p = createPage();
  p.layout();
  assert.ok(p.below.classList.contains('motion-waiting'));
  p.show();
  assert.deepEqual(p.below.classList.list(), ['motion-scrolled']);
  assert.equal(p.observed.size, 0);
  p.layout();
  assert.deepEqual(p.below.classList.list(), ['motion-scrolled']);
});

test('leaving a tab settles visible cards but preserves unread ones', () => {
  const p = createPage();
  p.layout();
  p.visible(false);
  assert.ok(p.first.classList.contains('motion-settled'));
  assert.ok(p.observed.has(p.below));
  p.visible(true);
  assert.ok(!p.classes.contains('motion-paused'));
  p.show();
  assert.ok(p.below.classList.contains('motion-scrolled'));
});

test('an initially hidden tab or a switch before the first observer callback preserves the queue', () => {
  for (const hidden of [true, false]) {
    const p = createPage({ hidden });
    if (!hidden) p.visible(false);
    assert.ok(p.classes.contains('motion-paused'));
    p.layout();
    p.visible(true);
    assert.deepEqual(p.first.classList.list(), []);
    assert.ok(!p.classes.contains('motion-paused'));
    p.show();
    assert.ok(p.below.classList.contains('motion-scrolled'));
  }
});

test('focus and pointer presses settle the card even with a queued scroll callback', () => {
  for (const event of ['focusin', 'pointerdown']) {
    const p = createPage();
    p.layout();
    p.emit('page', event, { target:p.below });
    p.show();
    assert.deepEqual(p.below.classList.list(), ['motion-settled']);
    assert.equal(p.observed.size, 0);
    p.emit('page', 'click', { target:p.below, metaKey:true });
    assert.deepEqual(p.below.classList.list(), ['motion-settled']);
  }
  assert.match(styles, /:active[^{}]*\{\s*scale:\.97/);
  assert.doesNotMatch(source, /\.animate\(|preventDefault\(/);
});

test('focus already inside a card when the script loads takes priority over entry', () => {
  const p = createPage();
  p.below.focused = true;
  p.layout();
  assert.ok(p.below.classList.contains('motion-settled'));
  assert.equal(p.observed.size, 0);
});

test('reduced motion disables both current and future entrances without replay on preference changes', () => {
  const quiet = createPage({ reduced:true });
  assert.ok(quiet.classes.contains('motion-settled'));
  assert.equal(quiet.observed.size, 0);
  const p = createPage();
  p.layout();
  p.reduced(true);
  assert.equal(p.observed.size, 0);
  p.show();
  p.reduced(false);
  assert.ok(p.classes.contains('motion-settled'));
  assert.ok(!p.below.classList.contains('motion-scrolled'));
});

test('cached and freshly loaded history pages keep their content settled', () => {
  assert.match(styles, /html:not\(\.motion-settled\) body\.ui-page:not\(\.motion-settled\) > main/);
  const early = createPage({ preSettled:true });
  assert.equal(early.selector, undefined, 'an early history flag skips card setup entirely');
  assert.equal(early.observed.size, 0);
  const restored = createPage({ history:true });
  assert.ok(restored.classes.contains('motion-settled'));
  assert.equal(restored.observed.size, 0);
  const p = createPage();
  p.layout();
  p.emit('window', 'pagehide', { persisted:true });
  p.emit('window', 'pageshow', { persisted:true });
  p.visible(true);
  assert.ok(p.classes.contains('motion-settled'));
  assert.equal(p.observed.size, 0);
  p.show();
  assert.ok(!p.below.classList.contains('motion-scrolled'));
});

test('without intersection observation all cards use only the initial CSS animation', () => {
  const p = createPage({ intersection:false });
  assert.deepEqual(p.below.classList.list(), []);
  p.visible(false);
  p.visible(true);
  assert.ok(p.below.classList.contains('motion-settled'));
});
