import { readJson, writeJson } from "./storage";

// Language and theme are saved in the browser, so they work for guests too.

const KEY = "preferences";

export function getPreferences() {
  return readJson(KEY, {});
}

export function savePreference(name, value) {
  writeJson(KEY, { ...getPreferences(), [name]: value });
}
