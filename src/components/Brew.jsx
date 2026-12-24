import { useEffect, useRef, useState } from "react";
import { formatNumber, formatTime, servedAs, stepAt } from "../lib/brew.js";
import { useBeep } from "../lib/useBeep.js";
import { useTimer } from "../lib/useTimer.js";
import Icon from "./Icon.jsx";

const does = (s) => (s.water > 0 ? `Pour to ${s.total} g` : s.label);

// The whole screen is the server: it fills as you pour.
export default function Brew({ recipe }) {
  const { steps, finish } = recipe;
  const timer = useTimer();
  const { unlock, beep } = useBeep();
  const [sound, setSound] = useState(true);

  const begun = timer.running || timer.elapsed > 0;
  const done = timer.elapsed >= finish;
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
    if (phase > lastPhase.current && sound && timer.running) beep(done ? 2 : 1);
    lastPhase.current = phase;
  });

  let act;
  if (done) act = <h1>Done</h1>;
  else if (!begun) act = <h1>Ready to brew</h1>;
  else if (step?.water > 0) act = <><p>{step.label}, pour to</p><h1 className="target">{step.total}<i> g</i></h1></>;
  else act = <h1>{step?.label ?? "Get ready"}</h1>;

  return (
    <div className={`brewing tone-${recipe.temp}`}>
      <div className="level" style={{ height: `${height(step?.total ?? 0)}%` }}>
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
        <button className="round" aria-pressed={sound} aria-label="Beep at each step" onClick={() => setSound(!sound)}>
          <Icon name={sound ? "sound" : "mute"} />
        </button>
      </div>

      <div className="act">
        <div className="clock" role="timer">{formatTime(timer.elapsed)}</div>
        <div aria-live="polite">{act}</div>
        {begun && !done && step?.note && <p>{step.note}</p>}
        {!begun && (
          <ul>
            <li>{formatNumber(recipe.dose, 1)} g coffee{recipe.grind && `, ${recipe.grind.toLowerCase()} grind`}</li>
            <li>{steps.at(-1).total} g {servedAs(recipe) === "cold" && "cold "}water{recipe.celsius > 0 && ` at ${recipe.celsius} °C`}</li>
            {recipe.ice > 0 && <li>{formatNumber(recipe.ice)} g ice</li>}
            <li>Scale at zero</li>
          </ul>
        )}
        {done && <p>Lift off the brewer{recipe.ice > 0 && " and stir until cold"}.</p>}
      </div>

      <div className="controls">
        {begun && !done && (
          <div className="next">
            <div className="wait"><span style={{ width: `${Math.min(100, ((timer.elapsed - from) / Math.max(1, until - from)) * 100)}%` }} /></div>
            <p><span>{next ? does(next) : "Finish"}</span><b>in {until - timer.elapsed > 90 ? formatTime(until - timer.elapsed) : `${Math.ceil(until - timer.elapsed)} s`}</b></p>
          </div>
        )}
        <div className="buttons">
          {done ? (
            <a className="pill primary" href={`#r-${recipe.id}`}>Back to recipe</a>
          ) : (
            <button className="pill primary" onClick={() => {
              if (timer.running) return timer.pause();
              unlock();
              timer.start();
            }}>{timer.running ? "Pause" : begun ? "Resume" : "Start with the first pour"}</button>
          )}
          {begun && <button className="pill" onClick={timer.reset}>Reset</button>}
        </div>
      </div>
    </div>
  );
}
