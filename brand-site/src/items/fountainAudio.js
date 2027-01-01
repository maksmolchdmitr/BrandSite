// The viewer starts silent. Create and unlock Web Audio only on a sound gesture.
export function createFountainAudio({volumes, getSpeed, onReady, onError, url}) {
  let context, source, gain, pending;
  let active = !document.hidden, enabled = false, disposed = false;
  let distance = 7;
  const controller = new AbortController();
  function sync() {
    if (!source) return;
    const audible = active && enabled && getSpeed() > 0;
    const level = audible ? volumes.water / 100 / Math.hypot(1, distance / 11) : 0;
    gain.gain.setTargetAtTime(level, context.currentTime, .055);
    source.playbackRate.value = audible ? 1 : 0;
  }
  async function load() {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error('Fountain audio unavailable');
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    if (disposed) return;
    gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(context.destination);
    source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    source.start();
  }
  async function activate() {
    if (disposed || !enabled || pending) return;
    try {
      context ??= new AudioContext();
      pending = Promise.all([context.resume(), source ? null : load()]);
      await pending;
      if (disposed) return;
      sync();
      onReady(true);
    } catch {
      if (!disposed) {
        enabled = false;
        onReady(false);
        onError();
      }
    } finally { pending = null; }
  }
  return {
    sync, activate,
    setEnabled(value) {
      enabled = value;
      if (enabled) void activate();
      else sync();
    },
    setDistance(value) {
      if (Math.abs(value-distance) < .05) return;
      distance = value;
      sync();
    },
    setActive(value) {
      active = value;
      sync();
      if (value && enabled && context?.state === 'suspended') void activate();
    },
    setVolume(channel, value) {
      if (channel !== 'water') return;
      volumes.water = Math.max(0, Math.min(100, value));
      sync();
    },
    dispose() {
      disposed = true;
      controller.abort();
      source?.stop();
      void context?.close();
    },
  };
}
