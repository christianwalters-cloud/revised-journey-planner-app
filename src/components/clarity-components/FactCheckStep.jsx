import ThoughtTextArea from "../../components/ThoughtTextArea";

export default function FactCheckStep({ value, onSave, onNext, onBack }) {
  return (
    <div className="step-fade-wrapper">
      <div className="reflections-section">
        <h3 id="fact-check-heading">2. The Reality Check</h3>
        <p className="step-hint" id="fact-check-hint">
          Is this specific thought undeniably, 100% true? Is it an absolute
          fact, or an emotional reaction?
        </p>
      </div>

      <ThoughtTextArea
        value={value}
        onChange={(e) => onSave(e.target.value)}
        placeholder="e.g., This is a reaction to fatigue, not an undeniable reality..."
        aria-labelledby="fact-check-heading"
        aria-describedby="fact-check-hint"
      />

      <div className="button-group-row">
        <button type="button" className="btn btn-cancel" onClick={onBack}>
          Back
        </button>
        <button
          type="button"
          className="btn btn-save"
          style={{ background: "var(--color-unlocked, #007acc)", color: "#ffffff" }}
          disabled={!value.trim()}
          onClick={onNext}
        >
          Continue →
        </button>
      </div>
    </div>
  );
}