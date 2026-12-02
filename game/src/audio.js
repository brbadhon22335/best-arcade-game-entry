// Lantern Drift — a tiny synthesized sound board. No audio files: every effect
// is an oscillator through a gain envelope, created on the first user gesture.
// Anything the browser refuses is swallowed silently; the game plays muted.
export function createAudio() {
  let context = null;
  let enabled = true;

  function ensure() {
    if (context !== null) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function tone({ frequency, endFrequency, duration, type, volume, delay = 0 }) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') {
      if (ctx) ctx.resume().catch(() => {});
      if (!ctx) return;
    }
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, start);
      if (endFrequency !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.05);
    } catch {
      // Sound is garnish; never let it break the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    setEnabled(value) {
      enabled = value;
    },
    get enabled() {
      return enabled;
    },
    /** A pickup blip that climbs with the combo multiplier. */
    pickup(multiplier) {
      const base = 520 + Math.min(multiplier, 5) * 90;
      tone({ frequency: base, endFrequency: base * 1.6, duration: 0.12, type: 'sine', volume: 0.16 });
    },
    golden() {
      tone({ frequency: 880, endFrequency: 1760, duration: 0.22, type: 'triangle', volume: 0.2 });
      tone({ frequency: 1320, endFrequency: 1980, duration: 0.2, type: 'sine', volume: 0.1, delay: 0.06 });
    },
    nearMiss() {
      tone({ frequency: 300, endFrequency: 520, duration: 0.09, type: 'sine', volume: 0.08 });
    },
    hit() {
      tone({ frequency: 160, endFrequency: 55, duration: 0.35, type: 'sawtooth', volume: 0.22 });
      tone({ frequency: 90, endFrequency: 40, duration: 0.3, type: 'square', volume: 0.1, delay: 0.02 });
    },
    wave() {
      tone({ frequency: 392, duration: 0.1, type: 'triangle', volume: 0.12 });
      tone({ frequency: 523, duration: 0.14, type: 'triangle', volume: 0.12, delay: 0.1 });
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => tone({ frequency: f, duration: 0.22, type: 'triangle', volume: 0.14, delay: i * 0.16 }));
    },
  };
}
