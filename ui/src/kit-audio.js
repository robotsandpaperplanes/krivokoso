import { kitFrequency } from './kit-model.js';

export class KitAudio {
  context = null;
  muted = false;
  feedback = true;
  level = 0.65;
  tone = 0.6;
  voices = new Map();
  serial = 0;
  lastEffect = -Infinity;

  ensure() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) { this.unavailable(); return false; }
      try {
        this.context = new AudioContext({ latencyHint: 'interactive' });
        this.filter = this.context.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.filter.frequency.value = 700 + this.tone ** 1.5 * 11000;
        this.compressor = this.context.createDynamicsCompressor();
        this.compressor.threshold.value = -18;
        this.compressor.ratio.value = 4;
        this.master = this.context.createGain();
        this.master.gain.value = this.level * 0.55;
        this.filter.connect(this.compressor).connect(this.master).connect(this.context.destination);
        this.noise = this.context.createBuffer(1, Math.ceil(this.context.sampleRate * 0.07), this.context.sampleRate);
        const samples = this.noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      } catch { this.context = null; this.unavailable(); return false; }
    }
    if (this.context.state === 'suspended') this.context.resume().catch(() => this.unavailable());
    return true;
  }

  unavailable() {
    if (this.reported) return;
    this.reported = true;
    window.dispatchEvent(new CustomEvent('nota-audio-error'));
  }

  setLevel(value) {
    this.level = value / 100;
    if (this.context) this.master.gain.setTargetAtTime(this.muted ? 0 : this.level * 0.55, this.context.currentTime, 0.02);
  }

  setTone(value) {
    this.tone = value / 100;
    if (this.context) this.filter.frequency.setTargetAtTime(700 + this.tone ** 1.5 * 11000, this.context.currentTime, 0.025);
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stopAll();
    if (this.context) this.master.gain.setTargetAtTime(muted ? 0 : this.level * 0.55, this.context.currentTime, 0.015);
  }

  startNote(midi, timbre, id) {
    if (this.muted || !this.ensure()) return;
    this.endNote(id);
    if (this.voices.size >= 32) this.endNote(this.voices.keys().next().value);
    const c = this.context, now = c.currentTime;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.21, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.065, now + (timbre === 'guitar' ? 0.24 : 0.45));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 7);
    gain.connect(this.filter);
    const harmonics = timbre === 'guitar' ? [1, 0.45, 0.24, 0.12, 0.05] : [1, 0.3, 0.09, 0.025];
    const nodes = [];
    harmonics.forEach((weight, i) => {
      const oscillator = c.createOscillator(), partial = c.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = kitFrequency(midi) * (i + 1);
      partial.gain.value = weight;
      oscillator.connect(partial).connect(gain);
      oscillator.start(now);
      oscillator.stop(now + 7.1);
      nodes.push(oscillator, partial);
    });
    const voice = { midi, gain, nodes, timer: null };
    voice.timer = setTimeout(() => this.dispose(id, voice), 7200);
    this.voices.set(id, voice);
    this.notifyVoices();
  }

  endNote(id) {
    const voice = this.voices.get(id);
    if (!voice || !this.context) return;
    this.voices.delete(id);
    this.notifyVoices();
    clearTimeout(voice.timer);
    const now = this.context.currentTime;
    voice.gain.gain.cancelAndHoldAtTime(now);
    voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    voice.timer = setTimeout(() => this.dispose(id, voice), 200);
  }

  dispose(id, voice) {
    clearTimeout(voice.timer);
    if (this.voices.get(id) === voice) {this.voices.delete(id);this.notifyVoices();}
    voice.nodes.forEach(node => { try { node.stop?.(); } catch {} node.disconnect(); });
    voice.gain.disconnect();
  }

  note(midi, timbre = 'piano', duration = 500) {
    const id = `preview-${++this.serial}`;
    this.startNote(midi, timbre, id);
    setTimeout(() => this.endNote(id), duration);
  }

  effect(kind = 'press') {
    if (this.muted || !this.feedback || !this.ensure()) return;
    const c = this.context, now = c.currentTime;
    if (now - this.lastEffect < 0.035) return;
    this.lastEffect = now;
    const source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
    source.buffer = this.noise;
    filter.type = 'bandpass';
    filter.frequency.value = kind === 'detent' ? 2300 : kind === 'switch' ? 750 : 1300;
    filter.Q.value = kind === 'detent' ? 1.5 : 0.7;
    gain.gain.setValueAtTime(kind === 'switch' ? 0.18 : 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === 'switch' ? 0.05 : 0.025));
    source.connect(filter).connect(gain).connect(this.master);
    source.start(now);
    source.stop(now + 0.065);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }

  beat(accent = false, delay = 0) {
    if (this.muted || !this.ensure()) return;
    const c = this.context, now = c.currentTime + Math.max(0,delay);
    const osc = c.createOscillator(), amp = c.createGain();
    osc.frequency.value = accent ? 1050 : 700;
    amp.gain.setValueAtTime(0.1, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(amp).connect(this.master);
    osc.start(now); osc.stop(now + 0.05);
    osc.onended = () => { osc.disconnect(); amp.disconnect(); };
  }

  drum() {
    if(this.muted||!this.ensure())return;
    const c=this.context,now=c.currentTime,osc=c.createOscillator(),amp=c.createGain();
    osc.frequency.setValueAtTime(155,now);osc.frequency.exponentialRampToValueAtTime(52,now+.13);
    amp.gain.setValueAtTime(.36,now);amp.gain.exponentialRampToValueAtTime(.0001,now+.24);
    osc.connect(amp).connect(this.master);osc.start(now);osc.stop(now+.25);
    osc.onended=()=>{osc.disconnect();amp.disconnect();};
  }

  stopAll() {
    for (const [id, voice] of this.voices) this.dispose(id, voice);
    this.voices.clear();
    this.notifyVoices();
  }

  stopPreviews(){
    for(const [id,voice] of this.voices)if(String(id).startsWith('preview-'))this.dispose(id,voice);
  }

  notifyVoices(){
    if(this.notificationPending)return;this.notificationPending=true;
    queueMicrotask(()=>{this.notificationPending=false;window.dispatchEvent(new CustomEvent('nota-audio-notes',{detail:{notes:[...this.voices.values()].map(voice=>voice.midi)}}));});
  }
}
