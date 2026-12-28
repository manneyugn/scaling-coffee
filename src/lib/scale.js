import { formatWait } from "./brew.js";

// Bluetooth scales. A driver has connect(onWeight, onLost), tare() and close();
// weights are grams. To support another scale, write one more driver.

// CaffePeso and WeighMyBru, the open-source ESP32 scales. The service id is a
// common one that other gadgets share, so the weight characteristic is what
// proves it is really a scale.
export const CAFFEPESO = {
  service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
  weight: "6e400004-b5a3-f393-e0a9-e50e24dcca9e",
  command: "6e400003-b5a3-f393-e0a9-e50e24dcca9e",
  tare: Uint8Array.of(0x03, 0x0a, 0x01, 0x01),
};

// Weight arrives as a 4-byte little-endian float. NaN means "ignore this one".
export function readWeight(view) {
  if (view.byteLength < 4) return NaN;
  const grams = view.getFloat32(0, true);
  return Math.abs(grams) < 20000 ? grams : NaN;
}

export const canUseBluetooth = () =>
  typeof navigator !== "undefined" && !!navigator.bluetooth?.requestDevice;

// Plain words for what went wrong. Empty when you simply closed the picker.
export function explain(error) {
  if (error?.name === "NotFoundError" && !error.notScale) return "";
  if (error?.notScale) return "That device isn't a CaffePeso or WeighMyBru scale. Choose the one named WeighMyBru.";
  if (error?.name === "SecurityError" || error?.name === "NotAllowedError")
    return "This page isn't allowed to use Bluetooth. Open the app from your own site or your computer instead.";
  if (error?.name === "NotSupportedError") return "Bluetooth is off or missing on this device.";
  return "Couldn't connect. Wake the scale, close any other app using it, and try again.";
}

export function bluetoothScale() {
  let device, command, closed = false;
  return {
    name: "Scale",
    async connect(onWeight, onLost) {
      device = await navigator.bluetooth.requestDevice({ filters: [{ services: [CAFFEPESO.service] }] });
      device.addEventListener("gattserverdisconnected", () => { if (!closed) onLost(); });
      const server = await device.gatt.connect();
      try {
        const service = await server.getPrimaryService(CAFFEPESO.service);
        const weight = await service.getCharacteristic(CAFFEPESO.weight);
        command = await service.getCharacteristic(CAFFEPESO.command);
        weight.addEventListener("characteristicvaluechanged", (e) => {
          const grams = readWeight(e.target.value);
          if (!Number.isNaN(grams)) onWeight(grams);
        });
        await weight.startNotifications();
      } catch (error) {
        closed = true;
        device.gatt.disconnect();
        if (error.name === "NotFoundError") throw Object.assign(new Error("not a scale"), { name: "NotFoundError", notScale: true });
        throw error;
      }
    },
    tare: () => command.writeValueWithResponse(CAFFEPESO.tare),
    close() { closed = true; device?.gatt?.disconnect(); },
  };
}

// A pretend scale: pours towards whatever target it is given, a little unevenly.
export function practiceScale() {
  let id, grams = 180, target = 0, pourFrom = 0;
  return {
    name: "Practice scale", practice: true,
    async connect(onWeight) {
      id = setInterval(() => {
        const left = target - grams;
        if (Date.now() > pourFrom && left > 0) grams += Math.min(left, 0.4 + Math.random() * 0.5);
        onWeight(grams + (Math.random() - 0.5) * 0.1);
      }, 100);
    },
    async tare() { grams = 0; target = 0; pourFrom = Date.now() + 2500; },
    aim(next) { target = next; },
    close() { clearInterval(id); },
  };
}

// Pouring speed in g/s over the last second or so. Samples are { t, grams }.
export function flowOf(samples) {
  if (samples.length < 2) return 0;
  const a = samples[0], b = samples.at(-1);
  const seconds = (b.t - a.t) / 1000;
  return seconds < 0.4 ? 0 : Math.max(0, (b.grams - a.grams) / seconds);
}

// Warn early enough to stop in time: about a second of pouring, at least 4 g.
export const nearTarget = (grams, target, flow) => grams >= target - Math.max(4, flow);

// What to do right now, for someone pouring onto a scale. Steps follow the
// clock: pouring too much means stop and wait, never skip ahead.
// `act` is the instruction, `why` explains it, `kind` is for screen readers.
export function guide({ step, next, grams, flow, wait }) {
  // Rounded like the big number on screen, so the two always add up.
  const now = Math.round(grams);
  const left = step.total - now;
  const pouring = flow >= 0.5;
  if (left > 1) {
    if (pouring && nearTarget(grams, step.total, flow)) return { kind: "Slow down", act: "Slow down", why: `${left} g to go` };
    return { kind: "Pour", act: `Pour ${left} g`, why: `Stop at ${step.total} g` };
  }
  const over = left < -4 ? `${-left} g more than this step needs.` : "";
  if (pouring) return { kind: "Stop", act: "Stop pouring", why: over || `You have your ${step.total} g.` };
  if (!next) return { kind: "Wait", act: "Let it drain", why: over || "All the water is in." };
  const more = next.water > 0 && next.total - now > 1;
  if (wait <= 5 && more) return { kind: "Get ready", act: "Get ready", why: `Pour in ${formatWait(wait)}` };
  return { kind: "Wait", act: `Wait ${formatWait(wait)}`, why: over ? `${over} Don't add any now.` : `You have your ${step.total} g.` };
}

// The step after this one, allowing for water that is already in.
export function upNext(next, step, grams) {
  if (!next) return "Finish";
  if (!(next.water > 0)) return `Next: ${next.label}`;
  const have = Math.max(Math.round(grams ?? 0), step?.total ?? 0);
  const need = next.total - have;
  return need > 1 ? `Next: pour ${need} g` : "Next: no pour needed";
}
