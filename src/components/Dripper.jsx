// Each brewer has its own shape and its own pastel: [body, shadow].
const COLORS = {
  coral: ["#ffb3ae", "#f58f8c"], lilac: ["#d3c4ff", "#b09bf0"], mint: ["#b4ebd2", "#86cfae"],
  butter: ["#ffe08f", "#f2c35c"], sky: ["#b3dcff", "#86bdf0"], rose: ["#ffc2dd", "#f297bd"],
  peach: ["#ffd0a8", "#f7ad73"],
};
const KNOWN = [
  [/aeropress/, "aero", "sky"], [/french press/, "press", "rose"], [/cold brew/, "jar", "sky"],
  [/siphon/, "globe", "peach"], [/phin/, "phin", "butter"], [/mugen switch/, "valve", "lilac"],
  [/orea/, "flat", "mint"], [/pulsar|flat/, "flat", "butter"], [/gina/, "valve", "rose"],
  [/mugen/, "mugen", "lilac"], [/origami/, "pleated", "mint"], [/switch|clever/, "valve", "butter"],
  [/wave|kalita/, "flat", "sky"], [/april/, "flat", "peach"], [/solo/, "flat", "lilac"],
  [/cafec|flower/, "pleated", "rose"], [/chemex/, "cone", "peach"], [/v60/, "cone", "coral"],
];
function styleOf(brewer) {
  const b = brewer.toLowerCase();
  const known = KNOWN.find(([test]) => test.test(b));
  if (known) return { kind: known[1], colors: COLORS[known[2]] };
  // Brewers you add get a colour that stays the same for that name.
  const names = Object.keys(COLORS);
  const hash = [...b].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return { kind: "cone", colors: COLORS[names[hash % names.length]] };
}
const lines = (count, top, bottom) =>
  Array.from({ length: count }, (_, i) => {
    const t = (i + 1) / (count + 1);
    return `M${top[0] + (top[1] - top[0]) * t} 22 L${bottom[0] + (bottom[1] - bottom[0]) * t} 62`;
  }).join(" ");

