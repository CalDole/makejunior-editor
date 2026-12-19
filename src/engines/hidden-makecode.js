// Engine A: a MakeCode editor in a frame. Only its simulator is visible.
import { MakeCodeFrameDriver, createMakeCodeURL } from "@microbit/makecode-embed/vanilla";

const now = () => Math.floor(Date.now() / 1000);

function makeCodeProject(files) {
  return {
    header: {
      id: crypto.randomUUID(),
      name: "makejunior-program",
      meta: {},
      editor: "tsprj",
      pubId: "",
      pubCurrent: false,
      target: "microbit",
      targetVersion: "",
      cloudUserId: null,
      cloudCurrent: false,
      cloudVersion: null,
      cloudLastSyncTime: 0,
      isDeleted: false,
      recentUse: now(),
      modificationTime: now(),
      path: "makejunior-program",
      saveId: null,
      githubCurrent: false,
    },
    text: files,
  };
}

// In a narrow frame MakeCode uses its phone layout, which has no simulator.
// So the frame stays wide, and only the simulator in its middle is shown.
// MakeCode draws the micro:bit large, or small with a cable below it when the
// program makes sounds. The visible part has room for both.
// For car programs a car on a track appears next to the micro:bit.
const frameSize = { width: 1100, height: 560 };
const boardOnly = { left: 306, top: 60, width: 475, height: 386 };
const boardAndCar = { left: 38, top: 60, width: 1012, height: 386 };

const visiblePart = (files) =>
  "makejunior-car" in JSON.parse(files["pxt.json"]).dependencies ? boardAndCar : boardOnly;

// Returns a function that changes which part of the frame is shown.
function showOnlySimulator(container, frame, visible) {
  const view = document.createElement("div");
  view.style.cssText = "position:relative;overflow:hidden;margin:auto";
  frame.style.cssText =
    "position:absolute;left:0;top:0;border:0;transform-origin:0 0;" +
    `width:${frameSize.width}px;height:${frameSize.height}px`;
  const fit = () => {
    const scale = Math.min(
      container.clientWidth / visible.width,
      container.clientHeight / visible.height
    );
    view.style.width = `${visible.width * scale}px`;
    view.style.height = `${visible.height * scale}px`;
    frame.style.transform = `scale(${scale}) translate(${-visible.left}px, ${-visible.top}px)`;
  };
  container.style.overflow = "hidden";
  view.append(frame);
  container.replaceChildren(view);
  fit();
  new ResizeObserver(fit).observe(container);
  return (part) => {
    visible = part;
    fit();
  };
}

function withTimeout(promise, ms, what) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what}: no answer after ${ms / 1000} s`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function createEngine(container, log) {
  let driver;
  let loaded;
  let onContent;
  let onHex;
  let current;
  let show;

  function load(files) {
    current = JSON.stringify(files);
    const frame = document.createElement("iframe");
    frame.allow = "autoplay";
    frame.title = "Simulator";
    frame.src = createMakeCodeURL("https://makecode.microbit.org", undefined, "en", 2, undefined);
    const content = new Promise((resolve) => (onContent = resolve));
    driver = new MakeCodeFrameDriver(
      {
        controllerId: "makejunior",
        initialProjects: async () => {
          log("A: MakeCode asks for the project");
          return [makeCodeProject(files)];
        },
        onWorkspaceLoaded: () => log("A: workspace loaded"),
        onEditorContentLoaded: () => onContent(),
        onDownload: (file) => onHex?.(file.hex),
        onSave: (file) => onHex?.(file.hex),
      },
      () => frame
    );
    driver.initialize();
    show = showOnlySimulator(container, frame, visiblePart(files));
    return withTimeout(content, 90000, "Loading MakeCode").then(async () => {
      log("A: editor ready");
      await driver.setSimulatorFullScreen(true);
    });
  }

  async function open(files) {
    if (!loaded) {
      loaded = load(files);
      loaded.catch(() => (loaded = undefined));
      return loaded;
    }
    await loaded;
    if (current === JSON.stringify(files)) return;
    const content = new Promise((resolve) => (onContent = resolve));
    await driver.importProject({ project: makeCodeProject(files) });
    await withTimeout(content, 60000, "Opening the program");
    current = JSON.stringify(files);
    show(visiblePart(files));
    await driver.setSimulatorFullScreen(true);
  }

  return {
    async run(files) {
      await open(files);
      await driver.startSimulator();
    },
    async stop() {
      await driver?.stopSimulator();
    },
    async build(files) {
      await open(files);
      const hex = new Promise((resolve) => (onHex = resolve));
      await driver.compile();
      return withTimeout(hex, 60000, "Making the file");
    },
  };
}
