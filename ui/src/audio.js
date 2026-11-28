import { frequency } from './music.js';

class MusicAudio {
  context = null;
  muted = false;
  voices = new Set();
  async unlock() {
    if (!this.context) this.context = new (window.AudioContext || window.webkitAudioContext)();
    if (this.context.state === 'suspended') await this.context.resume();
    return this.context;
  }
  async note(midi, instrument = 'piano', duration = 1.2, delay = 0) {
    if (this.muted) return;
    const context = await this.unlock();
    const start = context.currentTime + delay;
    const amp = context.createGain();
    const partials = instrument === 'guitar' ? [1, 0.42, 0.19, 0.09, 0.04] : [1, 0.27, 0.12, 0.035];
    const volume = instrument === 'guitar' ? 0.13 : 0.16;
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(volume, start + 0.008);
    amp.gain.exponentialRampToValueAtTime(volume * 0.4, start + 0.18);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    amp.connect(context.destination);
    partials.forEach((level, i) => {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency(midi) * (i + 1);
      gain.gain.value = level;
      osc.connect(gain).connect(amp);
      osc.start(start);
      osc.stop(start + duration + 0.02);
      this.voices.add(osc);
      osc.onended = () => { this.voices.delete(osc); osc.disconnect(); gain.disconnect(); };
    });
  }
  async click(accent = false, delay = 0) {
    if (this.muted) return;
    const context = await this.unlock();
    const time = context.currentTime + delay;
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.frequency.value = accent ? 1400 : 950;
    amp.gain.setValueAtTime(0.12, time);
    amp.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
    osc.connect(amp).connect(context.destination);
    osc.start(time);
    osc.stop(time + 0.06);
    this.voices.add(osc);
    osc.onended = () => { this.voices.delete(osc); osc.disconnect(); amp.disconnect(); };
  }
  stop() {
    for (const voice of this.voices) { try { voice.stop(); } catch {} }
    this.voices.clear();
  }
}
export const musicAudio = new MusicAudio();
