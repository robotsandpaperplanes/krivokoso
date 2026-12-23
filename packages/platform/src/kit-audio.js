import { kitFrequency } from '@nota/core/music';

export class KitAudio {
  /** @type {AudioContext | null} */
  context = null;
  muted = false;
  feedback = true;
  level = 0.65;
  tone = 0.6;
  voices = new Map();
  releasing = new Set();
  previews = new Set();
  soundingPreviews = new Set();
  percussion = new Set();
  effects = new Set();
  resumePending = null;
  lastEffect = -Infinity;

  constructor(onState) {
    this.onState = onState;
  }

  ensure() {
    if (this.context?.state === 'closed') this.close();
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) { this.onState('failed'); return false; }
      let context;
      try {
        context = new AudioContext({ latencyHint: 'interactive' });
        this.filter = context.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.filter.frequency.value = 700 + this.tone ** 1.5 * 11000;
        this.compressor = context.createDynamicsCompressor();
        this.compressor.threshold.value = -18;
        this.compressor.ratio.value = 4;
        this.master = context.createGain();
        this.master.gain.value = this.muted ? 0 : this.level * 0.55;
        this.filter.connect(this.compressor).connect(this.master).connect(context.destination);
        this.noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.07), context.sampleRate);
        const samples = this.noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        this.context = context;
        context.onstatechange = () => {
          if (context.state === 'running') {
            this.resumePending = null;
            this.onState('running');
          } else if (context.state === 'closed') {
            this.resumePending = null;
            this.onState('failed');
          } else if (!this.resumePending) this.onState('interrupted');
        };
      } catch {
        void context?.close().catch(() => undefined);
        this.onState('failed');
        return false;
      }
    }
    const context = this.context;
    if (context.state !== 'running' && !this.resumePending) {
      let request;
      try {
        request = context.resume();
      } catch {
        this.onState('failed');
        return false;
      }
      if (context.state !== 'running') {
        this.resumePending = request;
        this.onState('requested');
        const settle = state => {
          if (this.resumePending !== request) return;
          this.resumePending = null;
          this.onState(state);
        };
        request.then(
          () => settle(context.state === 'running' ? 'running' : 'interrupted'),
          () => settle('failed'),
        );
      } else void request.catch(() => undefined);
    }
    if (context.state !== 'running') return false;
    this.resumePending = null;
    this.onState('running');
    return true;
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
    if (this.muted || this.context?.state !== 'running') return;
    this.endNote(id);
    if (this.voices.size >= 32) this.endNote(this.voices.keys().next().value);
    const voice = this.createNoteVoice(midi, timbre, this.context.currentTime);
    voice.timer = setTimeout(() => this.dispose(id, voice), 7200);
    this.voices.set(id, voice);
    this.notifyVoices();
  }

  createNoteVoice(midi, timbre, now, releaseAt = null) {
    const c = this.context;
    const decay = timbre === 'guitar' ? 0.24 : 0.45;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    const limits = [[0.21, 0.008], [0.065, decay], [0.0001, 7]];
    const stopAt = releaseAt === null ? now + 7.1 : releaseAt + 0.18;
    for (const [level, offset] of limits) {
      if (releaseAt === null || now + offset < releaseAt) gain.gain.exponentialRampToValueAtTime(level, now + offset);
    }
    if (releaseAt !== null) {
      gain.gain.exponentialRampToValueAtTime(this.noteLevel(releaseAt - now, decay), releaseAt);
      gain.gain.exponentialRampToValueAtTime(0.0001, releaseAt + 0.16);
    }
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
      oscillator.stop(stopAt);
      nodes.push(oscillator, partial);
    });
    return { midi, gain, nodes, start: now, decay, timer: null };
  }

  noteLevel(elapsed, decay) {
    const [from, to, start, end] = elapsed < 0.008 ? [0.0001, 0.21, 0, 0.008]
      : elapsed < decay ? [0.21, 0.065, 0.008, decay]
      : [0.065, 0.0001, decay, 7];
    return from * (to / from) ** Math.min(1, (elapsed - start) / (end - start));
  }

  endNote(id) {
    const voice = this.voices.get(id);
    if (!voice || !this.context) return;
    this.voices.delete(id);
    this.notifyVoices();
    clearTimeout(voice.timer);
    const now = this.context.currentTime;
    const envelope = voice.gain.gain;
    if (typeof envelope.cancelAndHoldAtTime === 'function') envelope.cancelAndHoldAtTime(now);
    else {
      const elapsed = Math.max(0, now - voice.start);
      envelope.cancelScheduledValues(now);
      envelope.setValueAtTime(this.noteLevel(elapsed, voice.decay), now);
    }
    envelope.exponentialRampToValueAtTime(0.0001, now + 0.16);
    this.releasing.add(voice);
    voice.timer = setTimeout(() => this.dispose(id, voice), 200);
  }

  dispose(id, voice) {
    clearTimeout(voice.timer);
    this.releasing.delete(voice);
    if (this.voices.get(id) === voice) {this.voices.delete(id);this.notifyVoices();}
    voice.nodes.forEach(node => { try { node.stop?.(); } catch {} node.disconnect(); });
    voice.gain.disconnect();
  }

  previewNote(midi, timbre, start, duration, delay) {
    if (this.muted || this.context?.state !== 'running') return;
    const voice = this.createNoteVoice(midi, timbre, start, start + duration / 1000);
    const show = () => {
      this.soundingPreviews.add(voice);
      this.notifyVoices();
    };
    const hide = () => {
      if (this.soundingPreviews.delete(voice)) this.notifyVoices();
    };
    const cancel = () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
      clearTimeout(cleanupTimer);
      hide();
      this.dispose(undefined, voice);
      this.previews.delete(cancel);
    };
    const showTimer = delay ? setTimeout(show, delay) : undefined;
    if (!delay) show();
    const hideTimer = setTimeout(hide, delay + duration);
    const cleanupTimer = setTimeout(cancel, delay + duration + 200);
    this.previews.add(cancel);
  }

  effect(kind = 'press') {
    if (this.muted || !this.feedback || this.context?.state !== 'running') return;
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
    this.trackSource(this.effects, source, filter, gain);
    source.start(now);
    source.stop(now + 0.065);
  }

  beat(accent = false, delay = 0) {
    if (this.muted || !this.ensure()) return;
    this.rhythmClick(this.context.currentTime + Math.max(0, delay), accent ? 3 : 1, this.percussion);
  }

  rhythmClick(now, accent, owner, level = 1) {
    const c = this.context;
    const osc = c.createOscillator(), amp = c.createGain();
    osc.frequency.value = {1: 700, 2: 875, 3: 1050}[accent];
    amp.gain.setValueAtTime(0.1 * level, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(amp).connect(this.master);
    this.trackSource(owner, osc, amp);
    osc.start(now); osc.stop(now + 0.05);
  }

  rhythmNote(now, duration, accent, owner) {
    const c = this.context, osc = c.createOscillator(), amp = c.createGain();
    const strength = {1: 0.42, 2: 0.7, 3: 1}[accent];
    const tail = Math.min(0.045, duration / 3), release = now + duration - tail;
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + Math.min(0.13, duration));
    amp.gain.setValueAtTime(0.36 * strength, now);
    amp.gain.exponentialRampToValueAtTime(0.022 * strength, Math.min(now + 0.18, release));
    amp.gain.setValueAtTime(0.022 * strength, release);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp).connect(this.master);
    this.trackSource(owner, osc, amp);
    osc.start(now);
    osc.stop(now + duration);
  }

  drum() {
    if(this.muted||!this.ensure())return;
    const c=this.context,now=c.currentTime,osc=c.createOscillator(),amp=c.createGain();
    osc.frequency.setValueAtTime(155,now);osc.frequency.exponentialRampToValueAtTime(52,now+.13);
    amp.gain.setValueAtTime(.36,now);amp.gain.exponentialRampToValueAtTime(.0001,now+.24);
    osc.connect(amp).connect(this.master);
    this.trackSource(this.percussion, osc, amp);
    osc.start(now);osc.stop(now+.25);
  }

  trackSource(collection, source, ...nodes) {
    const cleanup = () => {
      collection.delete(cancel);
      source.onended = null;
      source.disconnect();
      nodes.forEach(node => node.disconnect());
    };
    const cancel = () => {
      try { source.stop(); } catch {}
      cleanup();
    };
    collection.add(cancel);
    source.onended = cleanup;
  }

  stopAll() {
    this.stopPreviews();
    for (const voice of this.releasing) this.dispose(undefined, voice);
    for (const [id, voice] of this.voices) this.dispose(id, voice);
    for (const cancel of this.percussion) cancel();
    this.notifyVoices();
  }

  stopPreviews() {
    for (const cancel of this.previews) cancel();
  }

  close() {
    this.stopAll();
    for (const cancel of this.effects) cancel();
    const context = this.context;
    if (!context) return;
    context.onstatechange = null;
    this.context = null;
    this.resumePending = null;
    this.lastEffect = -Infinity;
    this.filter.disconnect();
    this.compressor.disconnect();
    this.master.disconnect();
    if (context.state !== 'closed') void context.close().catch(() => undefined);
  }

  notifyVoices(){
    if(this.notificationPending)return;this.notificationPending=true;
    queueMicrotask(()=>{
      this.notificationPending=false;
      const notes=[...this.voices.values(),...this.soundingPreviews].map(voice=>voice.midi);
      window.dispatchEvent(new CustomEvent('nota-audio-notes',{detail:{notes}}));
    });
  }
}
