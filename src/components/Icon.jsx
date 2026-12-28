const PATHS = {
  back: "M15 5l-7 7 7 7",
  close: "M6 6l12 12M18 6L6 18",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  minus: "M6 12h12",
  plus: "M6 12h12M12 6v12",
  scale: "M4 9h16v10H4zM8 5h8M12 5v4M9 14h6",
  sound: "M4 10v4h4l5 4V6L8 10zM17 9q2 3 0 6",
  mute: "M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4",
};
export default function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" aria-hidden="true"
      strokeWidth={name === "more" ? 4 : 2.25} strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[name]} /></svg>
  );
}
