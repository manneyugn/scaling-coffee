import { useState } from "react";
import { formatNumber, parseNumber } from "../lib/brew.js";

// While you type, the box shows your text and only real numbers are passed on.
// Clearing it changes nothing: leave it empty and the last amount comes back.
export default function NumberField({ value, places = 0, onChange, label, id }) {
  const [text, setText] = useState(null);
  const shown = text ?? formatNumber(value, places);
  // As wide as its digits, so the unit sits right beside them.
  const width = `${Math.max(1, [...shown].reduce((w, c) => w + (/\d/.test(c) ? 0.565 : 0.27), 0.1))}em`;
  return (
    <input id={id} className="number" type="text" inputMode="decimal" autoComplete="off"
      aria-label={label}
      style={{ width }} value={shown}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        setText(e.target.value);
        const n = parseNumber(e.target.value);
        if (n > 0) onChange(n);
      }}
      onKeyDown={(e) => { if (e.key === "Enter") e.target.blur(); }}
      onBlur={() => setText(null)} />
  );
}
