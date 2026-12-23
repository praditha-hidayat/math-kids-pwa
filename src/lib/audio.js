/**
 * Efek suara ringan berbasis Web Audio API (tanpa file mp3, 100% offline!).
 */
let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone({ freq, type = 'sine', duration = 0.14, volume = 0.12, delay = 0 }) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function createAudioPlayer(isEnabledFn) {
  const run = (fn) => {
    if (!isEnabledFn()) return;
    try {
      fn();
    } catch {
      // Ignore audio failures silently on restricted devices
    }
  };

  return {
    tap: () => run(() => playTone({ freq: 520, type: 'triangle', duration: 0.06, volume: 0.07 })),
    correct: () =>
      run(() => {
        playTone({ freq: 523.25, type: 'triangle', duration: 0.12, volume: 0.13, delay: 0 });
        playTone({ freq: 659.25, type: 'triangle', duration: 0.12, volume: 0.13, delay: 0.07 });
        playTone({ freq: 783.99, type: 'triangle', duration: 0.2, volume: 0.14, delay: 0.14 });
      }),
    wrong: () =>
      run(() => {
        playTone({ freq: 260, type: 'sine', duration: 0.16, volume: 0.11, delay: 0 });
        playTone({ freq: 210, type: 'sine', duration: 0.22, volume: 0.1, delay: 0.1 });
      }),
    win: () =>
      run(() => {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, idx) => {
          playTone({ freq: n, type: 'triangle', duration: 0.22, volume: 0.14, delay: idx * 0.09 });
        });
      }),
    tick: () => run(() => playTone({ freq: 880, type: 'sine', duration: 0.05, volume: 0.06 }))
  };
}
