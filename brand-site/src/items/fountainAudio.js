import { createSecretAudio } from './secretAudio.js';
const defaults = { master: 100, street: 78, water: 75, effects: 74 };
const storageKey = 'semenov-fountain-volumes';
const clamp = value => Math.max(0, Math.min(100, value));

export function readFountainVolumes() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Optional storage. */ }
  return Object.fromEntries(Object.entries(defaults).map(([key, fallback]) =>
    [key, Number.isFinite(saved?.[key]) ? clamp(saved[key]) : fallback]));
}

// Camera coordinates are in viewer units. The busy stretches of road follow
// the south bank and the two ends of the pond. Keep a diffuse bed above town.
export function streetLevel(x, y, z) {
  const scale = .39 * .88;
  const road = Math.min(
    Math.hypot(z + 29 * scale, Math.max(0, Math.abs(x) - 53 * scale)),
    Math.hypot(x + 55 * scale, Math.max(0, Math.abs(z - 9 * scale) - 39 * scale)),
    Math.hypot(x - 53 * scale, Math.max(0, Math.abs(z) - 25 * scale)),
  );
  return .27 + .73 / Math.hypot(1, road / 5, y / 12);
}

export function createFountainAudio({ volumes, getSpeed, onReady, onError, url, streetUrl }) {
  const controller = new AbortController();
  const tracks = {};
  let context, pending, effects;
  let active = !document.hidden, enabled = false, disposed = false;
  let winter = false, night = false;
  let distance = 7, street = .6;

  function sync() {
    if (!context || disposed) return;
    const running = active && enabled && getSpeed() > 0;
    effects?.sync(running ? volumes.master*volumes.effects/10000 : 0);
    for (const [name, track] of Object.entries(tracks)) {
      const { source, gain } = track;
      const playing = running && (name !== 'water' || !winter);
      const level = name === 'water'
        ? 1 / Math.hypot(1, distance / 11)
        : street * (night ? .62 : 1);
      const volume = volumes.master * volumes[name] / 10000;
      gain.gain.setTargetAtTime(playing ? volume * level : 0, context.currentTime, .045);
      // Leave both loops at their natural pitch. Pause the source after
      // fading its gain so a pause in the middle of a wave cannot click.
      if (track.playing === playing) continue;
      track.playing = playing;
      source.playbackRate.cancelScheduledValues(context.currentTime);
      source.playbackRate.setValueAtTime(playing ? 1 : 0, context.currentTime + (playing ? 0 : .24));
    }
  }

  async function load(name, file) {
    if (tracks[name]) return;
    const response = await fetch(file, { signal: controller.signal });
    if (!response.ok) throw new Error('Missing ambience');
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    if (disposed) return;
    const gain = context.createGain();
    gain.gain.value = 0;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain).connect(context.destination);
    tracks[name] = { source, gain };
    source.start();
    sync();
  }

  async function activate() {
    if (disposed || !enabled || pending) return;
    try {
      context ??= new AudioContext();
      effects ??= createSecretAudio(context);
      pending = context.resume();
      await pending;
      if (disposed || !enabled) return;
      // The street must remain usable even when the fountain is frozen or
      // the water file is missing. Load the latter on thaw if necessary.
      const needsWater = !winter;
      const jobs = [load('street', streetUrl)];
      if (needsWater) jobs.push(load('water', url));
      await Promise.allSettled(jobs);
      if (!needsWater && !winter && !disposed && enabled) {
        await Promise.allSettled([load('water', url)]);
      }
      if (disposed || !enabled) return;
      if (!tracks.street && (winter || !tracks.water)) throw new Error('No ambience');
      sync();
      onReady(true);
    } catch {
      if (!disposed) {
        enabled = false;
        sync();
        onReady(false);
        onError();
      }
    } finally { pending = null; }
  }

  return {
    effect: (name,t,event)=>effects?.update(name,t,event),
    splash: ()=>effects?.play(winter?'ice':'splash'),
    sync,
    activate,
    setEnabled(value) {
      enabled = value;
      if (enabled) void activate();
      else sync();
    },
    setEnvironment(frozen, dark) {
      winter = frozen;
      night = dark;
      sync();
      if (enabled && !winter && !tracks.water) void activate();
    },
    setListener(x, y, z) {
      const next = Math.hypot(x, y, z);
      const proximity = streetLevel(x, y, z);
      if (Math.abs(next - distance) < .05 && Math.abs(proximity - street) < .005) return;
      distance = next;
      street = proximity;
      if (enabled && active && getSpeed() > 0) sync();
    },
    setActive(value) {
      active = value;
      sync();
      if (value && enabled && context?.state === 'suspended') void activate();
    },
    setVolume(channel, value) {
      if (!Object.hasOwn(defaults, channel) || !Number.isFinite(value)) return;
      volumes[channel] = clamp(value);
      try { localStorage.setItem(storageKey, JSON.stringify(volumes)); } catch { /* Session only. */ }
      sync();
    },
    dispose() {
      disposed = true;
      controller.abort();
      effects?.dispose();
      for (const { source } of Object.values(tracks)) source.stop();
      void context?.close();
    },
  };
}
