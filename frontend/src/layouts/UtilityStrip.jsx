import { useState } from 'react';
import { applyPrefs, loadPrefs, savePrefs } from '../utils/displayPrefs';

const SIZES = [
  ['small', 'A−', 'Smaller text'],
  ['normal', 'A', 'Normal text'],
  ['large', 'A+', 'Larger text'],
];

export default function UtilityStrip() {
  const [prefs, setPrefs] = useState(loadPrefs);

  const update = (next) => {
    setPrefs(next);
    applyPrefs(next);
    savePrefs(next);
  };

  return (
    <div className="strip">
      <div className="strip-inner flex-wrap py-1">
        <p className="min-w-0 truncate">LifeLink · Emergency blood coordination</p>
        <div className="strip-tools">
          <a href="tel:112" className="font-bold hover:underline">Medical emergency: 112</a>
          <span className="h-3.5 w-px bg-white/25" aria-hidden="true" />
          <div className="flex gap-0.5" role="group" aria-label="Text size">
            {SIZES.map(([value, text, label]) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                aria-pressed={prefs.font === value}
                className={prefs.font === value ? 'active' : ''}
                onClick={() => update({ ...prefs, font: value })}
              >
                {text}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="contrast-btn"
            aria-label="High contrast"
            aria-pressed={prefs.contrast}
            onClick={() => update({ ...prefs, contrast: !prefs.contrast })}
          >
            <span className="hidden sm:inline">High contrast</span>
            <span className="sm:hidden" aria-hidden="true">HC</span>
          </button>
        </div>
      </div>
    </div>
  );
}