const SHAPES = {
  cone: ["M22 16 H98 Q103 16 100 21 L71 63 Q69 66 66 66 H54 Q51 66 49 63 L20 21 Q17 16 22 16 Z", "M40 22 Q44 46 57 61 M60 22 Q54 44 63 61 M80 22 Q68 42 68 58"],
  mugen: ["M22 16 H98 Q103 16 100 21 L71 63 Q69 66 66 66 H54 Q51 66 49 63 L20 21 Q17 16 22 16 Z", "M44 23 L56 46 M60 23 V46 M76 23 L64 46"],
  pleated: ["M17 18 Q21 9 26 16 Q30 23 34 16 Q38 9 43 16 Q47 23 51 16 Q55 9 60 16 Q64 23 69 16 Q73 9 77 16 Q81 23 86 16 Q90 9 94 16 Q99 9 103 18 L71 63 Q69 66 66 66 H54 Q51 66 49 63 Z", lines(6, [22, 98], [50, 70])],
  valve: ["M22 14 H98 Q103 14 100 19 L74 52 H77 Q81 52 81 56 V63 Q81 67 77 67 H43 Q39 67 39 63 V56 Q39 52 43 52 H46 L20 19 Q17 14 22 14 Z", "M42 20 Q45 38 55 49 M60 20 Q55 36 62 49 M78 20 Q68 36 67 48"],
  flat: ["M26 18 H94 Q99 18 98 23 L87 62 Q86 66 82 66 H38 Q34 66 33 62 L22 23 Q21 18 26 18 Z", lines(5, [26, 94], [38, 82])],
};
Object.assign(SHAPES, {
  aero: ["M44 22 H76 V60 Q76 66 70 66 H50 Q44 66 44 60 Z", "M52 34 H60 M52 43 H60 M52 52 H60"],
  phin: ["M34 26 H86 V58 Q86 66 78 66 H42 Q34 66 34 58 Z", "M44 56 H76"],
  globe: ["M60 10 A27 27 0 0 1 72 61 V66 H48 V61 A27 27 0 0 1 60 10 Z", "M42 34 Q44 24 53 20"],
  press: ["M38 26 H82 V64 Q82 70 76 70 H44 Q38 70 38 64 Z", "M46 48 H74"],
  jar: ["M42 22 H78 Q84 26 84 34 V62 Q84 70 76 70 H44 Q36 70 36 62 V34 Q36 26 42 22 Z", "M46 40 V58"],
});
const LINE = { stroke: "var(--line-art)", strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" };

const PAPER = ["cone", "mugen", "pleated", "valve", "flat"];
const VESSELS = ["press", "jar"];

function Body({ brewer }) {
  const { kind, colors: [body, shadow] } = styleOf(brewer);
  const [outline, ribs] = SHAPES[kind];
  return (
    <>
      {kind === "aero" && <path d="M50 22 V8 H46 V3 H74 V8 H70 V22 Z" fill="#fff" {...LINE} />}
      {kind === "phin" && <path d="M56 18 V12 H64 V18 M30 26 Q32 18 40 18 H80 Q88 18 90 26 Z" fill="#fff" {...LINE} />}
      {kind === "press" && <path d="M60 26 V8 M54 6 H66 M34 26 Q36 19 44 19 H76 Q84 19 86 26 Z M82 36 H92 V58 H82" fill="#fff" {...LINE} />}
      {kind === "jar" && <path d="M40 10 H80 V22 H40 Z" fill="#fff" {...LINE} />}
      {PAPER.includes(kind) && <path d="M31 16 L36 7 H84 L89 16 Z" fill="#fff" {...LINE} />}
      {kind === "valve" && <path d="M81 60 H92" {...LINE} strokeWidth="9" />}
      {kind === "valve" && <path d="M82 60 H92" stroke={shadow} strokeWidth="4" strokeLinecap="round" />}
      <path d={outline} fill={body} {...LINE} />
      <path d={ribs} fill="none" stroke={shadow} strokeWidth="3.5" strokeLinecap="round" />
      {!VESSELS.includes(kind) && <rect x="33" y="66" width="54" height="8" rx="4" fill={body} {...LINE} />}
    </>
  );
}

export const DripperIcon = ({ brewer }) => (
  <svg className="dripper-icon" viewBox="12 2 96 76" aria-hidden="true"><Body brewer={brewer} /></svg>
);

const SERVER = "M38 78 H82 L95 128 Q98 142 85 142 H35 Q22 142 25 128 Z";

const TALL = {
  press: "M34 40 H86 V132 Q86 142 76 142 H44 Q34 142 34 132 Z",
  jar: "M40 34 H80 Q92 40 92 54 V130 Q92 142 80 142 H40 Q28 142 28 130 V54 Q28 40 40 34 Z",
};

// French press and cold brew hold the coffee themselves.
function Vessel({ kind, colors: [body, shadow], cup, id }) {
  const top = 142 - (26 + Math.min(1, cup / 1000) * 62);
  return (
    <svg className="setup" viewBox="6 -14 114 160" aria-hidden="true">
      <clipPath id={id}><path d={TALL[kind]} /></clipPath>
      {kind === "press" && <path d="M86 58 H102 Q107 58 107 64 V108 Q107 114 102 114 H86" fill="none" {...LINE} strokeWidth="9" />}
      {kind === "press" && <path d="M86 58 H102 Q107 58 107 64 V108 Q107 114 102 114 H86" fill="none" stroke={body} strokeWidth="3.5" />}
      <path d={TALL[kind]} className="glass" />
      <g clipPath={`url(#${id})`}>
        <g className="liquid" style={{ transform: `translateY(${top}px)` }}>
          <rect x="16" width="88" height="140" fill="#8d5b4c" /><rect x="16" width="88" height="7" fill="#b98370" />
        </g>
        <path d="M43 56 V122" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".6" />
      </g>
      {kind === "press" && <path d="M60 28 V54 M38 54 H82" fill="none" {...LINE} strokeWidth="4" />}
      <path d={TALL[kind]} fill="none" {...LINE} />
      {kind === "press" ? (
        <>
          <path d="M60 26 V4" {...LINE} /><circle cx="60" cy="0" r="7" fill={shadow} {...LINE} />
          <path d="M30 40 Q32 24 46 24 H74 Q88 24 90 40 Z" fill={body} {...LINE} />
        </>
      ) : <rect x="36" y="16" width="48" height="18" rx="5" fill={body} {...LINE} />}
    </svg>
  );
}

// Brewer on a server. The coffee level follows the size of the drink.
export function Setup({ brewer, cup, iced, id }) {
  const look = styleOf(brewer);
  if (VESSELS.includes(look.kind)) return <Vessel {...look} cup={cup} id={id} />;
  const height = 12 + Math.min(1, cup / 800) * 44;
  const top = 142 - height;
  return (
    <svg className="setup" viewBox="6 -14 114 160" aria-hidden="true">
      {!iced && <path className="steam" d="M48 1 q-5 -5 0 -9 M60 1 q5 -6 0 -11 M72 1 q-5 -5 0 -9" />}
      <clipPath id={id}><path d={SERVER} /></clipPath>
      <path d="M88 92 H100 Q111 92 109 103 L107 113 Q105 122 94 121" fill="none" {...LINE} strokeWidth="9" />
      <path d="M88 92 H100 Q111 92 109 103 L107 113 Q105 122 94 121" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      <path d={SERVER} className="glass" />
      <g clipPath={`url(#${id})`}>
        <g className="liquid" style={{ transform: `translateY(${top}px)` }}>
          <rect x="16" width="88" height="80" fill="#8d5b4c" />
          <rect x="16" width="88" height="6" fill="#b98370" />
          {iced && (
            <g fill="#eefaff" stroke="#a9d8f5" strokeWidth="2">
              <rect x="33" y="-6" width="16" height="16" rx="4" transform="rotate(-14 40 2)" />
              <rect x="53" y="-3" width="16" height="16" rx="4" transform="rotate(10 60 4)" />
              <rect x="72" y="-7" width="16" height="16" rx="4" transform="rotate(-6 79 1)" />
            </g>
          )}
        </g>
        <path d="M43 86 L36 122" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".75" />
      </g>
      <path d={SERVER} fill="none" {...LINE} />
      <Body brewer={brewer} />
    </svg>
  );
}
