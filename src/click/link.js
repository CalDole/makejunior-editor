// A program as a link. All blocks are in the part after the #, which a browser
// does not send to the website.
import * as model from "./model.js";

const PUBLIC_PAGE = "https://caldole.github.io/makejunior-editor/click.html";
const START = "#p=";
const LONGEST = 50_000;
const FARTHEST = 20_000; // pixels

// A link to a page on this computer would not work anywhere else.
export const pageFor = ({ hostname, origin, pathname }) =>
  hostname === "localhost" ? PUBLIC_PAGE : origin + pathname;

export const toLink = (state, page) =>
  page + START + btoa(model.save(state)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");

export const hasProgram = (hash) => hash.startsWith(START);

// Returns null when the link is damaged. Links can come from anyone, so only
// known blocks at sensible places are accepted.
export function fromHash(hash) {
  if (!hasProgram(hash) || hash.length > LONGEST) return null;
  const sensible = (n) => n >= 0 && n <= FARTHEST;
  try {
    const state = model.load(atob(hash.slice(START.length).replaceAll("-", "+").replaceAll("_", "/")));
    // The width also limits how deep blocks can be nested.
    const fits = (row) => sensible(row.x) && sensible(row.y) && sensible(model.rowWidth(row));
    return state.rows.length && state.rows.every(fits) ? state : null;
  } catch {
    return null;
  }
}
