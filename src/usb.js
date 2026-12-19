// Sends a finished file to a micro:bit over USB. Does not depend on the engine.
import { createUSBConnection } from "@microbit/microbit-connection/usb";
import { createUniversalHexFlashDataSource } from "@microbit/microbit-connection/universal-hex";

const usb = createUSBConnection();
let ready;

// The browser shows its device list only right after a click, so connect first.
// Resolves to the version of the micro:bit, "V1" or "V2".
export async function connect() {
  ready ??= usb.initialize();
  await ready;
  if (usb.status !== "Connected") await usb.connect();
  return usb.getBoardVersion();
}

export async function send(hex, onProgress) {
  await usb.flash(createUniversalHexFlashDataSource(hex), {
    partial: true,
    progress: onProgress,
  });
}
