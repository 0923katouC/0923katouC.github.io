import { weights, rangeQ, groups, fields, norms, fits, shares } from './calibration.mjs';

export function estimate(category, scores, method = 'scores') {
  if (!Object.hasOwn(fields, category) || !Object.hasOwn(fits, method) ||
      scores.length !== weights.length || !scores.every(n => Number.isInteger(n) && n >= 0 && n <= 100)) {
    throw new RangeError('Choose a covered category, a score model and seven integer ratings from 0 to 100.');
  }
  const q = scores.reduce((sum, value, i) => sum + weights[i] * value, 0) /
    weights.reduce((sum, weight) => sum + weight, 0);
  const field = norms[fields[category]];
  const features = method === 'v22' ? [q] :
    [q, ...scores].map((v, i) => (v - field.center[i]) / field.scale[i]);
  const fit = fits[method];
  const logOdds = fit.intercept + features.reduce((sum, v, i) =>
    sum + fit.coef[i] * (v - fit.center[i]) / fit.scale[i], 0);
  const ab = 1 / (1 + Math.exp(-logOdds));
  // With no topic text, journals within a group retain their design shares.
  const ranked = Object.entries(shares[category]).map(([journal, share]) =>
    [journal, (groups[journal] === 'C' ? 1 - ab : ab) * share]
  ).sort(([a, x], [b, y]) => y - x || (a < b ? -1 : a > b ? 1 : 0));
  return { q, ab, ranked, outside: q < rangeQ[0] || q > rangeQ[1] };
}
