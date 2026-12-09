export const CRISIS_LINKS =
  // 1. IMMEDIATE CRISIS & SUICIDAL THOUGHTS (Prioritize in code)
  {
    keywords: [
      // Suicide & variations/typos
      "suicide",
      "suicidal",
      "sucide",
      "suicde",
      "suiside",
      "suicidle",
      "suicidial",
      // Self-harm & spacing/hyphen variations
      "self harm",
      "self-harm",
      "selfharm",
      "self hram",
      "hurt myself",
      "hurting myself",
      "cut myself",
      "cutting myself",
      // Intent phrases & missing apostrophes
      "kill myself",
      "kil myself",
      "kll myself",
      "end it",
      "end it all",
      "end my life",
      "take my life",
      "don't want to live",
      "dont want to live",
      "do not want to live",
      "don't wanna live",
      "dont wanna live",
      "want to die",
      "wanna die",
      "better off dead",
    ],
    links: [
      {
        name: "Samaritans (UK) - Call 116 123 (Free, 24/7)",
        url: "https://samaritans.org",
      },
      {
        name: "Shout Crisis Text Line (UK) - Text 'SHOUT' to 85258",
        url: "https://giveusashout.org",
      },
      {
        name: "NHS Urgent Mental Health Services (Call 111 or 999 or go to A&E now)",
        url: "https://www.nhs.uk",
      },
      {
        name: "International Crisis Hotlines (Find A Helpline)",
        url: "https://findahelpline.com",
      },
    ],
  };


const HELPFUL_LINKS_LIBRARY = [
    // 2. GENERAL ANXIETY & OVERTHINKING (Your original category 1)
    {
        keywords: ["anxious", "anxiety", "worried", "fear", "scared"],
        links: [
        { name: "Grounding Skills for Anxiety", url: "https://youtu.be/1ao4xdDK9iE?si=XeXJdzslEJ8xdu6Q" },
        { name: "3-3-3 Grounding Exercise", url: "https://youtu.be/xpJfjThei3A?si=QlJ0C77O3qE04td-" },
        { name: "Breathing Exercises for Anxiety", url: "https://youtu.be/3-72jcwNi80?si=MLNJdrjZb6qMPImD" },
        { name: "How to Stop Overthinking", url: "https://youtu.be/28BkdLXQA-c?si=j4LESIJ-p10hBBGq" }
        ]
    },

    // 3. ACUTE PANIC ATTACKS & HYPERVENTILATION
    {
        keywords: ["panic", "panic attack", "can't breathe", "heart racing", "freaking out", "losing control", "dying"],
        links: [
        { name: "Having a Panic Attack? The Anti-Struggle Technique", url: "https://www.youtube.com/watch?v=2CQpyA485wc" },
        { name: "How to Stop an Anxiety Attack (Guided Walkthrough)", url: "https://www.youtube.com/watch?v=tseK5lGAE78" },
        { name: "DBT TIPP Skill: Fastest Tool for Intense Emotions", url: "https://www.youtube.com/watch?v=JcwIIMfbgA0" }
        ]
    },

    // 4. STRESS & BURNOUT (Your original category 2)
    {
        keywords: ["stress", "overwhelmed", "work", "burnout", "pressure", "i can't", "i hate"],
        links: [
        { name: "3-Minute Stress Management", url: "https://youtu.be/grfXR6FAsI8?si=z42YSsd5oGgt0NJU" },
        { name: "Escaping the Anxiety/Burnout/Depression Cycle", url: "https://youtu.be/8vfLmShk7MM?si=3sL_qNS1JsdM1-8a" },
        { name: "Hypervigilance and Trauma", url: "https://youtu.be/NvUAM3otq1A?si=RGUVJk25kQAk9Mxt" }
        ]
    },

    // 5. DISSOCIATION, NUMBNESS & FREEZE RESPONSE
    {
        keywords: ["numb", "dissociating", "unreal", "frozen", "can't move", "disconnected", "empty", "shutdown"],
        links: [
        { name: "How to Turn off the Freeze Response", url: "https://youtu.be/s0l25LNmYT8?si=HIMjwPUcWrW1Gnje" },
        { name: "Crisis to Calm: 4 DBT Grounding & Reset Skills", url: "https://www.youtube.com/watch?v=wAucb7X13Ew" }
        ]
    },

    // 6. SHAME, GUILT & SELF-HATRED
    {
        keywords: ["worthless", "failure", "hate myself", "stupid", "useless", "burden", "ashamed", "guilty"],
        links: [
        { name: "How to Stop Beating Yourself Up (Self-Compassion)", url: "https://www.youtube.com/watch?v=AXsfI9Iqb4w" },
        { name: "Learn How to Face Your Flaws With Love and Courage", url: "https://www.youtube.com/watch?v=vU1-S3LgzC0" }
        ]
    },

    // 7. RACING THOUGHTS & INSOMNIA
    {
        keywords: ["can't sleep", "racing thoughts", "mind won't shut off", "awake", "insomnia", "crying"],
        links: [
        { name: "15-Minute Yoga Nidra for Sleep & Deep Rest", url: "https://www.youtube.com/watch?v=KNz-yBBOc48" },
        { name: "Non-Sleep Deep Rest (NSDR) 15-Minute Reset", url: "https://www.youtube.com/watch?v=3bMP0NSwPgw" }
        ]
    }
    ];

    const normalise = (text) => text.toLowerCase().replace(/[’‘]/g, "'");

    const matchesKeywords = (text, keyword, { prefix = false } = {}) => {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = prefix ? `\\b${escaped}` : `\\b${escaped}\\b`;
    return new RegExp(pattern, "i").test(normalise(text));
    };

export function analyzeThoughtForLinks(text) {
  if (!text) return { isCrisis: false, links: [] };

  const isCrisis = CRISIS_LINKS.keywords.some((kw) => matchesKeywords(text, kw));
  if (isCrisis) {
    return { isCrisis: true, links: CRISIS_LINKS.links };
  }

  const uniqueLinksMap = new Map();
  HELPFUL_LINKS_LIBRARY.forEach((cat) => {
    if (cat.keywords.some((kw) => matchesKeywords(text, kw, { prefix: true }))) {
      cat.links.forEach((link) => uniqueLinksMap.set(link.url, link));
    }
  });

  const isFallback = uniqueLinksMap.size === 0;
  if (uniqueLinksMap.size === 0) {
    const defaultCategory = HELPFUL_LINKS_LIBRARY.find((cat) =>
      cat.keywords.includes("anxious")
    );
    defaultCategory?.links.forEach((link) => uniqueLinksMap.set(link.url, link));
  }

  return {
    isCrisis: false,
    isFallback,
    links: Array.from(uniqueLinksMap.values()),
  };
}


