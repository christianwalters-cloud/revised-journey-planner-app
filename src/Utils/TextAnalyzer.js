import { analyzeThoughtForLinks } from "../components/HelpfulLinksFilter";
import { patternIndicators } from "./ThinkingPatterns";
// Text analyzer for the monthly report
export function calculateTopPatterns(struggleArray, clarityArray = []) {
  const combinedTextItems = [];

  if (struggleArray && struggleArray.length > 0) {
    struggleArray.forEach((item) => {
      if (item.struggle_text) combinedTextItems.push(item.struggle_text);
    });
  }

  if (clarityArray && clarityArray.length > 0) {
    clarityArray.forEach((item) => {
      if (item.raw_thought) combinedTextItems.push(item.raw_thought);
    });
  }

  if (combinedTextItems.length === 0) return [];

  const frequencyMap = {};

  // Matches whole words/phrases only, so "should" doesn't match "shoulder"
  const containsPhrase = (text, phrase) => {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(text);
  };

  combinedTextItems.forEach((text) => {
    // Phones often type curly apostrophes (’), so swap them for straight ones
    const normalised = text.replace(/[’‘]/g, "'");

    patternIndicators.forEach((indicator) => {
      if (
        indicator.keywords.some((keyword) =>
          containsPhrase(normalised, keyword),
        )
      ) {
        frequencyMap[indicator.label] =
          (frequencyMap[indicator.label] || 0) + 1;
      }
    });
  });

  return Object.keys(frequencyMap)
    .map((label) => {
      const indicator = patternIndicators.find((p) => p.label === label);
      return {
        word: label,
        count: frequencyMap[label],
        description: indicator.description,
        tip: indicator.tip,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
}

// Extracts the encouraging advice sentences/phrases from a friends perspective
export function calculateTopFriendPerspectives(clarityArray) {
  if (!clarityArray || clarityArray.length === 0) return [];
  const textItems = clarityArray
    .map((item) => item.friend_perspective)
    .filter(Boolean);
  return runPhraseFrequencyAnalysis(textItems);
}

// Extracts whole biblical promises/verses/phrases that keep coming up
export function calculateTopBiblicalTruths(clarityArray) {
  if (!clarityArray || clarityArray.length === 0) return [];
  const textItems = clarityArray
    .map((item) => item.biblical_truth)
    .filter(Boolean);
  return runPhraseFrequencyAnalysis(textItems);
}

// 🏆 tracks major wins and scores them to see what to highlight
export function extractBigWins(winsArray) {
  if (!winsArray || winsArray.length === 0) return [];

  const premiumWinKeywords = [
    "overcame",
    "conquered",
    "breakthrough",
    "proud",
    "finally",
    "completed",
    "finished",
    "achieved",
    "learned",
    "restored",
    "peaceful",
    "resolved",
    "shared",
    "connected",
  ];

  const scoredWins = winsArray.map((win) => {
    let score = 0;
    const text = win.win_text || "";
    const textLower = text.toLowerCase();

    if (text.length > 45) score += 2;
    if (text.length > 80) score += 3;

    premiumWinKeywords.forEach((keyword) => {
      if (textLower.includes(keyword)) {
        score += 2;
      }
    });

    if (win.source === "night_strengths") score += 1;

    return { ...win, finalScore: score };
  });

  return scoredWins.sort((a, b) => b.finalScore - a.finalScore).slice(0, 3);
}

// 🎥 Extracts the most frequently triggered grounding videos from high-pressure logs
export function calculateTopSuggestedVideos(pressureLogs, limit = 3) {
  if (!pressureLogs || pressureLogs.length === 0) return [];
  const counts = new Map();

  pressureLogs.forEach((entry) => {
    const { isCrisis, isFallback, links } = analyzeThoughtForLinks(entry.raw_thought);
    if (isCrisis || isFallback) return;

    links.forEach((link) => {
      const existing = counts.get(link.url);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(link.url, { ...link, count: 1 });
      }
    });
  });

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

// makes sure things are displayed as sentences and breaks them up
function runPhraseFrequencyAnalysis(textItems) {
  if (textItems.length === 0) return [];
  const phraseMap = {};

  textItems.forEach((rawText) => {
    const sentences = rawText.split(/[.!?]/);

    sentences.forEach((sentence) => {
      let cleanSentence = sentence.trim().replace(/^["']+|["']+$/g, "");
      if (cleanSentence.length < 15) return; // Ignore short filler phrases

      const matchKey = cleanSentence.toLowerCase().replace(/[^a-z0-9]/g, "");

      if (!phraseMap[matchKey]) {
        phraseMap[matchKey] = {
          displayPhrase: cleanSentence,
          count: 1,
        };
      } else {
        phraseMap[matchKey].count += 1;
      }
    });
  });

  // Sort by highest repeating count first
  return Object.values(phraseMap)
    .sort(
      (a, b) =>
        b.count - a.count || b.displayPhrase.length - a.displayPhrase.length,
    )
    .map((item) => ({ word: item.displayPhrase, count: item.count }))
    .slice(0, 3);
}
