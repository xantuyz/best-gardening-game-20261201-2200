// WebAudio synth tones for Dewloom Almanac: every sound is made by one
// oscillator at a time, no audio files, no network. Audio starts only after
// the player's first gesture, and a missing AudioContext never breaks play.
let audioContext = null;

function gardenAudioContext() {
  if (audioContext) return audioContext;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  } catch {
    return null;
  }
  return audioContext;
}

// One short synth tone: plant (soft thud), water (falling drops), harvest
// (bright pluck), sell (coin chime), crow (low caw), click, end of day.
export function playGardenTone(kind) {
  const ctx = gardenAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') ctx.resume();
    const notes = {
      plant: [[392, 0, 0.09], [262, 0.05, 0.12]],
      water: [[880, 0, 0.05], [660, 0.07, 0.05], [520, 0.14, 0.07]],
      harvest: [[523, 0, 0.08], [784, 0.06, 0.12]],
      sell: [[1047, 0, 0.07], [1319, 0.07, 0.1], [1568, 0.14, 0.14]],
      crow: [[220, 0, 0.12], [185, 0.1, 0.14]],
      click: [[660, 0, 0.04]],
      endday: [[330, 0, 0.1], [392, 0.09, 0.1], [494, 0.18, 0.16]],
      error: [[196, 0, 0.09]],
    };
    const sequence = notes[kind] || notes.click;
    for (const [freq, delay, length] of sequence) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'water' ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const start = ctx.currentTime + delay;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + length + 0.02);
    }
  } catch {
    // Sound is decoration: a failure here must never stop the game.
  }
}
