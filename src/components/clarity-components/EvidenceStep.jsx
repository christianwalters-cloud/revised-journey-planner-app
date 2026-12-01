import ThoughtTextArea from "../../components/ThoughtTextArea";

export default function EvidenceStep({ title, desc, placeholder, value, onSave, onNext, onBack }) {
  return (
    <div className="step-fade-wrapper">
      <div className="reflections-section">
        <h3 id="evidence-heading">{title}</h3>
        <p className="step-hint" id="evidence-hint">{desc}</p>
      </div>

      <ThoughtTextArea
        value={value}
        onChange={(e) => onSave(e.target.value)}
        placeholder={placeholder}
        aria-labelledby="evidence-heading"
        aria-describedby="evidence-hint"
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