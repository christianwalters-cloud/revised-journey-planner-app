import ThoughtTextArea from "../../components/ThoughtTextArea";

export default function FriendPerspectiveStep({ value, onSave, onNext, onBack }) {
  return (
    <div className="step-fade-wrapper">
      <div className="reflections-section">
        <h3 id="friend-heading">5. The Wise Counsel Lens</h3>
        <p className="step-hint" id="friend-hint">
          If a close friend or ally came to you carrying this exact level of
          pressure, what gentle words would you say to remind them of who they
          are?
        </p>
      </div>

      <ThoughtTextArea
        value={value}
        onChange={(e) => onSave(e.target.value)}
        placeholder="You are doing the best you can, do not be so harsh on your progress..."
        aria-labelledby="friend-heading"
        aria-describedby="friend-hint"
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