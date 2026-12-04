export function SkyModeSwitch({
  mode,
  sky,
  meteors,
}: {
  mode: "sky" | "meteors";
  sky: () => void;
  meteors: () => void;
}) {
  return (
    <div className="tonight-onward">
      <p>{mode === "sky" ? "Explore another sky experience" : "Return to your observing moment"}</p>
      <div className="observatory-actions tonight-mode" role="group" aria-label="Local sky view">
        <button
          type="button"
          aria-pressed={mode === "sky"}
          onClick={() => {
            if (mode !== "sky") sky();
          }}
        >
          Sky view
        </button>
        <button
          type="button"
          aria-pressed={mode === "meteors"}
          onClick={() => {
            if (mode !== "meteors") meteors();
          }}
        >
          Meteor Nights
        </button>
      </div>
    </div>
  );
}
