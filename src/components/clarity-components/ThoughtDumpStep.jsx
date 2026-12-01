import ThoughtTextArea from "../../components/ThoughtTextArea";

export default function ThoughtDumpStep({ value, onSave, onNext, isSubmitting }) {
  return (
    <div className="step-fade-wrapper">
    <div className="reflections-section">
      <h3 id="thought-dump-heading">1. The Initial Thought Release</h3>
      <p className="step-hint" id="thought-dump-hint">
        Bring the heavy or critical thoughts taken captive out into the light.
        Type it exactly as it sounds:
      </p>
    </div>

    <ThoughtTextArea
      value={value}
      onChange={(e) => onSave(e.target.value)}
      placeholder="Type out what's clouding your focus..."
      aria-labelledby="thought-dump-heading"
      aria-describedby="thought-dump-hint"
    />

      <div className="center-btn-wrapper">
        <button
          type="button"
          className="btn btn-save"
          style={{
            background: "var(--color-unlocked, #007acc)",
            color: "#ffffff",
            padding: "12px 32px",
          }}
          disabled={isSubmitting || !value.trim()}
          onClick={onNext}
        >
          {isSubmitting ? "Saving..." : "Continue →"}
        </button>
      </div>
    </div>
  );
}
