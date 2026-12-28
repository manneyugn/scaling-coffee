import { useState } from "react";
import { canUseBluetooth } from "../lib/scale.js";
import Icon from "./Icon.jsx";
import ScaleSheet from "./ScaleSheet.jsx";

const TEXT = { off: "Connect scale", connecting: "Connecting…", on: "Scale on", lost: "Reconnect" };

// One tap goes straight to the Bluetooth list. The sheet opens for everything
// else: tare and disconnect when connected, help when connecting didn't work.
export default function ScaleButton({ scale }) {
  const [sheet, setSheet] = useState(false);
  const tap = async () => {
    if (scale.on || !canUseBluetooth()) return setSheet(true);
    if (!(await scale.connect(false))) setSheet(true);
  };
  const text = scale.on && scale.practice ? "Practice scale" : TEXT[scale.status];
  return (
    <>
      <button className={`pill scale-button${scale.on ? " on" : ""}`} disabled={scale.status === "connecting"} onClick={tap}>
        <Icon name="scale" />{text}
      </button>
      {sheet && <ScaleSheet scale={scale} onClose={() => setSheet(false)} />}
    </>
  );
}
