import { useEffect, useRef, useState } from "react";
import { formatNumber, formatTime, formatWait, servedAs, stepAt } from "../lib/brew.js";
import { useBeep } from "../lib/useBeep.js";
import { useTimer } from "../lib/useTimer.js";
import { guide, nearTarget, upNext } from "../lib/scale.js";
import Icon from "./Icon.jsx";
import ScaleButton from "./ScaleButton.jsx";
import ScaleSheet from "./ScaleSheet.jsx";

// Below this the scale is only wandering, so show a clean zero.
const reading = (grams) => (Math.abs(grams) < 0.3 ? 0 : grams).toFixed(1);

// The whole screen is the server: it fills as you pour.
export default function Brew({ recipe, scale }) {
  const { steps, finish } = recipe;
  const timer = useTimer();
  const { unlock, beep } = useBeep();
  const [sound, setSound] = useState(true);
  const [sheet, setSheet] = useState(false);
  // Zeroed and waiting for the first water to start the clock.
  const [armed, setArmed] = useState(false);
  const [placed, setPlaced] = useState(false);

  const begun = timer.running || timer.elapsed > 0;
  const done = timer.elapsed >= finish;
  const live = scale.on;
  const index = begun ? stepAt(steps, timer.elapsed) : -1;
  const step = steps[index];
  const next = steps[index + 1];
  const from = step?.at ?? 0;
  const until = next?.at ?? finish;
  const total = steps.at(-1).total || 1;
  const height = (grams) => (grams / total) * 78;

  const phase = done ? steps.length : index;
  const lastPhase = useRef(phase);
  useEffect(() => {
    // No beep for a pour that already has its water.
    const full = live && step?.water > 0 && scale.grams >= step.total - 1;
    if (phase > lastPhase.current && sound && timer.running && (done || !full)) beep(done ? 2 : 1);
    lastPhase.current = phase;
  });

  const pouring = live && begun && !done && step?.water > 0;
  const wait = until - timer.elapsed;
  const tell = pouring && guide({ step, next, grams: scale.grams, flow: scale.flow, wait });
  const { aim } = scale;
  const goal = done ? null : begun ? step?.total ?? 0 : armed ? steps[0].total : null;
  useEffect(() => { if (goal !== null) aim(goal); });

  // First water starts the clock, counted from when it landed. Setting a cup
  // down is not a pour, so that asks for another tare instead.
  const waiting = armed && live && !scale.zeroing && !begun;
  const { listen } = scale;
  const onSeen = useRef(null);
  onSeen.current = (seen) => {
    setArmed(false);
    if (seen.pour) timer.start(seen.pour); else setPlaced(true);
  };
  useEffect(() => {
    if (!waiting) return;
    listen((seen) => onSeen.current(seen));
    return () => listen(null);
  }, [waiting]);
  useEffect(() => { if (armed && !live) setArmed(false); }, [armed, live]);

  const tare = () => { setPlaced(false); scale.zero(); };

  // A higher beep just before each target, once per pour.
  const warned = useRef(-1);
  useEffect(() => {
    if (!begun) warned.current = -1;
    if (!pouring || !timer.running || warned.current >= index) return;
    if (scale.flow >= 0.5 && nearTarget(scale.grams, step.total, scale.flow)) {
      warned.current = index;
      if (sound) beep(1, 1320);
    }
  });

  const first = steps.find((s) => s.water > 0);
  let act;
  if (done) act = <h1>Done</h1>;
  else if (!begun && scale.zeroing) act = <h1>Zeroing</h1>;
  else if (armed) act = first ? <><p>{first.label}</p><h1>Pour {first.water} g</h1></> : <h1>Start pouring</h1>;
  else if (!begun && live) act = <><p>On the scale</p><h1 className="weight" aria-hidden="true">{reading(scale.grams)}<i> g</i></h1></>;
  else if (!begun) act = <h1>Ready to brew</h1>;
  else if (pouring) {
    act = (
      <>
        <p>{step.label}, to {step.total} g</p>
        <h1 className="tell"><span className="sr">{tell.kind}</span><span aria-hidden="true">{tell.act}</span></h1>
        <div className="target live" aria-hidden="true">{Math.max(0, Math.round(scale.grams))}<i> g</i></div>
      </>
    );
  }
  else if (step?.water > 0) act = <><p>{step.label}, pour to</p><h1 className="target">{step.total}<i> g</i></h1></>;
  else act = <h1>{step?.label ?? "Get ready"}</h1>;

  return (
    <div className={`brewing tone-${recipe.temp}`}>
      <div className={`level${live ? " live" : ""}`} style={{ height: `${live && begun ? Math.min(100, Math.max(0, height(scale.grams))) : height(step?.total ?? 0)}%` }}>
        <svg viewBox="0 0 400 24" preserveAspectRatio="none" className={timer.running ? "moving" : ""}>
          <path d="M0 14 Q50 0 100 14 T200 14 T300 14 T400 14 V24 H0 Z" />
        </svg>
      </div>
      <ol className="marks" aria-hidden="true">
        {steps.map((s, i) => s.water > 0 && (
          <li key={i} className={i <= index ? "met" : ""} style={{ bottom: `${height(s.total)}%` }}>{s.total}</li>
        ))}
      </ol>

      <div className="bar">
        <a className="round" href={`#r-${recipe.id}`} aria-label="Stop and go back"><Icon name="close" /></a>
        <span>{recipe.name}</span>
        <button className="round" aria-label={live ? "Scale connected" : "Connect a scale"} aria-pressed={live} onClick={() => setSheet(true)}>
          <Icon name="scale" />
        </button>
        <button className="round" aria-pressed={sound} aria-label="Beep at each step" onClick={() => setSound(!sound)}>
          <Icon name={sound ? "sound" : "mute"} />
        </button>
      </div>

      <div className={`act${begun ? "" : " before"}`}>
        <div className="clock" role="timer">{formatTime(timer.elapsed)}</div>
        <div aria-live="polite">{act}</div>
        {pouring && (
          <p className="coach">{tell.why}{scale.flow >= 0.5 && <span>{scale.flow.toFixed(1)} g/s</span>}</p>
        )}
        {armed && !scale.zeroing && <p>The clock starts by itself when water lands.</p>}
        {placed && live && !begun && !scale.zeroing && <p role="alert">Something was set down, so the clock didn't start. Tare again when everything is in place.</p>}
        {scale.status === "lost" && <p role="alert">{begun ? "Lost the scale. The timer still works on its own." : "Lost the scale."}</p>}
        {begun && !done && step?.note && <p>{step.note}</p>}
        {live && !begun && !armed && !placed && !scale.zeroing && <p>Put the cup, brewer and coffee on, then tare.</p>}
        {!begun && !armed && (
          <ul>
            <li>{formatNumber(recipe.dose, 1)} g coffee{recipe.grind && `, ${recipe.grind.toLowerCase()} grind`}</li>
            <li>{steps.at(-1).total} g {servedAs(recipe) === "cold" && "cold "}water{recipe.celsius > 0 && ` at ${recipe.celsius} °C`}</li>
            {recipe.ice > 0 && <li>{formatNumber(recipe.ice)} g ice</li>}
            {!live && <li>Scale at zero</li>}
          </ul>
        )}
        {!begun && (
          <ol className="plan" aria-label="Each pour">
            {steps.map((s, i) => (
              <li key={i} className={armed && s === first ? "now" : ""}>
                <span>{formatTime(s.at)}</span><span>{s.label}</span>{s.water > 0 && <b>{s.water} g</b>}
              </li>
            ))}
          </ol>
        )}
        {done && <p>Lift off the brewer{recipe.ice > 0 && " and stir until cold"}.</p>}
      </div>

      <div className="controls">
        {begun && !done && (
          <div className="next">
            <div className="wait"><span style={{ width: `${Math.min(100, ((timer.elapsed - from) / Math.max(1, until - from)) * 100)}%` }} /></div>
            <p><span>{upNext(next, step, live ? scale.grams : null)}</span><b>in {formatWait(wait)}</b></p>
          </div>
        )}
        {!live && !begun && <ScaleButton scale={scale} />}
        <div className="buttons">
          {done ? (
            <a className="pill primary" href={`#r-${recipe.id}`}>Back to recipe</a>
          ) : (
            <button className="pill primary" onClick={() => {
              if (timer.running) return timer.pause();
              unlock();
              if (live && !begun && !armed) { setArmed(true); return tare(); }
              setArmed(false);
              timer.start();
            }}>{timer.running ? "Pause" : begun ? "Resume" : armed ? "Start the clock now" : live ? "Tare, then pour" : "Start with the first pour"}</button>
          )}
          {live && !begun && !armed && <button className="pill" disabled={scale.zeroing} onClick={tare}>Tare</button>}
          {armed && <button className="pill" onClick={() => setArmed(false)}>Cancel</button>}
          {begun && <button className="pill" onClick={timer.reset}>Reset</button>}
        </div>
      </div>
      {sheet && <ScaleSheet scale={scale} onClose={() => setSheet(false)} />}
    </div>
  );
}
