// Text size and high-contrast choices, kept in the browser and applied on <html>.
const KEY = 'lifelink-a11y';
const DEFAULTS = { font: 'normal', contrast: false };

export function loadPrefs() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export function applyPrefs(prefs) {
  const root = document.documentElement;
  root.dataset.font = prefs.font;
  if (prefs.contrast) root.dataset.contrast = 'high';
  else delete root.dataset.contrast;
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* private mode: the choice just will not persist */
  }
}
