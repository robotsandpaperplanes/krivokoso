function param(value = 0) {
  return {
    value,
    setTargetAtTime(next, time, smoothing) { this.value = next; this.target = [next, time, smoothing]; },
    setValueAtTime(next, time) { this.initial = [next, time]; },
    ramps: [],
    exponentialRampToValueAtTime(next, time) { this.ramps.push([next, time]); },
    cancelAndHoldAtTime() {},
  };
}

function audioNode(attributes = {}) {
  return {
    ...attributes,
    connect(target) { this.connection = target; return target; },
    disconnect() { this.connection = null; },
    start(time) { this.startTime = time; },
    stop(time) { this.stopTime = time ?? 0; },
  };
}

export function fakeBrowser(t) {
  const contexts = [];
  const activation = { isActive: false };
  class FakeAudioContext {
    currentTime = 0;
    state = 'suspended';
    sampleRate = 48000;
    destination = {};
    gains = [];
    oscillators = [];
    cues = [];

    constructor() { contexts.push(this); }
    async resume() { this.state = 'running'; }
    async close() { this.state = 'closed'; }
    createGain() {
      const node = audioNode({ gain: param() });
      this.gains.push(node);
      return node;
    }
    createBiquadFilter() { return audioNode({ frequency: param(), Q: param() }); }
    createDynamicsCompressor() { return audioNode({ ratio: param(), threshold: param() }); }
    createBuffer(channels, length, rate) { return { channels, length, rate, getChannelData: () => new Float32Array(length) }; }
    createBufferSource() {
      const node = audioNode();
      this.cues.push(node);
      return node;
    }
    createOscillator() {
      const node = audioNode({ frequency: param() });
      this.oscillators.push(node);
      return node;
    }
  }
  const window = Object.assign(new EventTarget(), { AudioContext: FakeAudioContext });
  const document = Object.assign(new EventTarget(), { hidden: false });
  for (const [key, value] of Object.entries({ window, document, navigator: { userActivation: activation } })) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : Reflect.deleteProperty(globalThis, key));
  }
  t.mock.timers.enable({ apis: ['setTimeout'] });
  return { window, document, activation, contexts };
}
