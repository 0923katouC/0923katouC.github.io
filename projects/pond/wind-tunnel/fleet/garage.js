import { catalogue } from './catalogue.js';
import { icon } from '../icons.js';
const $ = (id) => document.getElementById(id);
export const cars = [...catalogue].sort((a, b) => a.year - b.year);
const marks = {
  S: [
    43,
    'M0 44v-9h29q2 0 2-2v-4q0-2-2-2H10Q0 27 0 17V9q0-9 10-9h33v9H13q-2 0-2 2v4q0 2 2 2h19q10 0 10 10v7q0 10-10 10Z',
  ],
  F: [40, 'M0 0h40v9.4H11.6v9.1H38v9.4H11.6V44H0Z'],
  '-': [17, 'M0 19h17v8.5H0Z'],
  0: [
    43,
    'M11 0h21q11 0 11 11v22q0 11-11 11H11Q0 44 0 33V11Q0 0 11 0ZM14 10Q11 10 11 13V31Q11 34 14 34H29Q32 34 32 31V13Q32 10 29 10Z',
  ],
  1: [26, 'M0 8 12 0h11v44H11V13L0 19Z'],
  2: [42, 'M0 0h31q10 0 10 10v8q0 9-10 9H14q-3 0-3 3v5h30v9H0V28q0-10 10-10h18q2 0 2-2v-5q0-2-2-2H0Z'],
  3: [
    42,
    'M0 0h31q10 0 10 10v5q0 5-5 7 6 2 6 8v5q0 9-10 9H0v-9h28q3 0 3-3v-3q0-3-3-3H9v-8h19q2 0 2-3v-3q0-3-3-3H0Z',
  ],
  5: [41, 'M0 0h40v9H11v8h20q10 0 10 10v7q0 10-10 10H0v-9h27q3 0 3-2v-4q0-3-3-3H0Z'],
  6: [
    42,
    'M11 0h30v9H14q-3 0-3 4v4h20q10 0 10 10v7q0 10-10 10H10Q0 44 0 34V10Q0 0 11 0ZM11 26v6q0 3 3 3h14q2 0 2-3v-3q0-3-2-3Z',
  ],
  7: [42, 'M0 0h42v10L21 44H7l22-34H0Z'],
  9: [
    42,
    'M11 0h20q10 0 10 10v23q0 11-10 11H1v-9h26q3 0 3-3v-5H10Q0 27 0 17v-7Q0 0 11 0ZM14 9Q11 9 11 12v3q0 3 3 3h16v-6q0-3-3-3Z',
  ],
  R: [45, 'M0 0h33q10 0 10 11v7q0 9-10 10l12 16H31L20 29h-9v15H0ZM11 9v11h17q4 0 4-3v-5q0-3-4-3Z'],
  B: [
    44,
    'M0 0h31q11 0 11 10v5q0 5-6 7 7 2 7 8v4q0 10-10 10H0ZM11 9v9h17q3 0 3-3v-3q0-3-3-3ZM11 26v9h18q3 0 3-3v-3q0-3-3-3Z',
  ],
  W: [63, 'M0 0h12l6 29L25 0h13l7 29 6-29h12L52 44H38L31 16l-7 28H11Z'],
  M: [54, 'M0 44V0h14l13 24L40 0h14v44H43V17L30 40h-6L11 17v27Z'],
  C: [41, 'M40 0v10H15q-4 0-4 4v16q0 4 4 4h25v10H11Q0 44 0 33V11Q0 0 11 0Z'],
  L: [36, 'M0 0h11v34h25v10H0Z'],
};
function titleSVG(name) {
  let x = 0,
    art = '';
  for (const ch of name) {
    const [width, d] = marks[ch];
    art += '<path transform="translate(' + x + ' 0)" d="' + d + '"/>';
    x += width + 5;
  }
  return (
    '<svg aria-hidden="true" viewBox="0 0 ' +
    (x + 7) +
    ' 46"><g fill="currentColor" fill-rule="evenodd" transform="translate(10 1) skewX(-12)">' +
    art +
    '</g></svg>'
  );
}
export function openGarage() {
  const d = $('garage');
  if (d.open) return;
  // Create the images only on first use. There are no empty image elements
  // in the document while the garage is still closed.
  for (const card of d.querySelectorAll('button[data-car]')) {
    if (card.querySelector('img')) continue;
    const image = new Image(720, 295);
    image.alt = '';
    image.decoding = 'async';
    image.src = './fleet/thumbs/' + card.dataset.car + '.webp';
    card.querySelector('.card-title').before(image);
  }
  d.showModal();
  const active = d.querySelector('[aria-pressed="true"]') || d.querySelector('.garage-card');
  active?.focus({ preventScroll: true });
  active?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
}
export function setupGarage(select, step, open) {
  const target = $('models');
  for (const car of cars) {
    const b = document.createElement('button');
    b.className = 'garage-card';
    b.dataset.car = car.id;
    b.style.setProperty('--team-color', car.colour);
    b.setAttribute('aria-label', [car.year, car.make, car.name, car.number + ' 号'].join(' '));
    b.innerHTML =
      '<span class="card-top"><span class="season">' +
      car.year +
      '</span><span class="card-team">' +
      car.make +
      '</span><span class="active-car">' +
      icon('tick') +
      '</span></span><span class="card-title">' +
      titleSVG(car.name) +
      '<span class="card-race">#' +
      car.number +
      '</span></span><span class="trait">' +
      car.summary +
      '</span>';
    b.addEventListener('click', () => {
      $('garage').close();
      select(car);
    });
    target.append(b);
  }
  const importButton = document.createElement('button');
  importButton.className = 'garage-card load-local';
  importButton.innerHTML =
    '<span class="add-file">' + icon('plus') + '</span>导入自己的模型<small>GLB · OBJ · STL</small>';
  importButton.onclick = () => {
    $('garage').close();
    $('file').click();
  };
  target.append(importButton);
  $('garageButton').onclick = $('carTitle').onclick = open;
  $('closeGarage').onclick = () => $('garage').close();
  $('garage').addEventListener('click', (e) => {
    const { top, bottom, left, right } = $('garage').getBoundingClientRect();
    if (
      e.target === $('garage') &&
      (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom)
    )
      $('garage').close();
  });
  $('prevCar').onclick = () => step(-1);
  $('nextCar').onclick = () => step(1);
}
export function renderCar(car, custom) {
  const { id, name, year, colour, team, number, flag, reference, spec, gallery, system } = car;
  const selected = custom ? 'custom' : id;
  document.getElementById('viewport').dataset.car = selected;
  document.documentElement.style.setProperty('--car-color', colour);
  for (const b of $('models').querySelectorAll('[data-car]'))
    b.setAttribute('aria-pressed', String(b.dataset.car === selected));
  $('carTitle').hidden = !!custom;
  $('carTools').hidden = !!custom;
  $('objectControl').hidden = !custom;
  $('customName').hidden = !custom;
  $('return').textContent = '返回 ' + name;
  $('exportModel').hidden = !!custom;
  $('wingControl').hidden = system === 'fixed';
  $('fixedWing').hidden = system !== 'fixed';
  for (const el of document.querySelectorAll('.raceOnly')) el.hidden = !!custom;
  if (custom) {
    $('team').textContent = custom.ext.toUpperCase() + '  /  本地模型';
    $('customName').textContent = custom.name;
    $('customName').title = custom.name;
  } else {
    $('modelCode').innerHTML = titleSVG(name);
    $('carTitle').setAttribute('aria-label', name + ' · 打开车库');
    $('raceNo').textContent = number;
    $('team').innerHTML =
      '<span class="flag" data-nation="' +
      flag +
      '"></span><span>' +
      team.toUpperCase() +
      '</span><span class="season-year">' +
      year +
      '</span>';
    $('exportModel').querySelector('span').textContent = '导出 ' + name + ' 模型 · GLB';
  }
  $('sourceLink').textContent = car.make + ' ' + name + ' 的建模参考图';
  $('sourceLink').href = reference;
  $('extraSource').replaceChildren();
  if (spec || gallery) {
    const link = document.createElement('a');
    link.textContent = spec ? '车型尺寸' : '更多视角';
    link.href = spec || gallery;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    $('extraSource').append(' · ', link);
  }
  document.title = (custom ? '本地模型' : name) + ' · 赛博风洞 | CMC 池沼仿真';
  document.querySelector('.sr-only').textContent = '赛博风洞 · ' + (custom ? '本地模型' : name);
  const drs = system === 'drs';
  $('wings').querySelector('[data-wing=curve]').innerHTML =
    icon('wing') + (drs ? '关闭 DRS<span>后翼合拢</span>' : '弯道翼位<span>前后翼抬起</span>');
  $('wings').querySelector('[data-wing=straight]').innerHTML =
    icon('flat') + (drs ? '打开 DRS<span>后翼打开</span>' : '直道翼位<span>前后翼放平</span>');
}
