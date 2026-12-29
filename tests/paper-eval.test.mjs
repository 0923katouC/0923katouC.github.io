import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimate } from '../projects/ai/physics-paper-eval/estimate.mjs';
import { fields, groups } from '../projects/ai/physics-paper-eval/calibration.mjs';

const ratings = Array(7).fill(80);
test('The score-only preview reproduces the v2.3.0 gr-qc example', () => {
  const { q, ab, ranked, outside } = estimate('gr-qc', ratings);
  assert.equal(q, 80);
  assert.equal(outside, false);
  assert.ok(Math.abs(ab - 0.47459534242010354) < 1e-12);
  const { PRL, PRD } = Object.fromEntries(ranked);
  assert.equal((PRD * 100).toFixed(2), '26.27');
  assert.equal((PRL / (PRL + PRD) * 100).toFixed(2), '64.37');
  assert.notEqual(estimate('gr-qc', ratings, 'v22').ab, ab);
});

test('Each category distributes both group probabilities across its own candidate journals', () => {
  assert.equal(Object.keys(fields).length, 26);
  assert.equal(new Set(Object.values(fields)).size, 12);
  const journals = new Set();
  for (const category of Object.keys(fields)) {
    for (const method of ['scores', 'v22']) {
      const { ranked, ab } = estimate(category, [82, 69, 83, 64, 73, 85, 90], method);
      assert.ok(ranked.length >= 2 && ranked.length <= 9);
      let total = 0, mass = 0;
      for (const [journal, p] of ranked) {
        journals.add(journal);
        assert.ok(p >= 0 && p <= 1);
        total += p;
        if (groups[journal] !== 'C') mass += p;
      }
      assert.ok(Math.abs(total - 1) < 1e-12);
      assert.ok(Math.abs(mass - ab) < 1e-12);
    }
  }
  assert.equal(journals.size, 34);
});

test('Out-of-range scores warn, missing and invalid inputs cannot produce a forecast', () => {
  assert.ok(estimate('gr-qc', Array(7).fill(0)).outside);
  for (const value of [-1, 101, NaN, 90.5, '82']) {
    assert.throws(() => estimate('gr-qc', [value, ...ratings.slice(1)]), RangeError);
  }
  assert.throws(() => estimate('gr-qc', ratings.slice(1)), RangeError);
  assert.throws(() => estimate('unknown', ratings), RangeError);
});
