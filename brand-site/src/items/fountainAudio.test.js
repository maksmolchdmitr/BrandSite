import test from 'node:test';
import assert from 'node:assert/strict';
import { createFountainAudio, readFountainVolumes, streetLevel } from './fountainAudio.js';

test('traffic recedes away from the roads and above town', () => {
  const bank = streetLevel(0, 1, -10);
  const pond = streetLevel(0, 1, 0);
  const aerial = streetLevel(0, 60, 0);
  assert.ok(1 >= bank && bank > pond && pond > aerial && aerial > 0);
});

test('street stays on in winter and water joins only on thaw', async t => {
  const requests = [];
  const tracks = [];
  const storage = new Map();
  let speed = 1;
  let ready;
  function override(key, value) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else delete globalThis[key];
    });
  }
  override('document', { hidden: false });
  override('localStorage', { getItem: key => storage.get(key), setItem: (key,v) => storage.set(key,v) });
  override('fetch', async file => {
    requests.push(file);
    return { ok: true, arrayBuffer: async () => file };
  });
  override('AudioContext', class {
    currentTime = 0;
    async resume() {}
    async decodeAudioData(data) { return data; }
    createGain() {
      return { gain: { setTargetAtTime(value) { this.value = value; } }, connect() {}, disconnect() {} };
    }
    createBufferSource() {
      const track = {
        playbackRate: { cancelScheduledValues() {}, setValueAtTime(value) { this.value = value; } },
        connect(node) { this.gain = node.gain; return node; },
        start() { tracks.push(this); },
        stop() { this.stopped = true; },
      };
      return track;
    }
    close() {}
  });

  const audio = createFountainAudio({
    volumes: readFountainVolumes(), getSpeed: () => speed, onReady: value => { ready = value; },
    streetUrl: 'street', url: 'water', onError: () => assert.fail('Unexpected audio error'),
  });
  const settle = () => new Promise(resolve => setImmediate(resolve));
  audio.setEnvironment(true, true);
  assert.deepEqual(requests, []);
  audio.setEnabled(true);
  await settle();
  assert.ok(ready);
  assert.deepEqual(requests, ['street']);
  const [street] = tracks;
  const night = street.gain.value;
  assert.ok(night > 0 && street.loop);
  audio.setEnvironment(true, false);
  assert.ok(street.gain.value > night);
  audio.setEnvironment(false, false);
  await settle();
  assert.deepEqual(requests, ['street','water']);
  const water = tracks[1];
  assert.ok(water.gain.value > 0);
  audio.setVolume('street', 0);
  assert.equal(street.gain.value, 0);
  assert.equal(readFountainVolumes().street, 0);
  assert.ok(water.gain.value > 0);
  audio.setVolume('street', 90);
  audio.setActive(false);
  assert.ok(tracks.every(track => track.gain.value === 0 && track.playbackRate.value === 0));
  audio.setActive(true);
  assert.ok(tracks.every(track => track.gain.value > 0));
  speed = 0;
  audio.sync();
  assert.ok(tracks.every(track => track.gain.value === 0));
  speed = 1;
  audio.setEnvironment(true, true);
  assert.equal(water.gain.value, 0);
  assert.ok(street.gain.value > 0);
  audio.setEnabled(false);
  assert.equal(street.gain.value, 0);
  audio.dispose();
  assert.ok(tracks.every(track => track.stopped));
});
