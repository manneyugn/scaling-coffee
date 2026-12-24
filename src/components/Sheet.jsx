import { useEffect, useRef } from "react";

// A menu that slides up from the bottom, near your thumb.
export default function Sheet({ label, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={label} onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}>
      <div className="sheet-body">
        {children}
        <button onClick={() => ref.current.close()}>Cancel</button>
      </div>
    </dialog>
  );
}
