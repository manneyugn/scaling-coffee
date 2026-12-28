import { canUseBluetooth } from "../lib/scale.js";
import Sheet from "./Sheet.jsx";

export default function ScaleSheet({ scale, onClose }) {
  const connect = async (practice) => { if (await scale.connect(practice)) onClose(); };
  const bluetooth = canUseBluetooth();
  return (
    <Sheet label="Scale" onClose={onClose}>
      <h2>{scale.on ? (scale.practice ? "Practice scale" : "Scale connected") : "Connect a scale"}</h2>
      {scale.on ? (
        <>
          <button onClick={() => { scale.zero(); onClose(); }}>Tare</button>
          <button onClick={() => { scale.disconnect(); onClose(); }}>Disconnect</button>
        </>
      ) : (
        <>
          <p>
            {bluetooth
              ? "Works with CaffePeso and WeighMyBru, the build-it-yourself scales. Pick WeighMyBru in the list."
              : "This browser can't use Bluetooth. Use Chrome on Android or a computer, or the Bluefy browser on iPhone."}
          </p>
          {scale.error && <p className="error" role="alert">{scale.error}</p>}
          {bluetooth && (
            <button disabled={scale.status === "connecting"} onClick={() => connect(false)}>
              {scale.status === "connecting" ? "Connecting…" : "Connect by Bluetooth"}
            </button>
          )}
          <button onClick={() => connect(true)}>Try a practice scale</button>
        </>
      )}
    </Sheet>
  );
}
