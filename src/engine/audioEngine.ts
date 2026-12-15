import { CircuitComponent, SimulationState } from '../types/circuit';

interface MotorVoice {
  mainOsc: OscillatorNode;
  subOsc: OscillatorNode;
  mainFilter: BiquadFilterNode;
  mainGain: GainNode;
  fanSource: AudioBufferSourceNode;
  fanFilter: BiquadFilterNode;
  fanGain: GainNode;
}

interface BuzzerVoice {
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  filter: BiquadFilterNode;
  gain: GainNode;
}

interface CoilHumVoice {
  osc: OscillatorNode;
  gain: GainNode;
}

interface PrevCompSnapshot {
  energized: boolean;
  active: boolean;
  fault?: string;
  count: number;
  elapsedWholeSec: number;
  switchOn: boolean;
  selectorPos: number;
  pressed: boolean;
  trippedAuto: boolean;
  trippedManual: boolean;
  valveSpoolPos: 'center' | 'a' | 'b';
}

export class ElectromechanicalAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private enabled = true;
  private volume = 0.65;

  private motorVoices = new Map<string, MotorVoice>();
  private buzzerVoices = new Map<string, BuzzerVoice>();
  private coilHumVoices = new Map<string, CoilHumVoice>();
  private prevComps = new Map<string, PrevCompSnapshot>();
  private prevShortCount = 0;
  private wasRunning = false;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.silenceContinuousVoices();
    } else {
      this.unlock();
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(enabled ? this.volume : 0, now, 0.03);
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public unlock(): void {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.12;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? this.volume : 0;

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public getRecordingStream(): MediaStream | null {
    if (!this.ctx) {
      this.unlock();
    }
    if (!this.ctx || !this.masterGain) return null;
    if (!this.recordDest) {
      this.recordDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.recordDest);
    }
    return this.recordDest.stream;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Slightly pinked noise for natural mechanical & airflow acoustics
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.22));
    }
    return buffer;
  }

  private ensureReady(): boolean {
    if (!this.enabled) return false;
    if (!this.ctx) {
      this.unlock();
    }
    if (!this.ctx || !this.compressor) return false;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx.state === 'running';
  }

  // Crisp mechanical snap for MCBs, selector switches, limit switches, toggle switches
  public playSwitchSnap(heavy = false): void {
    if (!this.ensureReady() || !this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Sharp transient click
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(heavy ? 1350 : 2100, now);
    bp.Q.value = heavy ? 1.8 : 2.5;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(heavy ? 0.55 : 0.36, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.028 : 0.018));

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.compressor);
    noise.start(now, Math.random() * 0.5, 0.04);

    // Body resonance snap
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 310 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 82 : 140, now + (heavy ? 0.024 : 0.014));

    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(heavy ? 0.42 : 0.25, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.028 : 0.016));

    osc.connect(oGain);
    oGain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  // Momentary pushbutton / E-Stop press & release
  public playPushbutton(pressed: boolean, isEstop = false): void {
    if (!this.ensureReady() || !this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const startFreq = pressed ? (isEstop ? 260 : 420) : isEstop ? 340 : 520;
    const endFreq = pressed ? (isEstop ? 70 : 120) : isEstop ? 110 : 180;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.018);

    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(isEstop ? 0.38 : 0.22, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

    osc.connect(oGain);
    oGain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.025);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = pressed ? 1400 : 1900;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isEstop ? 0.34 : 0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(this.compressor);
    noise.start(now, Math.random() * 0.5, 0.025);
  }

  // Heavy industrial contactor / relay armature clack
  public playContactorClack(pullIn: boolean, heavy = true): void {
    if (!this.ensureReady() || !this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // 1. Iron core / plastic housing thud
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    if (pullIn) {
      osc.frequency.setValueAtTime(heavy ? 185 : 270, now);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 48 : 85, now + (heavy ? 0.036 : 0.022));
    } else {
      osc.frequency.setValueAtTime(heavy ? 240 : 340, now);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 95 : 135, now + 0.02);
    }

    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(pullIn ? (heavy ? 0.58 : 0.35) : heavy ? 0.34 : 0.22, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + (pullIn ? 0.042 : 0.024));

    osc.connect(oGain);
    oGain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.05);

    // 2. Contact closure metallic transient
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(pullIn ? (heavy ? 950 : 1450) : 1850, now);
    bp.Q.value = 1.6;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(pullIn ? (heavy ? 0.48 : 0.28) : 0.24, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (pullIn ? 0.028 : 0.018));

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.compressor);
    noise.start(now, Math.random() * 0.5, 0.04);

    // 3. Subtle secondary contact bounce for heavy AC-3 contactor pull-in
    if (pullIn && heavy) {
      const t2 = now + 0.012;
      const bounce = this.ctx.createOscillator();
      bounce.type = 'sine';
      bounce.frequency.setValueAtTime(320, t2);
      bounce.frequency.exponentialRampToValueAtTime(110, t2 + 0.015);
      const bGain = this.ctx.createGain();
      bGain.gain.setValueAtTime(0.22, t2);
      bGain.gain.exponentialRampToValueAtTime(0.001, t2 + 0.018);
      bounce.connect(bGain);
      bGain.connect(this.compressor);
      bounce.start(t2);
      bounce.stop(t2 + 0.022);
    }
  }

  // Breaker / Overload / Fuse trip snap
  public playTripSnap(): void {
    if (!this.ensureReady() || !this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.048);

    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(0.55, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(oGain);
    oGain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.06);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1600;
    bp.Q.value = 1.1;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.55, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.compressor);
    noise.start(now, Math.random() * 0.5, 0.045);
  }

  // Timer tick or Counter impulse click
  public playRelayTick(bright = false): void {
    if (!this.ensureReady() || !this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(bright ? 1950 : 1200, now);
    osc.frequency.exponentialRampToValueAtTime(bright ? 620 : 380, now + 0.01);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(bright ? 0.14 : 0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.015);
  }

  // Short-circuit electrical arc pop
  public playShortArc(): void {
    if (!this.ensureReady() || !this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 0.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(this.compressor);
    noise.start(now, Math.random() * 0.4, 0.075);
  }

  // Refrigerant solenoid / 4-way reversing valve clack + pressure equalization hiss
  public playValveWhoosh(reversing = false): void {
    if (!this.ensureReady() || !this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Metallic solenoid plunger snap
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(reversing ? 280 : 380, now);
    osc.frequency.exponentialRampToValueAtTime(reversing ? 75 : 110, now + 0.025);
    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(0.38, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(oGain);
    oGain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.035);

    // Brief refrigerant gas equalization whoosh
    const dur = reversing ? 0.22 : 0.14;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(reversing ? 2600 : 2100, now);
    bp.frequency.exponentialRampToValueAtTime(750, now + dur);
    bp.Q.value = 1.4;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.01, now);
    nGain.gain.linearRampToValueAtTime(reversing ? 0.26 : 0.16, now + 0.02);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.compressor);
    noise.start(now, Math.random() * 0.5, dur + 0.02);
  }

  // Pneumatic directional valve exhaust hiss + spool clack
  public playPneumaticHiss(heavy = false): void {
    if (!this.ensureReady() || !this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 240 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.022);
    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(0.3, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);
    osc.connect(oGain);
    oGain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.03);

    const dur = heavy ? 0.24 : 0.16;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2200, now);
    hp.frequency.exponentialRampToValueAtTime(1100, now + dur);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.01, now);
    nGain.gain.linearRampToValueAtTime(heavy ? 0.28 : 0.2, now + 0.015);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(this.compressor);
    noise.start(now, Math.random() * 0.5, dur + 0.02);
  }

  private getOrCreateMotorVoice(compId: string): MotorVoice | null {
    if (!this.ensureReady() || !this.ctx || !this.compressor || !this.noiseBuffer) return null;
    const existing = this.motorVoices.get(compId);
    if (existing) return existing;

    const now = this.ctx.currentTime;
    const mainOsc = this.ctx.createOscillator();
    mainOsc.type = 'sawtooth';
    mainOsc.frequency.value = 50;

    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.value = 100;

    const mainFilter = this.ctx.createBiquadFilter();
    mainFilter.type = 'lowpass';
    mainFilter.frequency.value = 180;
    mainFilter.Q.value = 2.4;

    const mainGain = this.ctx.createGain();
    mainGain.gain.setValueAtTime(0, now);

    mainOsc.connect(mainFilter);
    subOsc.connect(mainFilter);
    mainFilter.connect(mainGain);
    mainGain.connect(this.compressor);

    const fanSource = this.ctx.createBufferSource();
    fanSource.buffer = this.noiseBuffer;
    fanSource.loop = true;

    const fanFilter = this.ctx.createBiquadFilter();
    fanFilter.type = 'bandpass';
    fanFilter.frequency.value = 420;
    fanFilter.Q.value = 1.2;

    const fanGain = this.ctx.createGain();
    fanGain.gain.setValueAtTime(0, now);

    fanSource.connect(fanFilter);
    fanFilter.connect(fanGain);
    fanGain.connect(this.compressor);

    mainOsc.start(now);
    subOsc.start(now);
    fanSource.start(now, Math.random());

    const voice: MotorVoice = {
      mainOsc,
      subOsc,
      mainFilter,
      mainGain,
      fanSource,
      fanFilter,
      fanGain,
    };
    this.motorVoices.set(compId, voice);
    return voice;
  }

  private getOrCreateBuzzerVoice(compId: string): BuzzerVoice | null {
    if (!this.ensureReady() || !this.ctx || !this.compressor) return null;
    const existing = this.buzzerVoices.get(compId);
    if (existing) return existing;

    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 1850;

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.value = 925;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1750;
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);

    osc1.start(now);
    osc2.start(now);

    const voice: BuzzerVoice = { osc1, osc2, filter, gain };
    this.buzzerVoices.set(compId, voice);
    return voice;
  }

  private getOrCreateCoilHumVoice(compId: string): CoilHumVoice | null {
    if (!this.ensureReady() || !this.ctx || !this.compressor) return null;
    const existing = this.coilHumVoices.get(compId);
    if (existing) return existing;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 100; // 2x 50Hz AC magnetostriction hum

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 210;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);

    const voice: CoilHumVoice = { osc, gain };
    this.coilHumVoices.set(compId, voice);
    return voice;
  }

  private silenceContinuousVoices(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const v of this.motorVoices.values()) {
      v.mainGain.gain.setTargetAtTime(0, now, 0.04);
      v.fanGain.gain.setTargetAtTime(0, now, 0.04);
    }
    for (const b of this.buzzerVoices.values()) {
      b.gain.gain.setTargetAtTime(0, now, 0.03);
    }
    for (const h of this.coilHumVoices.values()) {
      h.gain.gain.setTargetAtTime(0, now, 0.03);
    }
  }

  public syncSimulation(components: CircuitComponent[], simState: SimulationState): void {
    if (!simState.running) {
      if (this.wasRunning) {
        this.silenceContinuousVoices();
        this.wasRunning = false;
      }
      this.prevComps.clear();
      this.prevShortCount = 0;
      return;
    }

    const justStarted = !this.wasRunning;
    this.wasRunning = true;

    if (!this.enabled) {
      this.silenceContinuousVoices();
      return;
    }

    if (!this.ensureReady() || !this.ctx) {
      return;
    }

    const now = this.ctx.currentTime;
    const activeMotorIds = new Set<string>();
    const activeBuzzerIds = new Set<string>();
    const activeHumIds = new Set<string>();

    if (simState.shortCircuits.length > this.prevShortCount && !justStarted) {
      this.playShortArc();
    }
    this.prevShortCount = simState.shortCircuits.length;

    for (const c of components) {
      const rt = simState.components[c.id];
      const energized = Boolean(rt?.energized);
      const active = Boolean(rt?.active);
      const fault = rt?.fault;
      const count = rt?.count ?? 0;
      const elapsedWholeSec = Math.floor(rt?.elapsedSeconds ?? 0);
      const switchOn = simState.interactive.switches[c.id] !== false;
      const selectorPos = simState.interactive.selectorPositions[c.id] ?? 0;
      const pressed = Boolean(simState.interactive.pressedButtons[c.id]);
      const trippedAuto = Boolean(simState.interactive.trippedAuto?.[c.id]);
      const trippedManual = Boolean(simState.interactive.trippedManual?.[c.id]);
      const valveSpoolPos: 'center' | 'a' | 'b' = rt?.valveSpoolPos ?? 'b';

      const prev = this.prevComps.get(c.id);

      if (!justStarted && prev) {
        // 1. Contactors & Relays pull-in / release
        if (c.type === 'contactor_coil' || c.type === 'contactor_poles' || c.type === 'relay_coil') {
          const isHeavy = c.type !== 'relay_coil';
          if (energized !== prev.energized) {
            this.playContactorClack(energized, isHeavy);
          }
        }

        // 2. Breakers & Fuses & Overload trips
        if (c.type === 'mcb_3p' || c.type === 'mcb_1p' || c.type === 'fuse') {
          if ((trippedAuto && !prev.trippedAuto) || (trippedManual && !prev.trippedManual)) {
            this.playTripSnap();
          } else if (switchOn !== prev.switchOn) {
            this.playSwitchSnap(true);
          }
        }

        if (c.type === 'overload_power') {
          if (fault === 'overload_tripped' && prev.fault !== 'overload_tripped') {
            this.playTripSnap();
          } else if (prev.fault === 'overload_tripped' && !fault) {
            this.playSwitchSnap(false);
          }
        }

        // 3. Switches, Selector, Sensors, Thermostat, HVAC switches, Pressure switch
        if (c.type === 'selector_switch' && selectorPos !== prev.selectorPos) {
          this.playSwitchSnap(false);
        } else if (
          (c.type === 'limit_switch_no' ||
            c.type === 'limit_switch_nc' ||
            c.type === 'float_switch' ||
            c.type === 'proximity_sensor' ||
            c.type === 'thermostat' ||
            c.type === 'bimetal_thermostat' ||
            c.type === 'hp_lp_switch' ||
            c.type === 'pressure_switch') &&
          active !== prev.active
        ) {
          this.playSwitchSnap(c.type === 'hp_lp_switch' || c.type === 'pressure_switch');
        }

        // 3b. HVAC Valves, PTC Relay & Defrost Timer
        if ((c.type === 'solenoid_valve' || c.type === 'four_way_valve') && energized !== prev.energized) {
          this.playValveWhoosh(c.type === 'four_way_valve');
        }
        if (
          (c.type === 'valve_3_2_sol' ||
            c.type === 'valve_5_2_sol' ||
            c.type === 'valve_5_2_dbl' ||
            c.type === 'valve_manual') &&
          valveSpoolPos !== prev.valveSpoolPos
        ) {
          this.playPneumaticHiss(c.type === 'valve_5_2_dbl' || c.type === 'valve_5_2_sol');
        }
        if (c.type === 'valve_4_3_hyd' && valveSpoolPos !== prev.valveSpoolPos) {
          this.playContactorClack(valveSpoolPos !== 'center', true);
        }
        if (c.type === 'ptc_relay' && active !== prev.active) {
          this.playRelayTick(true);
        }
        if (c.type === 'defrost_timer') {
          if (active !== prev.active) {
            this.playContactorClack(active, false);
          } else if (energized && elapsedWholeSec > prev.elapsedWholeSec && elapsedWholeSec % 2 === 0) {
            this.playRelayTick(false);
          }
        }

        // 4. Pushbuttons & E-Stop
        if (c.type === 'pushbutton_no' || c.type === 'pushbutton_nc' || c.type === 'estop_nc') {
          if (pressed !== prev.pressed) {
            this.playPushbutton(pressed, c.type === 'estop_nc');
          }
        }

        // 5. Timers & Counters
        if (c.type === 'timer_on' || c.type === 'timer_off') {
          if (active !== prev.active) {
            this.playContactorClack(active, false);
          } else if (energized && !active && elapsedWholeSec > prev.elapsedWholeSec) {
            this.playRelayTick(false);
          }
        }
        if (c.type === 'counter') {
          if (count > prev.count) {
            this.playRelayTick(true);
          }
          if (active && !prev.active) {
            this.playContactorClack(true, false);
          }
        }
      }

      this.prevComps.set(c.id, {
        energized,
        active,
        fault,
        count,
        elapsedWholeSec,
        switchOn,
        selectorPos,
        pressed,
        trippedAuto,
        trippedManual,
        valveSpoolPos,
      });

      // Continuous Sound Voices
      if (
        c.type === 'motor_3ph' ||
        c.type === 'motor_3ph_sd' ||
        c.type === 'motor_1ph' ||
        c.type === 'servo_motor' ||
        c.type === 'stepper_motor'
      ) {
        const rpm = rt?.rpm ?? 0;
        if (energized || rpm > 8) {
          activeMotorIds.add(c.id);
          const mv = this.getOrCreateMotorVoice(c.id);
          if (mv) {
            const isServo = c.type === 'servo_motor';
            const isStepper = c.type === 'stepper_motor';
            const rpmRatio = Math.min(1.5, Math.max(0, rpm / 1450));
            const load = c.props.loadFactor ?? 1.0;
            const stalled = fault === 'motor_stall' || (!isStepper && energized && rpm < 35);
            const kwScale = Math.min(1.35, 0.7 + (c.props.ratedPowerKw ?? 3) * 0.05);

            // Pitch follows RPM smoothly + AC fundamental hum (or stepper pulse pitch)
            const baseFreq = isStepper
              ? Math.max(55, Math.min(480, 65 + rpm * 0.9))
              : isServo
              ? 75 + rpmRatio * 140
              : stalled
              ? 49
              : 36 + rpmRatio * 84;
            const subFreq = stalled ? 98 : baseFreq * (isStepper ? 1.5 : 2.02);
            mv.mainOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
            mv.subOsc.frequency.setTargetAtTime(subFreq, now, 0.06);

            const filterFreq = energized
              ? stalled
                ? 240
                : isStepper
                ? 260 + rpmRatio * 420
                : 150 + rpmRatio * 290 * Math.min(1.3, 0.8 + load * 0.25)
              : 90 + rpmRatio * 180;
            mv.mainFilter.frequency.setTargetAtTime(filterFreq, now, 0.06);

            const starAtten = rt?.windingMode === 'star' ? 0.72 : 1.0;
            const humLevel = energized
              ? (isStepper ? (active ? 0.065 : 0.022) : stalled ? 0.14 : (0.055 + rpmRatio * 0.065) * starAtten) * kwScale
              : rpmRatio * 0.032;
            mv.mainGain.gain.setTargetAtTime(humLevel, now, 0.05);

            mv.fanFilter.frequency.setTargetAtTime(240 + rpmRatio * 680, now, 0.07);
            const fanLevel = isStepper ? 0.01 : Math.pow(rpmRatio, 1.35) * 0.13 * kwScale;
            mv.fanGain.gain.setTargetAtTime(fanLevel, now, 0.06);
          }
        }
      } else if (c.type === 'vfd_inverter' || c.type === 'servo_drive') {
        if (active) {
          activeMotorIds.add(c.id);
          const mv = this.getOrCreateMotorVoice(c.id);
          if (mv) {
            const hz = rt?.outputFreqHz ?? 50;
            mv.mainOsc.frequency.setTargetAtTime(140 + hz * 2.5, now, 0.06);
            mv.subOsc.frequency.setTargetAtTime(320 + hz * 4, now, 0.06);
            mv.mainFilter.frequency.setTargetAtTime(420, now, 0.06);
            mv.mainGain.gain.setTargetAtTime(0.022, now, 0.05);
            mv.fanFilter.frequency.setTargetAtTime(650, now, 0.07);
            mv.fanGain.gain.setTargetAtTime(0.035, now, 0.06);
          }
        }
      } else if (
        c.type === 'compressor_1ph' ||
        c.type === 'compressor_3ph' ||
        c.type === 'compressor_inverter'
      ) {
        const rpm = rt?.rpm ?? 0;
        if (energized || rpm > 12) {
          activeMotorIds.add(c.id);
          const mv = this.getOrCreateMotorVoice(c.id);
          if (mv) {
            const isInv = c.type === 'compressor_inverter';
            const nomRpm = isInv ? 3600 : 2900;
            const rpmRatio = Math.min(1.25, Math.max(0, rpm / nomRpm));
            const stalled = Boolean(fault && energized);
            const kwScale = Math.min(1.4, 0.75 + (c.props.ratedPowerKw ?? 2) * 0.06);

            const baseFreq = stalled
              ? 50
              : isInv
              ? 64 + rpmRatio * 135
              : 38 + rpmRatio * 74;
            const subFreq = isInv ? baseFreq * 1.5 : baseFreq * 2.0;
            mv.mainOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
            mv.subOsc.frequency.setTargetAtTime(subFreq, now, 0.06);

            mv.mainFilter.frequency.setTargetAtTime(
              stalled ? 310 : isInv ? 240 + rpmRatio * 420 : 140 + rpmRatio * 190,
              now,
              0.06
            );

            const humLevel = energized
              ? (stalled ? 0.17 : isInv ? 0.045 + rpmRatio * 0.05 : 0.08 + rpmRatio * 0.06) * kwScale
              : rpmRatio * 0.025;
            mv.mainGain.gain.setTargetAtTime(humLevel, now, 0.05);

            // Sealed compressors have subtle gas-flow sound rather than open fan noise
            mv.fanFilter.frequency.setTargetAtTime(520 + rpmRatio * 600, now, 0.08);
            mv.fanGain.gain.setTargetAtTime(active ? rpmRatio * 0.032 : 0, now, 0.06);
          }
        }
      } else if (c.type === 'condenser_fan' || c.type === 'evaporator_fan') {
        const rpm = rt?.rpm ?? 0;
        if (energized || rpm > 10) {
          activeMotorIds.add(c.id);
          const mv = this.getOrCreateMotorVoice(c.id);
          if (mv) {
            const rpmRatio = Math.min(1.1, Math.max(0, rpm / 1400));
            const isCond = c.type === 'condenser_fan';
            mv.mainOsc.frequency.setTargetAtTime(42 + rpmRatio * 55, now, 0.07);
            mv.subOsc.frequency.setTargetAtTime(90 + rpmRatio * 110, now, 0.07);
            mv.mainFilter.frequency.setTargetAtTime(160 + rpmRatio * 180, now, 0.07);
            mv.mainGain.gain.setTargetAtTime(energized ? (isCond ? 0.032 : 0.022) : 0.01, now, 0.06);

            mv.fanFilter.frequency.setTargetAtTime((isCond ? 300 : 420) + rpmRatio * 740, now, 0.07);
            const fanLevel = Math.pow(rpmRatio, 1.25) * (isCond ? 0.16 : 0.11);
            mv.fanGain.gain.setTargetAtTime(fanLevel, now, 0.06);
          }
        }
      } else if (c.type === 'ac_split_unit' || c.type === 'fridge_unit') {
        const rpm = rt?.rpm ?? 0;
        if (active || rpm > 10) {
          activeMotorIds.add(c.id);
          const mv = this.getOrCreateMotorVoice(c.id);
          if (mv) {
            const isAc = c.type === 'ac_split_unit';
            const rpmRatio = Math.min(1.1, Math.max(0, rpm / (isAc ? 1420 : 2850)));
            mv.mainOsc.frequency.setTargetAtTime(isAc ? 42 + rpmRatio * 66 : 44 + rpmRatio * 52, now, 0.06);
            mv.subOsc.frequency.setTargetAtTime(isAc ? 90 + rpmRatio * 130 : 96 + rpmRatio * 100, now, 0.06);
            mv.mainFilter.frequency.setTargetAtTime(isAc ? 170 + rpmRatio * 220 : 140 + rpmRatio * 120, now, 0.06);
            mv.mainGain.gain.setTargetAtTime(active ? (isAc ? 0.07 : 0.045) : 0.015, now, 0.06);

            mv.fanFilter.frequency.setTargetAtTime(340 + rpmRatio * 680, now, 0.07);
            mv.fanGain.gain.setTargetAtTime(rpmRatio * (isAc ? 0.12 : 0.03), now, 0.06);
          }
        }
      } else if (
        c.type === 'air_compressor' ||
        c.type === 'hydraulic_pump' ||
        c.type === 'hydraulic_motor'
      ) {
        const rpm = Math.abs(rt?.rpm ?? 0);
        if (active || rpm > 12) {
          activeMotorIds.add(c.id);
          const mv = this.getOrCreateMotorVoice(c.id);
          if (mv) {
            const isAir = c.type === 'air_compressor';
            const isHydPump = c.type === 'hydraulic_pump';
            const rpmRatio = Math.min(1.15, Math.max(0, rpm / 1450));
            const baseFreq = isAir ? 34 + rpmRatio * 56 : isHydPump ? 48 + rpmRatio * 72 : 54 + rpmRatio * 88;
            mv.mainOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
            mv.subOsc.frequency.setTargetAtTime(baseFreq * (isAir ? 2.0 : 1.5), now, 0.06);
            mv.mainFilter.frequency.setTargetAtTime(
              isAir ? 180 + rpmRatio * 240 : 140 + rpmRatio * 210,
              now,
              0.06
            );
            mv.mainGain.gain.setTargetAtTime(
              active ? (isAir ? 0.095 : 0.068) : 0.02,
              now,
              0.05
            );
            mv.fanFilter.frequency.setTargetAtTime(isAir ? 480 + rpmRatio * 520 : 280, now, 0.07);
            mv.fanGain.gain.setTargetAtTime(isAir ? rpmRatio * 0.08 : rpmRatio * 0.02, now, 0.06);
          }
        }
      } else if (c.type === 'buzzer') {
        if (energized) {
          activeBuzzerIds.add(c.id);
          const bv = this.getOrCreateBuzzerVoice(c.id);
          if (bv) {
            const pulseOn = Math.floor(simState.simTimeSeconds * 3.5) % 2 === 0;
            bv.gain.gain.setTargetAtTime(pulseOn ? 0.12 : 0.045, now, 0.025);
          }
        }
      } else if (
        c.type === 'contactor_coil' ||
        c.type === 'contactor_poles' ||
        c.type === 'solenoid_valve' ||
        c.type === 'valve_3_2_sol' ||
        c.type === 'valve_5_2_sol' ||
        c.type === 'valve_5_2_dbl' ||
        c.type === 'valve_4_3_hyd'
      ) {
        const coilV = c.props.coilVoltage ?? '220V AC';
        if (energized && !coilV.includes('DC')) {
          activeHumIds.add(c.id);
          const hv = this.getOrCreateCoilHumVoice(c.id);
          if (hv) {
            hv.gain.gain.setTargetAtTime(c.type.startsWith('valve_') || c.type === 'solenoid_valve' ? 0.009 : 0.014, now, 0.04);
          }
        }
      }
    }

    // Silence any voices no longer active
    for (const [id, v] of this.motorVoices.entries()) {
      if (!activeMotorIds.has(id)) {
        v.mainGain.gain.setTargetAtTime(0, now, 0.05);
        v.fanGain.gain.setTargetAtTime(0, now, 0.05);
      }
    }
    for (const [id, b] of this.buzzerVoices.entries()) {
      if (!activeBuzzerIds.has(id)) {
        b.gain.gain.setTargetAtTime(0, now, 0.03);
      }
    }
    for (const [id, h] of this.coilHumVoices.entries()) {
      if (!activeHumIds.has(id)) {
        h.gain.gain.setTargetAtTime(0, now, 0.03);
      }
    }
  }

  public dispose(): void {
    this.silenceContinuousVoices();
    for (const v of this.motorVoices.values()) {
      try {
        v.mainOsc.stop();
        v.subOsc.stop();
        v.fanSource.stop();
      } catch {
        // already stopped
      }
    }
    for (const b of this.buzzerVoices.values()) {
      try {
        b.osc1.stop();
        b.osc2.stop();
      } catch {
        // already stopped
      }
    }
    for (const h of this.coilHumVoices.values()) {
      try {
        h.osc.stop();
      } catch {
        // already stopped
      }
    }
    this.motorVoices.clear();
    this.buzzerVoices.clear();
    this.coilHumVoices.clear();
    this.recordDest = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const soundEngine = new ElectromechanicalAudioEngine();
