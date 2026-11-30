export default function TopResourcesCard({ topVideos }) {
  if (!topVideos || topVideos.length === 0) return null;

  return (
    <div className="report-card top-resources-card">
      <div className="card-header">
        <h3>🌿 Most Recurring Grounding Tools</h3>
        <p className="card-subtitle">
          Videos matched most frequently to your high-pressure moments over the last 30 days
        </p>
      </div>

      <ul className="top-resources-list">
        {topVideos.map((video) => (
          <li key={video.url} className="top-resource-item">
            <a
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              className="top-resource-link"
            >
              <span className="resource-name">{video.name}</span>
              <span className="resource-badge">
                Matched {video.count}× ↗
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
