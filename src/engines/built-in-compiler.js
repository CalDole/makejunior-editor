// Engine B: the MakeCode compiler runs in this page, without an editor.
// Compile check only. It has no simulator yet.
import { BrowserLanguageService } from "makecode-browser/built/languageService";
import { Project, setLogging } from "makecode-core/built/mkc";
import { setHost } from "makecode-core/built/host";

const WEBSITE = "https://makecode.microbit.org/";

async function request(options) {
  const response = await fetch(options.url, {
    method: options.method || "GET",
    headers: options.headers,
    body: options.data && (typeof options.data === "string" ? options.data : JSON.stringify(options.data)),
  });
  const buffer = new Uint8Array(await response.arrayBuffer());
  return {
    statusCode: response.status,
    headers: Object.fromEntries(response.headers),
    buffer,
    text: new TextDecoder().decode(buffer),
  };
}

const noFile = async (path) => {
  throw new Error(`No such file: ${path}`);
};

setHost({
  readFileAsync: noFile,
  writeFileAsync: noFile,
  mkdirAsync: async () => {},
  rmdirAsync: async () => {},
  existsAsync: async () => false,
  unlinkAsync: async () => {},
  symlinkAsync: noFile,
  listFilesAsync: async () => [],
  requestAsync: request,
  createLanguageServiceAsync: async (editor) => new BrowserLanguageService(editor),
  getDeployDrivesAsync: async () => [],
  exitWithStatus: (code) => {
    throw new Error(`Exit ${code}`);
  },
  getEnvironmentVariable: () => undefined,
  cwdAsync: async () => "/",
  bufferToString: (buffer) => new TextDecoder().decode(buffer),
  stringToBuffer: (text, encoding) =>
    encoding === "base64"
      ? Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
      : new TextEncoder().encode(text),
  base64EncodeBufferAsync: async (buffer) =>
    btoa(Array.from(buffer, (b) => String.fromCharCode(b)).join("")),
});

class MemoryProject extends Project {
  async readFileAsync(name) {
    if (name in this.source) return this.source[name];
    throw new Error(`No such file: ${name}`);
  }
  async saveBuiltFilesAsync() {}
  async savePxtModulesAsync() {}
}

export function createEngine(container, log) {
  setLogging({ log: (m) => log(`B: ${m}`), error: (m) => log(`B error: ${m}`), debug: () => {} });
  const store = new Map();
  const project = new MemoryProject("/", {
    getAsync: async (key) => store.get(key),
    setAsync: async (key, value) => void store.set(key, value),
  });
  project.mkcConfig = { targetWebsite: WEBSITE };

  return {
    async run() {
      throw new Error("Engine B has no simulator yet");
    },
    async stop() {},
    async build(files) {
      project.source = files;
      const result = await project.buildAsync({ native: true });
      const errors = (result.diagnostics || []).filter((d) => d.category === 1 || d.category === "error");
      if (!result.success) {
        throw new Error("Compile failed: " + JSON.stringify(errors.map((d) => d.messageText)));
      }
      log(`B: files: ${Object.keys(result.outfiles).join(", ")}`);
      return result.outfiles["binary.hex"];
    },
  };
}
