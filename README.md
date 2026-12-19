# MakeJunior engine test

A bare test page. It runs four fixed MakeJunior programs (and one faulty one)
in a simulator and sends them to a BBC micro:bit over USB.

```bash
npm install
npm run dev      # http://localhost:7030, use Chrome or Edge
```

| File | Purpose |
|---|---|
| `src/programs.js` | The programs, in a small format of our own |
| `src/translate.js` | Translates that format into MakeJunior code |
| `src/engines/hidden-makecode.js` | Engine A: a MakeCode editor in a frame, only the micro:bit is visible |
| `src/engines/built-in-compiler.js` | Engine B: the MakeCode compiler in the page, no simulator yet |
| `src/usb.js` | Sends a finished file over USB, works with both engines |

Every engine offers `run(files)`, `stop()` and `build(files)`. Nothing else in
the page knows about MakeCode. An internet connection is needed.

Engine A cannot report faulty code: MakeCode still delivers a file.
Engine B reports the compiler's message.

## Click model

`http://localhost:7030/click.html`: eleven picture blocks that snap together from
left to right, among them a repeat that stretches around other blocks, and a drawn micro:bit that imitates them. Tapping a block
opens its choices: picture, sound, seconds, number of rounds, button
A or B, or tilt direction. A folder holds six
programs, saved only in the browser. A button sends the program
to a real micro:bit over USB. Engine B makes the file for that.

| File | Purpose |
|---|---|
| `click.html`, `src/click/style.css` | Page and look |
| `src/click/blocks.js` | The six blocks and their shapes |
| `src/click/model.js` | Rules for building scripts, without any drawing |
| `src/click/microbit.js` | The drawn micro:bit and playing a program |
| `src/click/programs.js` | Six programs: saving on the device, small pictures |
| `src/click/sounds.js` | The melodies of the micro:bit |
| `src/click/send.js` | Making the file and sending it |
| `src/click/main.js` | Dragging, clicking, choices, bin, undo, saving in the browser |
| `test/model.test.js` | Tests of the rules: `npm test` |

MIT license
