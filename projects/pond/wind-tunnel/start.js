import { carFromURL, loadRaceCar } from './fleet/load.js';

// A shared entry point for every deep link. Only load shading for the chosen car.
try {
  const [{ start }, model] = await Promise.all([import('./main.js?v=20261229'), loadRaceCar(carFromURL())]);
  start(model);
} catch (error) {
  console.error(error);
  document.getElementById('fallback').hidden = false;
  document.getElementById('reload').onclick = () => location.reload();
}
