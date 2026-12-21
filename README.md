# MakeJunior editor

A picture-block editor for young children and the BBC micro:bit. It uses the
[MakeJunior](https://github.com/CalDole/pxt-makejunior) extension for MakeCode.
Work in progress: not yet tried with children or on a real micro:bit.

**Try it:** https://caldole.github.io/makejunior-editor/click.html (Chrome or Edge)

## Start on your own computer

Needs [Node.js](https://nodejs.org) (LTS), Chrome or Edge, and an internet connection.

```bash
npm ci           # once, and again after an update
npm run dev      # keep this window open
```

- Editor: http://localhost:7030/click.html
- Engine test: http://localhost:7030

## Editor

Picture blocks snap together from left to right. A repeat stretches
around other blocks. The blocks are on tabs: what starts a script (a green flag), what happens on the
micro:bit, and what the car does. Tapping a block opens its choices, for example another
picture or button B. A drawn micro:bit imitates the blocks. Stars in the folder choose
between 8 blocks and all 14. At the highest level, repeats and forks go into each other. A
switch in the folder adds blocks for a robot car. Programs that drive or use
the touch logo need a micro:bit V2, a remote control that only sends messages does not. The folder also holds six
programs, saved only in this browser. A program can be copied as a link, with all
its blocks in the part after the `#`. One button sends the program to a real
micro:bit over USB; engine B makes the file for that.

### Good to know about the car and messages

- **Not tested on real hardware:** no real car has driven with these blocks, and
  no two micro:bits have exchanged a message with them.
- **Choose the car model in the folder before sending.** Without it, the micro:bit
  shows arrows instead of driving, and the wall and line sensors never respond.
  On the play mat they always work.
- **In a classroom,** every micro:bit nearby hears every message. Two pairs that
  use the same colour control each other's cars.
- **A micro:bit does not hear its own messages.** In the editor, the 📬 buttons
  play the part of the other micro:bit.
- **The motor block ⚙️ drives until something stops it,** also after the script
  has ended. Try it on the play mat first, not on a table.
- **Following a line is not possible:** the smallest turn is a quarter turn.
  Driving until a line works in the editor.
- **The play mat only shows the idea.** A real car drives less exactly.

| File | Purpose |
|---|---|
| `click.html`, `src/click/style.css` | Page and look |
| `src/click/blocks.js` | The blocks and their shapes |
| `src/click/icons.js` | The pictures of the blocks, drawn in SVG |
| `src/click/model.js` | Rules for building scripts, without any drawing |
| `src/click/microbit.js` | The drawn micro:bit and playing a program |
| `src/click/cars.js` | The car models an adult can choose |
| `src/click/mat.js` | The play mat with the drawn car |
| `src/click/sensors.js` | What the drawn micro:bit feels: light, shaking, buttons |
| `src/click/programs.js` | Six programs: saving on the device, small pictures |
| `src/click/link.js` | A program as a link, and back |
| `src/click/sounds.js` | The melodies of the micro:bit |
| `src/click/send.js` | Making the file and sending it |
| `src/click/main.js` | Dragging, clicking, choices, bin, undo |
| `src/click/texts.js`, `src/click/languages/` | Tooltips in 15 languages |
| `test/model.test.js` | Tests of the rules: `npm test` |

### Pictures

Every block has its own drawing in full colour, the same on every device, in
`src/click/icons.js`. The micro:bit is always drawn the same, hands are a white glove,
the car is seen from above, and white arrows mean moving or doing again. Message blocks
take the colour of their message. The pictures are first drafts: corrections and better
drawings are welcome.

### Languages

The blocks have no words. Tooltips and screen reader texts come in 15 languages:
English, German, Spanish, French, Italian, Portuguese, Turkish, Vietnamese, Indonesian,
Russian, Arabic, Hindi, Chinese (simplified), Japanese and Korean. The browser decides,
or an adult chooses in the folder 📁.

No native speaker has checked the translations yet. Corrections are welcome: there is one
file per language in `src/click/languages`.

## Engine test

A bare page that runs four fixed programs (and one faulty one) in a simulator
and sends them to a micro:bit over USB.

| File | Purpose |
|---|---|
| `src/programs.js` | The programs, in a small format of our own |
| `src/translate.js` | Translates that format into MakeJunior code |
| `src/engines/hidden-makecode.js` | Engine A: a MakeCode editor in a frame, only the micro:bit is visible |
| `src/engines/built-in-compiler.js` | Engine B: the MakeCode compiler in the page, no simulator |
| `src/usb.js` | Sends a finished file over USB, works with both engines |

Every engine offers `run(files)`, `stop()` and `build(files)`. Nothing else in
the page knows about MakeCode.

Engine A cannot report faulty code: MakeCode still delivers a file.
Engine B reports the compiler's message.

MIT license
