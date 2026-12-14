/**
 * Tiny generative "music box" built with the Web Audio API.
 * No audio files needed – a soft Am–F–C–G lullaby that loops forever.
 */

let ac: AudioContext | null = null;
let master: GainNode | null = null;
let timer = 0;
let playing = false;
let nextTime = 0;
let step = 0;
let listening = false;

const STEP = 0.36; // seconds per eighth-note
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

const CHORDS = [
  [57, 60, 64, 69], // Am
  [53, 57, 60, 65], // F
  [48, 55, 60, 64], // C
  [55, 59, 62, 67], // G
];
const ARP = [0, 1, 2, 3, 2, 1, 2, 1];
const MELODY = [
  [76, 0, 0, 72, 0, 0, 74, 0],
  [77, 0, 0, 74, 0, 0, 72, 0],
  [76, 0, 79, 0, 0, 76, 0, 0],
  [74, 0, 0, 71, 0, 74, 0, 0],
];

function pluck(freq: number, time: number, vol: number, dur: number) {
  if (!ac || !master) return;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(vol, time + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  g.connect(master);

  const o = ac.createOscillator();
  o.type = "sine";
  o.frequency.value = freq;
  o.connect(g);
  o.start(time);
  o.stop(time + dur + 0.05);

  // bright "tine" overtone for the music-box feel
  const o2 = ac.createOscillator();
  const g2 = ac.createGain();
  o2.type = "triangle";
  o2.frequency.value = freq * 3;
  g2.gain.value = 0.18;
  o2.connect(g2);
  g2.connect(g);
  o2.start(time);
  o2.stop(time + dur * 0.5);
}

function schedule() {
  if (!ac) return;
  while (nextTime < ac.currentTime + 0.35) {
    const bar = Math.floor(step / 8) % CHORDS.length;
    const i = step % 8;
    const chord = CHORDS[bar];
    pluck(midi(chord[ARP[i]]), nextTime, 0.16, 1.6);
    if (i === 0) pluck(midi(chord[0] - 12), nextTime, 0.14, 2.6);
    const m = MELODY[bar][i];
    if (m) pluck(midi(m), nextTime, 0.11, 2.2);
    nextTime += STEP;
    step++;
  }
}

function onVisibility() {
  if (!ac) return;
  if (document.hidden) void ac.suspend();
  else if (playing) void ac.resume();
}

export function startMusic() {
  if (playing) return;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;

  if (!ac) {
    ac = new Ctor();
    master = ac.createGain();
    master.gain.value = 0;

    const delay = ac.createDelay(1);
    delay.delayTime.value = STEP * 1.5;
    const fb = ac.createGain();
    fb.gain.value = 0.34;
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2200;

    master.connect(ac.destination);
    master.connect(delay);
    delay.connect(lp);
    lp.connect(fb);
    fb.connect(delay);
    lp.connect(ac.destination);
  }
  if (!listening) {
    document.addEventListener("visibilitychange", onVisibility);
    listening = true;
  }

  void ac.resume();
  playing = true;
  const now = ac.currentTime;
  master!.gain.cancelScheduledValues(now);
  master!.gain.setValueAtTime(master!.gain.value, now);
  master!.gain.linearRampToValueAtTime(0.9, now + 1.2);
  nextTime = now + 0.1;
  step = 0;
  window.clearInterval(timer);
  timer = window.setInterval(schedule, 90);
}

export function stopMusic() {
  if (!playing || !ac || !master) return;
  playing = false;
  window.clearInterval(timer);
  const now = ac.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(0, now + 0.4);
}

export const isPlaying = () => playing;
