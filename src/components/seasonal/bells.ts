// Bell sounds synthesized with the Web Audio API, so there are no audio files
// to download or license. Both melodies are in the public domain.

type Note = [frequency: number, startsAtSeconds: number];

const B3 = 246.94;
const E4 = 329.63;
const Fs4 = 369.99;
const Gs4 = 415.3;
const C5 = 523.25;
const D5 = 587.33;
const E5 = 659.25;
const F5 = 698.46;
const G5 = 783.99;

/** Turns [frequency, beats] pairs into timed notes. */
function sequence(steps: [number, number][], beat: number): Note[] {
  let time = 0;
  return steps.map(([frequency, beats]) => {
    const note: Note = [frequency, time];
    time += beats * beat;
    return note;
  });
}

const JINGLE_BELLS = sequence(
  [
    [E5, 1], [E5, 1], [E5, 2],
    [E5, 1], [E5, 1], [E5, 2],
    [E5, 1], [G5, 1], [C5, 1.5], [D5, 0.5], [E5, 4],
    [F5, 1], [F5, 1], [F5, 1.5], [F5, 0.5],
    [F5, 1], [E5, 1], [E5, 1], [E5, 0.5], [E5, 0.5],
    [G5, 1], [G5, 1], [F5, 1], [D5, 1], [C5, 4],
  ],
  0.22,
);

// The Westminster Quarters, as rung by Big Ben on the hour.
const BIG_BEN = sequence(
  [
    [E4, 1], [Gs4, 1], [Fs4, 1], [B3, 2],
    [E4, 1], [Fs4, 1], [Gs4, 1], [E4, 2],
    [Gs4, 1], [E4, 1], [Fs4, 1], [B3, 2],
    [B3, 1], [Fs4, 1], [Gs4, 1], [E4, 3],
  ],
  0.6,
);

export type Melody = "jingle" | "bigben" | "midnight";

const MELODIES: Record<Melody, { notes: Note[]; ring: number }> = {
  jingle: { notes: JINGLE_BELLS, ring: 1.1 },
  bigben: { notes: BIG_BEN, ring: 2.6 },
  // The full chime followed by twelve strikes of the hour bell.
  midnight: {
    notes: [
      ...BIG_BEN,
      ...Array.from({ length: 12 }, (_, i): Note => [E4 / 2, 13 + i * 1.8]),
    ],
    ring: 2.8,
  },
};

// [frequency ratio, loudness, decay multiplier] — the slightly inharmonic
// overtones are what make a tone read as a bell rather than a beep.
const PARTIALS = [
  [0.5, 0.25, 1.2],
  [1, 1, 1],
  [2, 0.45, 0.6],
  [2.76, 0.25, 0.4],
  [5.4, 0.1, 0.2],
];

let context: AudioContext | null = null;
let output: GainNode | null = null;

export function stopBells() {
  output?.disconnect();
  output = null;
}

/**
 * Resolves once the browser lets the page make sound; until then it stays
 * pending. Call it from a click or key handler to unlock audio.
 */
export function unlockBells(): Promise<void> {
  context ??= new AudioContext();
  return context.resume();
}

export function playBells(melody: Melody) {
  context ??= new AudioContext();
  void context.resume();
  stopBells();

  output = context.createGain();
  output.gain.value = 0.16;
  output.connect(context.destination);

  const { notes, ring } = MELODIES[melody];
  const start = context.currentTime + 0.05;

  for (const [frequency, at] of notes) {
    for (const [ratio, loudness, decay] of PARTIALS) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const from = start + at;
      const to = from + ring * decay;

      oscillator.frequency.value = frequency * ratio;
      envelope.gain.setValueAtTime(0.0001, from);
      envelope.gain.exponentialRampToValueAtTime(loudness, from + 0.008);
      envelope.gain.exponentialRampToValueAtTime(0.0001, to);

      oscillator.connect(envelope).connect(output);
      oscillator.start(from);
      oscillator.stop(to);
    }
  }
}
