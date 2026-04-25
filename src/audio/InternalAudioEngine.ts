import * as Tone from "tone";
import type { ControlValues } from "../types";

const CHORDS = [
  ["C4", "D#4", "G4", "A#4"],
  ["G3", "A#3", "D4", "F4"],
  ["A#3", "D4", "F4", "A4"],
  ["F3", "A3", "C4", "D#4"],
];

const BASS_PATTERN = [
  "C2",
  null,
  "C2",
  "G1",
  "G1",
  null,
  "A#1",
  "A#1",
];

const DRUM_STEPS = 16;
const KICK_PATTERN = [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0];
const CLAP_PATTERN = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
const HAT_PATTERN = [0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1];

export class InternalAudioEngine {
  private started = false;
  private drumStep = 0;
  private bassStep = 0;
  private chordStep = 0;

  private readonly drumsBus = new Tone.Gain(0.72);
  private readonly bassBus = new Tone.Gain(0.56);
  private readonly synthBus = new Tone.Gain(0.42);
  private readonly delaySend = new Tone.Gain(0.18);
  private readonly filter = new Tone.Filter(1400, "lowpass");
  private readonly delay = new Tone.PingPongDelay("8n", 0.22);
  private readonly tremolo = new Tone.Tremolo({
    frequency: 7,
    depth: 1,
    spread: 0,
    wet: 0,
  }).start();
  private readonly compressor = new Tone.Compressor(-18, 3);
  private readonly kick = new Tone.MembraneSynth({
    pitchDecay: 0.025,
    octaves: 8,
    envelope: {
      attack: 0.001,
      decay: 0.36,
      sustain: 0,
      release: 0.05,
    },
  });
  private readonly hat = new Tone.NoiseSynth({
    noise: { type: "white" },
    envelope: {
      attack: 0.001,
      decay: 0.08,
      sustain: 0,
      release: 0.02,
    },
  });
  private readonly clap = new Tone.NoiseSynth({
    noise: { type: "pink" },
    envelope: {
      attack: 0.001,
      decay: 0.2,
      sustain: 0,
      release: 0.04,
    },
  });
  private readonly bass = new Tone.MonoSynth({
    oscillator: { type: "square" },
    filter: { Q: 3, type: "lowpass", rolloff: -24 },
    envelope: {
      attack: 0.01,
      decay: 0.16,
      sustain: 0.35,
      release: 0.2,
    },
    filterEnvelope: {
      attack: 0.001,
      decay: 0.25,
      sustain: 0.25,
      release: 0.2,
      baseFrequency: 120,
      octaves: 2.4,
    },
  });
  private readonly synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "sawtooth6" },
    envelope: {
      attack: 0.03,
      decay: 0.22,
      sustain: 0.45,
      release: 0.5,
    },
  });

  constructor() {
    this.kick.connect(this.drumsBus);
    this.hat.connect(this.drumsBus);
    this.clap.connect(this.drumsBus);
    this.bass.connect(this.bassBus);
    this.synth.connect(this.synthBus);

    this.drumsBus.connect(this.filter);
    this.bassBus.connect(this.filter);
    this.synthBus.connect(this.filter);

    this.drumsBus.connect(this.delaySend);
    this.synthBus.connect(this.delaySend);
    this.delaySend.connect(this.delay);
    this.delay.connect(this.filter);

    this.filter.chain(this.tremolo, this.compressor, Tone.Destination);

    this.delay.wet.value = 0.16;
    this.filter.frequency.value = 1450;
    this.kick.volume.value = -4;
    this.hat.volume.value = -18;
    this.clap.volume.value = -14;
    this.bass.volume.value = -9;
    this.synth.volume.value = -14;
  }

  async start(): Promise<void> {
    if (this.started) {
      return;
    }

    await Tone.start();

    const transport = Tone.getTransport();
    transport.bpm.value = 122;
    transport.swing = 0.08;
    transport.swingSubdivision = "8n";

    this.scheduleTransport(transport);
    transport.start();
    this.started = true;
  }

  applyControls(controls: ControlValues): void {
    if (!this.started) {
      return;
    }

    this.drumsBus.gain.rampTo(controls.drumsLevel, 0.08);
    this.bassBus.gain.rampTo(controls.bassLevel, 0.08);
    this.synthBus.gain.rampTo(controls.synthLevel, 0.08);
    this.delay.wet.rampTo(0.04 + controls.fxWet * 0.62, 0.12);
    this.delay.feedback.rampTo(0.1 + controls.fxWet * 0.35, 0.12);
    this.filter.frequency.rampTo(180 + controls.filterCutoff * 6400, 0.12);
    this.tremolo.wet.rampTo(controls.stutterAmount * 0.92, 0.06);
    this.tremolo.frequency.rampTo(4 + controls.stutterAmount * 18, 0.06);
  }

  private scheduleTransport(
    transport: ReturnType<typeof Tone.getTransport>,
  ): void {
    transport.scheduleRepeat((time) => {
      const step = this.drumStep % DRUM_STEPS;

      if (KICK_PATTERN[step]) {
        this.kick.triggerAttackRelease("C1", "8n", time);
      }

      if (HAT_PATTERN[step]) {
        this.hat.triggerAttackRelease("16n", time, 0.5);
      }

      if (CLAP_PATTERN[step]) {
        this.clap.triggerAttackRelease("16n", time, 0.8);
      }

      this.drumStep += 1;
    }, "16n");

    transport.scheduleRepeat((time) => {
      const note = BASS_PATTERN[this.bassStep % BASS_PATTERN.length];
      if (note) {
        this.bass.triggerAttackRelease(note, "8n", time, 0.7);
      }
      this.bassStep += 1;
    }, "8n");

    transport.scheduleRepeat((time) => {
      const chord = CHORDS[this.chordStep % CHORDS.length];
      this.synth.triggerAttackRelease(chord, "1m", time, 0.5);
      this.chordStep += 1;
    }, "1m");
  }
}
