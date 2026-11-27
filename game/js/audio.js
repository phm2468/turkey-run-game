// Turkey Run — audio.js
// Tiny synthesized sound effects built on WebAudio. No audio files, nothing
// fetched: every sound is an oscillator or a filtered noise burst shaped by
// an envelope. The context is created lazily on the first user gesture so
// browser autoplay rules are honoured, and every call is safe before that
// (it simply stays silent).

const SoundFX = (() => {
  let ctx = null;
  let master = null;

  // Create (or resume) the audio context. Call from a click or key handler.
  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }

  // One oscillator note with a pitch glide and a soft envelope.
  function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  // A short burst of filtered noise, for thuds and whooshes.
  function noise(seconds, filterFreq, volume, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
  }

  // The turkey's gobble: two fast, wobbly descending squawks.
  function gobble() {
    tone(720, 290, 0.13, 'square', 0.16);
    tone(660, 240, 0.16, 'square', 0.16, 0.11);
    noise(0.08, 1800, 0.05, 0.02);
  }

  function jump() {
    tone(300, 640, 0.14, 'sine', 0.12);
  }

  function slide() {
    noise(0.22, 900, 0.10);
  }

  // Bright two-note chirp when a pickup is collected.
  function pickup() {
    tone(880, 880, 0.07, 'triangle', 0.16);
    tone(1318, 1318, 0.10, 'triangle', 0.16, 0.06);
  }

  // A pie is worth a little arpeggio.
  function pieFanfare() {
    tone(659, 659, 0.09, 'triangle', 0.16);
    tone(880, 880, 0.09, 'triangle', 0.16, 0.08);
    tone(1174, 1174, 0.14, 'triangle', 0.18, 0.16);
  }

  function thud() {
    noise(0.16, 420, 0.30);
    tone(140, 60, 0.18, 'sine', 0.28);
  }

  // The whoosh of a cleaver passing close.
  function cleaverWhoosh() {
    noise(0.18, 3200, 0.07);
  }

  // Rising arpeggio for the escaped ending.
  function escapedFanfare() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.18, i * 0.11));
    gobble();
  }

  // Low descending tones for the caught ending.
  function caughtSting() {
    tone(392, 392, 0.18, 'triangle', 0.18);
    tone(330, 330, 0.18, 'triangle', 0.18, 0.17);
    tone(262, 196, 0.34, 'triangle', 0.20, 0.34);
  }

  return {
    unlock, gobble, jump, slide, pickup, pieFanfare,
    thud, cleaverWhoosh, escapedFanfare, caughtSting,
  };
})();
