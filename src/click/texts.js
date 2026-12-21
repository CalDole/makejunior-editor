// The tooltips, which are also the texts for screen readers. Children do not need them.
// The English text is the key. A text without a translation stays English.
import ar from "./languages/ar.js";
import de from "./languages/de.js";
import es from "./languages/es.js";
import fr from "./languages/fr.js";
import hi from "./languages/hi.js";
import id from "./languages/id.js";
import it from "./languages/it.js";
import ja from "./languages/ja.js";
import ko from "./languages/ko.js";
import pt from "./languages/pt.js";
import ru from "./languages/ru.js";
import tr from "./languages/tr.js";
import vi from "./languages/vi.js";
import zh from "./languages/zh.js";

export const tables = { en: {}, de, es, fr, it, pt, tr, vi, id, ru, ar, hi, zh, ja, ko };

// Each language in its own words, in the order of the list for adults.
export const languages = [
  ["en", "English"], ["de", "Deutsch"], ["es", "Español"], ["fr", "Français"], ["it", "Italiano"],
  ["pt", "Português"], ["tr", "Türkçe"], ["vi", "Tiếng Việt"], ["id", "Bahasa Indonesia"], ["ru", "Русский"],
  ["ar", "العربية"], ["hi", "हिन्दी"], ["zh", "中文"], ["ja", "日本語"], ["ko", "한국어"],
];

let current = "en";
export const setLanguage = (code) => (current = code);

// The first of the wanted languages that there is, for example "de" for "de-AT".
export const pickLanguage = (wanted) =>
  wanted.map((name) => name.toLowerCase().split("-")[0]).find((code) => Object.hasOwn(tables, code)) ?? "en";

// Each {} in the text is replaced by the next part.
export function t(text, ...parts) {
  const translated = tables[current][text] ?? text;
  return translated.replace(/\{\}/g, () => parts.shift());
}

// A tooltip in Arabic runs from right to left, also with "micro:bit" in it.
export const tooltip = (text) => (current === "ar" ? `\u2067${text}\u2069` : text);
