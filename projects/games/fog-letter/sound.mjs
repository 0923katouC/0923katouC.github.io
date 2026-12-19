// Use a single, gesture-unlocked context. Cache at most two long tracks.
import { tracks } from './story.mjs?v=3';
let ctx,
  bus,
  fx,
  active,
  requested,
  serial = 0,
  settings,
  onError;
const sounds = new Map();
export function configure(prefs, failed) {
  settings = prefs;
  onError = failed;
  if (ctx) {
    bus.gain.setTargetAtTime(settings.mute ? 0 : settings.bgm / 100, ctx.currentTime, 0.035);
    fx.gain.setTargetAtTime(settings.mute ? 0 : settings.fx / 100, ctx.currentTime, 0.035);
    if (!settings.mute) tune(requested);
  }
}
export function unlock() {
  if (settings.mute) return;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      bus = ctx.createGain();
      fx = ctx.createGain();
      bus.gain.value = settings.bgm / 100;
      fx.gain.value = settings.fx / 100;
      bus.connect(ctx.destination);
      fx.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    tune(requested);
  } catch {
    onError();
  }
}
function buffer(name) {
  if (!sounds.has(name)) {
    const promise = fetch('./audio/' + name + '.mp3')
      .then((r) => {
        if (!r.ok) throw Error(name);
        return r.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data))
      .catch((err) => {
        sounds.delete(name);
        throw err;
      });
    sounds.set(name, promise);
    const large = [...sounds.keys()].filter((key) => tracks[key]);
    if (large.length > 2) sounds.delete(large[0]);
  }
  return sounds.get(name);
}
let loading;
export async function tune(name) {
  requested = name;
  if (!ctx || !name || settings.mute || loading === name) return;
  const id = ++serial;
  loading = null;
  if (active?.name === name) return;
  loading = name;
  try {
    const data = await buffer(name);
    if (id !== serial) return;
    const source = ctx.createBufferSource(),
      fader = ctx.createGain(),
      now = ctx.currentTime;
    source.buffer = data;
    source.loop = true;
    source.connect(fader).connect(bus);
    if (active) {
      active.fader.gain.cancelScheduledValues(now);
      active.fader.gain.setTargetAtTime(0, now, 0.33);
      active.source.stop(now + 1.9);
    }
    fader.gain.setValueAtTime(0, now);
    fader.gain.linearRampToValueAtTime(1, now + (active ? 1.4 : 0.32));
    source.start();
    active = { name, source, fader };
  } catch {
    if (id === serial) onError();
  } finally {
    if (id === serial) loading = null;
  }
}
let previous;
export async function effect(name) {
  if (!ctx || settings.mute || !settings.fx) return;
  try {
    const data = await buffer(name);
    if (previous) previous.stop();
    const source = ctx.createBufferSource();
    source.buffer = data;
    source.connect(fx);
    source.start();
    previous = source;
  } catch {
    onError();
  }
}
document.addEventListener('visibilitychange', () => {
  if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
});
