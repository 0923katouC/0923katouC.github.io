import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import {
  cast,
  story,
  pictures,
  tracks,
  puzzles,
  startState,
  clues,
  endingId,
} from '../projects/games/fog-letter/story.mjs';
import {
  canAdvance,
  current,
  next,
  inspect,
  solve,
  choose,
  restore,
  evidence,
  checkpoint,
  skipCommon,
} from '../projects/games/fog-letter/model.mjs';

const answers = {
  sound: [2, 0, 1],
  light: [1, 0, 0, 1],
  lin: [2, 3, 1, 0],
  shen: [3, 1, 0, 2],
  xu: [1, 0, 3, 2],
  lock: [4, 2, 6],
  order: [1, 2, 0],
  switchboard: [2, 0, 1],
};
const allScenes = new Set(['portrait', 'cover']),
  seenPuzzles = new Set(),
  endings = new Set();
for (const route of Object.keys(cast)) {
  for (const [trust, love] of [
    [true, true],
    [true, false],
    [false, null],
  ]) {
    test(route + ' • trust ' + trust + ' • confession ' + love, () => {
      let s = startState(),
        attempts = 0;
      while (attempts++ < 200) {
        assert.deepEqual(restore(JSON.parse(JSON.stringify(s))), s);
        const n = current(s);
        assert.ok(tracks[n.music] && pictures[n.art]);
        allScenes.add(n.art);
        assert.ok(evidence(s).every((id) => clues[id]));
        if (n.kind === 'end') break;
        if (n.kind === 'line' || n.kind === 'ticket') {
          if (n.kind === 'line') assert.ok(n.text && n.text.length < 90);
          assert.equal(canAdvance(s), true);
          s = next(s);
          continue;
        }
        assert.equal(next(s), s);
        if (n.kind === 'route') {
          assert.deepEqual(checkpoint('route'), s);
          assert.equal(choose(s, 'x'), s);
          s = choose(s, route);
        } else if (n.kind === 'choice') {
          assert.deepEqual(checkpoint(n.id, route), s);
          s = choose(s, n.id === 'trust' ? trust : love);
        } else if (n.kind === 'search') {
          assert.equal(inspect(s, 'invalid'), s);
          s = inspect(s, 'press');
          assert.equal(inspect(s, 'press'), s);
          s = inspect(s, 'stub');
          assert.equal(next(s), s);
          s = next(inspect(s, 'bell'));
        } else if (n.kind === 'puzzle') {
          seenPuzzles.add(n.id);
          const correct = answers[n.id];
          assert.equal(solve(s, []), s);
          assert.equal(solve(s, [99, ...correct.slice(1)]), s);
          s = solve(s, correct);
          assert.ok(s.solved);
          assert.deepEqual(restore(s), s);
          if (puzzles[n.id].clue) assert.ok(evidence(s).includes(puzzles[n.id].clue));
          s = next(s);
        } else assert.fail('unknown step ' + n.kind);
      }
      assert.equal(current(s).kind, 'end');
      assert.equal(next(s), s);
      assert.equal(s.at, story(s).length - 1);
      assert.equal(s.love, love);
      assert.equal(endingId(s), route + (love ? 'End' : 'Friend'));
      assert.ok(evidence(s).includes(route));
      endings.add(endingId(s));
    });
  }
}
test('every ending and every asset is accounted for', () => {
  assert.equal(endings.size, 6);
  assert.deepEqual(seenPuzzles, new Set(Object.keys(puzzles)));
  assert.deepEqual(allScenes, new Set(Object.keys(pictures)));
  const files = [
    ...[...allScenes, 'shelf'].map((id) => 'art/' + id + '.webp'),
    ...[...Object.keys(tracks), 'stamp', 'horn', 'bell'].map((id) => 'audio/' + id + '.mp3'),
    'fonts/brush.woff2',
    'fonts/song.woff2',
  ];
  for (const file of files)
    assert.ok(statSync(new URL('../projects/games/fog-letter/' + file, import.meta.url)).size > 1200, file);
});
test('each character has two full portraits and her own date scene before either ending', () => {
  const looks = new Set();
  for (const [id, person] of Object.entries(cast)) {
    assert.deepEqual(Object.keys(person.outfits), ['Full', 'Daily']);
    for (const [kind, look] of Object.entries(person.outfits)) {
      assert.ok(look.alt && look.note && look.quote);
      assert.ok(
        statSync(new URL('../projects/games/fog-letter/art/' + id + kind + '.webp', import.meta.url)).size >
          1200,
      );
      looks.add(look.quote);
    }
    for (const trust of [true, false]) {
      const pages = story({ ...startState(), route: id, trust, love: trust ? true : null });
      assert.ok(pages.findIndex((n) => n.art === id + 'Date') > pages.findIndex((n) => n.art === 'away'));
    }
  }
  assert.equal(looks.size, 6);
});

test('reject corrupt, impossible or incomplete saves', () => {
  for (const patch of [
    { at: 500 },
    { at: -1 },
    { at: 1.5 },
    { route: 'constructor' },
    { route: 'lin' },
    { trust: true },
    { love: true },
    { solved: true },
    { found: ['press'] },
    { found: ['press', 'press'] },
    { found: ['lin'] },
  ]) {
    assert.equal(restore({ ...startState(), ...patch }), null);
  }
  assert.equal(restore(null), null);
  assert.equal(restore({ ...checkpoint('route'), found: [] }), null);
});

test('read skip keeps the new partner and stops before any new dialogue', () => {
  assert.deepEqual(skipCommon(startState()), checkpoint('route'));
  for (const route of Object.keys(cast)) {
    const s = choose(checkpoint('trust', route), true);
    assert.equal(skipCommon(s), s);
    const pages = story(s);
    const start = pages.findIndex((n) => n.id === route) + 1;
    const target = skipCommon({ ...s, at: start });
    assert.equal(current(target).art, 'away');
    assert.equal(target.route, route);
    assert.deepEqual(restore(target), target);
    const love = checkpoint('love', route);
    assert.equal(skipCommon(love), love);
  }
});
