import { useState } from "react";
import "./safe-areas.css";

export function SafeAreas() {
  const [visible, toggle] = useState(true);
  return (
    <button className="guides" aria-pressed={visible} onClick={() => toggle(!visible)}>
      {visible ? "Hide" : "Show"} safe areas · 9∶16
    </button>
  );
}
