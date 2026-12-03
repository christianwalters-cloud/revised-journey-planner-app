const BIBLE_API_URL = "https://bible-api.com/";

export async function fetchVerse(reference) {
  const url = `${BIBLE_API_URL}${encodeURIComponent(reference)}`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null; // e.g. "Jhon 3:16" or a verse that doesn't exist

    const data = await res.json();
    return {
      reference: data.reference,
      text: data.text.trim(),
      translation: data.translation_name,
    };
  } catch (err) {
    console.error("Verse lookup failed:", err);
    return null;
  }
}