// The same melodies as on the micro:bit, in its own notation:
// pairs of bytes with the note (0 is a rest, 81 is the A with 440 Hz) and its length.
const melodies = {
  Bell: "5f016403",
  Party: "4f01540158015b0258015b03",
  Jump: "54015601580159015b01",
  Sad: "400300013f0300013e0400013d08",
};
const UNIT = 0.125; // seconds, at the micro:bit's normal speed

let audio;
let playing;

export function stopSound() {
  playing?.disconnect();
  playing = undefined;
}

// Starts a melody and returns its length in milliseconds.
export function playSound(name) {
  stopSound();
  audio ??= new AudioContext();
  audio.resume();
  const output = audio.createGain();
  output.connect(audio.destination);
  playing = output;
  let time = audio.currentTime;
  const start = time;
  for (const [, note, units] of melodies[name].matchAll(/(..)(..)/g)) {
    const length = parseInt(units, 16) * UNIT;
    const key = parseInt(note, 16);
    if (key) {
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.value = 440 * 2 ** ((key - 81) / 12);
      volume.gain.setValueAtTime(0.2, time);
      volume.gain.setValueAtTime(0.2, time + length * 0.7);
      volume.gain.linearRampToValueAtTime(0, time + length);
      oscillator.connect(volume).connect(output);
      oscillator.start(time);
      oscillator.stop(time + length);
    }
    time += length;
  }
  return (time - start) * 1000;
}
