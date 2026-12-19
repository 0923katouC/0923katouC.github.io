import { story, cast, puzzles, searchItems, startState } from './story.mjs?v=3';

export function current(s) {
  return story(s)[s.at];
}
export function canAdvance(s) {
  const node = current(s);
  return (
    node.kind === 'line' ||
    node.kind === 'ticket' ||
    (node.kind === 'puzzle' && s.solved) ||
    (node.kind === 'search' && searchItems.every((id) => s.found.includes(id)))
  );
}
export function next(s) {
  return canAdvance(s) ? { ...s, at: s.at + 1, solved: false } : s;
}
export function choose(s, value) {
  const node = current(s);
  if (node.kind === 'route' && Object.hasOwn(cast, value)) return { ...s, route: value, at: s.at + 1 };
  if (node.kind === 'choice' && typeof value === 'boolean') return { ...s, [node.id]: value, at: s.at + 1 };
  return s;
}
export function solve(s, input) {
  const n = current(s),
    key = puzzles[n.id]?.correct;
  if (
    n.kind !== 'puzzle' ||
    !Array.isArray(input) ||
    key.length !== input.length ||
    !key.every((v, i) => input[i] === v)
  )
    return s;
  return { ...s, solved: true };
}
export function inspect(s, id) {
  return current(s).kind === 'search' && searchItems.includes(id) && !s.found.includes(id)
    ? { ...s, found: [...s.found, id] }
    : s;
}
export function evidence(s) {
  const known = new Set(s.found);
  for (const [i, n] of story(s)
    .slice(0, s.at + 1)
    .entries()) {
    if (n.clue) known.add(n.clue);
    if (n.kind === 'puzzle' && (i < s.at || s.solved) && puzzles[n.id].clue) known.add(puzzles[n.id].clue);
  }
  return [...known];
}
export function checkpoint(id, route = '') {
  const s = { ...startState(), found: [...searchItems] };
  if (id === 'trust' || id === 'love') s.route = route;
  if (id === 'love') s.trust = true;
  s.at = story(s).findIndex((n) => n.kind === id || n.id === id);
  if (s.at < 0) throw new Error('Unknown checkpoint');
  return s;
}
export function restore(obj) {
  if (
    !obj ||
    typeof obj !== 'object' ||
    !Number.isSafeInteger(obj.at) ||
    obj.at < 0 ||
    !(obj.route === '' || Object.hasOwn(cast, obj.route)) ||
    typeof obj.route !== 'string' ||
    ![obj.trust, obj.love].every((v) => [true, false, null].includes(v)) ||
    typeof obj.solved !== 'boolean' ||
    !Array.isArray(obj.found) ||
    obj.found.length > 3 ||
    !obj.found.every((id) => searchItems.includes(id)) ||
    new Set(obj.found).size !== obj.found.length
  )
    return null;
  const { at, route, trust, love, found, solved } = obj;
  const s = { at, route, trust, love, found, solved },
    pages = story(s);
  if (!pages[at] || (solved && pages[at].kind !== 'puzzle')) return null;
  const visited = pages.slice(0, at);
  if (
    !!route !== visited.some((n) => n.kind === 'route') ||
    (trust !== null) !== visited.some((n) => n.id === 'trust') ||
    (love !== null) !== visited.some((n) => n.id === 'love')
  )
    return null;
  if (pages[at].kind !== 'search' && found.length !== (visited.some((n) => n.kind === 'search') ? 3 : 0))
    return null;
  return s;
}

// Only bypass common scenes after an ending. Never cross a personal choice.
export function skipCommon(s) {
  const pages = story(s);
  if (pages[s.at].kind !== 'line') return s;
  if (!s.route) return checkpoint('route');
  const order = pages.findIndex((n) => n.id === s.route);
  const reunion = pages.findIndex((n) => n.art === 'away');
  if (order >= 0 && reunion >= 0 && s.at > order && s.at <= reunion) return { ...s, at: reunion + 1 };
  return s;
}
