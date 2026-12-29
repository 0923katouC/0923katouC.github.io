import { fields, groups } from './calibration.mjs';
import { estimate } from './estimate.mjs';

const trial = document.querySelector('#trial');
const byId = id => document.getElementById(id);
const category = byId('category');
const method = byId('method');
const ratings = [...trial.querySelectorAll('input')];
const pair = [byId('one'), byId('two')];
const pct = n => (100 * n).toFixed(2) + '%';
let probabilities;

for (const key of Object.keys(fields)) category.add(new Option(key, key));

function updatePair() {
  const [a, b] = pair.map(select => select.value);
  const sum = probabilities.get(a) + probabilities.get(b);
  byId('pair-result').textContent = [a, b].map(j => j + '  ' + pct(probabilities.get(j) / sum)).join('   ·   ');
}

function render() {
  const valid = ratings.every(input => input.validity.valid);
  byId('invalid').hidden = valid;
  byId('result').hidden = !valid;
  if (!valid) return;
  const result = estimate(category.value, ratings.map(input => input.valueAsNumber), method.value);
  const { q, ab, ranked, outside } = result;
  byId('score').textContent = q.toFixed(2);
  byId('ab').textContent = pct(ab);
  byId('c').textContent = pct(1 - ab);
  byId('outside').hidden = !outside;
  const rows = ranked.map(([journal, p]) => {
    const row = document.createElement('tr');
    for (const value of [journal, groups[journal], pct(p)]) row.insertCell().textContent = value;
    return row;
  });
  byId('ranking').replaceChildren(...rows);
  probabilities = new Map(ranked);
  // Keep the selected comparison stable as scores and ranks change.
  if (trial.dataset.category !== category.value) {
    trial.dataset.category = category.value;
    pair.forEach((select, i) => {
      select.replaceChildren(...ranked.map(([journal]) => new Option(journal, journal)));
      select.selectedIndex = i;
    });
  }
  updatePair();
}

trial.addEventListener('input', event => {
  const index = pair.indexOf(event.target);
  if (index === -1) {
    render();
  } else {
    if (pair[0].value === pair[1].value) {
      pair[1 - index].value = [...probabilities.keys()].find(journal => journal !== event.target.value);
    }
    updatePair();
  }
});
trial.addEventListener('submit', event => event.preventDefault());
byId('restore').addEventListener('click', () => {
  trial.reset();
  delete trial.dataset.category;
  render();
});
render();
trial.hidden = false;
