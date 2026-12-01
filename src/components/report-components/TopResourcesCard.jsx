import VideoCard from "../../components/VideoCard"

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

      <ul className="video-card-grid top-resources-list">
        {topVideos.map((video) => (
          <li key={video.url} className="top-resource-item">
            <VideoCard link={video} />
          </li>
        ))}
      </ul>
    </div>
  );
}