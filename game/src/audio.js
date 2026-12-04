// Tiny WebAudio bleeps — no sound files, no network. The context is created on the
// first user gesture, so browsers never block it, and a mute button silences it.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function blip(freq, at, dur, type = 'sine', gain = 0.08) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(ac.currentTime + at);
    osc.stop(ac.currentTime + at + dur + 0.02);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    unlock() {
      ensure();
    },
    select() {
      blip(660, 0, 0.06, 'sine', 0.05);
    },
    valid(chained) {
      blip(523, 0, 0.09);
      blip(659, 0.07, 0.09);
      blip(784, 0.14, 0.12);
      if (chained) blip(1047, 0.22, 0.16, 'sine', 0.1);
    },
    invalid() {
      blip(180, 0, 0.15, 'square', 0.05);
    },
    burn() {
      blip(392, 0, 0.12, 'sawtooth', 0.06);
      blip(262, 0.1, 0.18, 'sawtooth', 0.06);
    },
    over() {
      blip(392, 0, 0.15);
      blip(330, 0.14, 0.15);
      blip(262, 0.28, 0.25);
    },
    level() {
      blip(880, 0, 0.08);
      blip(1175, 0.07, 0.12);
    },
  };
}
