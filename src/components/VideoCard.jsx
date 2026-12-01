import "../css/VideoCard.css";

// Pulls the 11-character video ID out of a YouTube URL
const getYouTubeId = (url) => {
  const match = url.match(/(?:v=|youtu\.be\/)([\w-]{11})/);
  return match ? match[1] : null;
};

export default function VideoCard({ link }) {
  const id = getYouTubeId(link.url);
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className="video-card"
    >
      {id && (
        <img
          src={`https://img.youtube.com/vi/${id}/hqdefault.jpg`}
          alt=""
          loading="lazy"
        />
      )}
      <span>{link.name}</span>
    </a>
  );
}
