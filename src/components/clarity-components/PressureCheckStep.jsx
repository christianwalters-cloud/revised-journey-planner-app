import { CRISIS_LINKS } from "../HelpfulLinksFilter";
import VideoCard from "../VideoCard";


export default function PressureCheckStep({ onReset, links = [], isCrisis = false }) {

  const renderHelplines = (prominent) => (
    <div className={prominent ? "helpline-panel prominent" : "helpline-panel"}>
      <h4>{prominent ? "You don't have to face this alone" : "Need to talk to someone?"}</h4>
      <ul>
        {CRISIS_LINKS.links.map((line) => (
          <li key={line.url}>
            <a href={line.url} target="_blank" rel="noopener noreferrer">
              {line.name}
            </a>
            {line.number && <p className="helpline-number">{line.number}</p>}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="step-fade-wrapper">
      <div className="reflections-section">
        <h3>Circumstantial Pressure Check</h3>
        <p className="step-hint">
          What extreme conditions or compounding weights are you navigating
          right now? Let's lay out why your nervous system's response makes
          sense.
        </p>
      </div>

      {isCrisis && renderHelplines(true)}

      <div className="validation-blurb-alert">
        <p>
          💡 <strong>Compassion Validation:</strong> Feeling this way isn't evidence, of being 
          a failure it's your body working overtime and your reaction is valid. These are tools 
          to try not a checklist to complete. Each one of them is to build skills over time and
          not managing to use them every time isn't a form of failure. It's all a part of learning. 
        </p>
      </div>

      {!isCrisis && (
        <div className="video-card-grid">
          {links.map((link) => (
            <VideoCard key={link.url} link={link} />
          ))}
        </div>
      )}

      {!isCrisis && renderHelplines(false)}

      <div className="center-btn-wrapper">
        <button type="button" className="back-btn" onClick={onReset}>
          Start Again
        </button>
      </div>
    </div>
  );
}