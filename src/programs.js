// Two fixed programs in a small format of our own.
// The format knows nothing about MakeCode.
// A step is [block, parameter]; a wrapper has a third entry with its inner steps.
export const programs = {
  heart: {
    name: "Start: heart. A: star, sound.",
    car: false,
    scripts: [
      { start: ["onStart"], steps: [["showPicture", "Heart"]] },
      { start: ["onButton", "A"], steps: [["showPicture", "Star"], ["playSound", "Bell"]] },
    ],
  },
  blink: {
    name: "Start: happy face blinks 3 times, then sad face.",
    car: false,
    scripts: [
      {
        start: ["onStart"],
        steps: [
          ["repeat", 3, [["showPicture", "Happy"], ["wait", 3], ["clear"], ["wait", 3]]],
          ["showPicture", "Sad"],
        ],
      },
    ],
  },
  broken: {
    name: "Faulty on purpose: unknown picture.",
    car: false,
    scripts: [{ start: ["onStart"], steps: [["showPicture", "DoesNotExist"]] }],
  },
  carNow: {
    name: "Car: drives forward and back right after Run.",
    car: true,
    drives: true,
    needsV2: true,
    model: "elecfreaksCuteBot",
    scripts: [{ start: ["onStart"], steps: [["wait", 10], ["forward", 5], ["back", 5]] }],
  },
  car: {
    name: "Car: press A on the micro:bit, drives a small square.",
    car: true,
    drives: true,
    needsV2: true,
    model: "elecfreaksCuteBot",
    scripts: [
      { start: ["onButton", "A"], steps: [["repeat", 4, [["forward", 1], ["turnRight", 1]]]] },
    ],
  },
};
