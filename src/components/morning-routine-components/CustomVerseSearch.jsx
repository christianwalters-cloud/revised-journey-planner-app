import { useState } from "react";
import { fetchVerse } from "../../Utils/BibleApi";

const MAX_LENGTH = 600; // stops someone pulling in a whole chapter

export default function CustomVerseSearch({ onSelect, isLimitReached }) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setErrorMsg("");
    setResult(null);

    const verse = await fetchVerse(query.trim());
    setIsLoading(false);

    if (!verse) {
      setErrorMsg("Couldn't find that verse. Try a format like John 3:16.");
    } else if (verse.text.length > MAX_LENGTH) {
      setErrorMsg("That passage is quite long. Try a single verse or a few verses.");
    } else {
      setResult(verse);
    }
  };

  const handleUse = () => {
    onSelect({
      id: "custom",
      text: result.text,
      verse: `${result.reference} (${result.translation})`,
    });
    setResult(null);
    setQuery("");
  };

  return (
    <div className="custom-verse-search">
      <h4 className="sub-section-title">Or find your own verse</h4>

      <form onSubmit={handleSearch} className="custom-verse-form">
        <label htmlFor="custom-verse-input" className="sr-only">
          Bible reference
        </label>
        <input
          id="custom-verse-input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. Psalm 23:1 or Philippians 4:6-7"
        />
        <button type="submit" className="complete-btn" disabled={isLoading || !query.trim()}>
          {isLoading ? "Searching..." : "Find"}
        </button>
      </form>

      {errorMsg && <p role="alert" className="custom-verse-error">{errorMsg}</p>}

      {result && (
        <div className="custom-verse-preview" role="status">
          <p>"{result.text}"</p>
          <strong>
            {result.reference} ({result.translation})
          </strong>
          <button
            type="button"
            className="complete-btn"
            onClick={handleUse}
            disabled={isLimitReached}
          >
            Use this verse
          </button>
          {isLimitReached && (
            <p className="step-hint">Remove your current verse first to use this one.</p>
          )}
        </div>
      )}
    </div>
  );
}