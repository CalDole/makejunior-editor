// What the drawn micro:bit feels. The names are those of the extension's sensors.

const SHAKE_TIME = 500; // how long one tap on the shake button counts as shaking
const SHORTEST_PRESS = 100; // a quick tap must not be missed

export function createSensors() {
  const down = new Set();
  const until = {}; // sensor -> time until which it stays true
  const keep = (sensor, time) => (until[sensor] = performance.now() + time);
  return {
    light: null, // "Dark", "Bright" or null for neither
    press(button, isDown) {
      const sensor = `Button${button}`;
      if (!isDown) return down.delete(sensor);
      down.add(sensor);
      keep(sensor, SHORTEST_PRESS);
    },
    shake: () => keep("Shaken", SHAKE_TIME),
    sees(sensor) {
      return this.light === sensor || down.has(sensor) || performance.now() < (until[sensor] ?? 0);
    },
  };
}
