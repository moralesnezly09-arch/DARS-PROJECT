/* ============================================================================
   DARS Intelligent Related-Study & Duplicate Detection Engine
   Uses TF-IDF weighted cosine similarity, character bigram Dice similarity,
   and keyword overlap to identify related studies and prevent duplicates.
   ============================================================================ */

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "he",
  "in", "is", "it", "its", "of", "on", "that", "the", "to", "was", "were",
  "will", "with", "this", "these", "those", "using", "used", "use", "based",
  "study", "research", "paper", "system", "application", "development", "design",
  "implementation", "analysis", "evaluation", "cics", "bsit", "bsis", "students",
  "student", "management", "web", "mobile", "digital", "through", "into", "their",
]);

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(value, removeStopwords = true) {
  const words = normalizeText(value).split(" ").filter(Boolean);
  if (!removeStopwords) return words;
  return words.filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

function getBigrams(str) {
  const clean = normalizeText(str).replace(/\s+/g, " ");
  const bigrams = new Map();
  for (let i = 0; i < clean.length - 1; i++) {
    const bg = clean.slice(i, i + 2);
    bigrams.set(bg, (bigrams.get(bg) || 0) + 1);
  }
  return bigrams;
}

function diceSimilarity(a, b) {
  const normA = normalizeText(a);
  const normB = normalizeText(b);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const bgA = getBigrams(normA);
  const bgB = getBigrams(normB);
  let intersection = 0;
  let totalA = 0;
  let totalB = 0;

  bgA.forEach((count) => {
    totalA += count;
  });
  bgB.forEach((count) => {
    totalB += count;
  });

  bgA.forEach((countA, key) => {
    const countB = bgB.get(key) || 0;
    intersection += Math.min(countA, countB);
  });

  if (totalA + totalB === 0) return 0;
  return (2 * intersection) / (totalA + totalB);
}

function jaccardSimilarity(tokensA, tokensB) {
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  if (setA.size === 0 || setB.size === 0) return 0;

  let overlap = 0;
  setA.forEach((t) => {
    if (setB.has(t)) overlap += 1;
  });

  const union = setA.size + setB.size - overlap;
  return union === 0 ? 0 : overlap / union;
}

function buildTermFreq(tokens) {
  const tf = new Map();
  tokens.forEach((t) => {
    tf.set(t, (tf.get(t) || 0) + 1);
  });
  const total = tokens.length || 1;
  tf.forEach((count, key) => {
    tf.set(key, count / total);
  });
  return tf;
}

function cosineFromMaps(vecA, vecB) {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  vecA.forEach((val, key) => {
    normA += val * val;
    if (vecB.has(key)) {
      dot += val * vecB.get(key);
    }
  });

  vecB.forEach((val) => {
    normB += val * val;
  });

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function computePaperTextTokens(paper) {
  const keywordsStr = Array.isArray(paper.keywords)
    ? paper.keywords.join(" ")
    : String(paper.keywords || "");

  // Weight title and keywords higher by repeating them in the token bag
  const titleTokens = tokenize(paper.title, true);
  const keywordTokens = tokenize(keywordsStr, true);
  const abstractTokens = tokenize(paper.abstract, true);

  return [
    ...titleTokens,
    ...titleTokens,
    ...keywordTokens,
    ...keywordTokens,
    ...abstractTokens,
  ];
}

function findRelatedStudies(target, candidates = [], limit = 5) {
  if (!target || !candidates.length) return [];

  const targetId = target._id ? target._id.toString() : null;
  const filteredCandidates = candidates.filter(
    (c) => !targetId || c._id.toString() !== targetId
  );

  if (!filteredCandidates.length) return [];

  const allDocsTokens = [
    computePaperTextTokens(target),
    ...filteredCandidates.map(computePaperTextTokens),
  ];

  // Document frequency across corpus for TF-IDF weighting
  const df = new Map();
  allDocsTokens.forEach((tokens) => {
    new Set(tokens).forEach((t) => {
      df.set(t, (df.get(t) || 0) + 1);
    });
  });

  const numDocs = allDocsTokens.length;
  const toTfIdf = (tokens) => {
    const tf = buildTermFreq(tokens);
    const tfidf = new Map();
    tf.forEach((tfVal, term) => {
      const idf = Math.log((numDocs + 1) / ((df.get(term) || 0) + 1)) + 1;
      tfidf.set(term, tfVal * idf);
    });
    return tfidf;
  };

  const targetVec = toTfIdf(allDocsTokens[0]);
  const targetTitleTokens = tokenize(target.title, true);
  const targetKeywords = new Set(
    (Array.isArray(target.keywords)
      ? target.keywords
      : String(target.keywords || "").split(",")
    )
      .map((k) => normalizeText(k))
      .filter(Boolean)
  );

  const scored = filteredCandidates.map((candidate, index) => {
    const candidateTokens = allDocsTokens[index + 1];
    const candidateVec = toTfIdf(candidateTokens);

    const semanticCosine = cosineFromMaps(targetVec, candidateVec);
    const titleDice = diceSimilarity(target.title, candidate.title);
    const titleTokenScore = jaccardSimilarity(
      targetTitleTokens,
      tokenize(candidate.title, true)
    );

    const candidateKeywords = (Array.isArray(candidate.keywords)
      ? candidate.keywords
      : []
    )
      .map((k) => normalizeText(k))
      .filter(Boolean);

    const matchedKeywords = candidateKeywords.filter((k) =>
      targetKeywords.has(k)
    );
    const keywordOverlap =
      targetKeywords.size > 0 && candidateKeywords.length > 0
        ? matchedKeywords.length /
          Math.max(targetKeywords.size, candidateKeywords.length)
        : 0;

    const sameCourse =
      target.course &&
      candidate.course &&
      String(target.course).toUpperCase() ===
        String(candidate.course).toUpperCase()
        ? 0.08
        : 0;

    const rawScore =
      semanticCosine * 0.52 +
      Math.max(titleDice, titleTokenScore) * 0.28 +
      keywordOverlap * 0.12 +
      sameCourse;

    const similarityScore = Math.min(99, Math.round(rawScore * 100));
    const titleSimilarity = Math.round(titleDice * 100);

    // Collect top shared meaningful concepts for explanation
    const targetTokenSet = new Set(allDocsTokens[0]);
    const sharedTopics = [];
    new Set(candidateTokens).forEach((term) => {
      if (targetTokenSet.has(term) && !sharedTopics.includes(term)) {
        sharedTopics.push(term);
      }
    });

    const plainCandidate =
      typeof candidate.toObject === "function"
        ? candidate.toObject()
        : { ...candidate };

    return {
      ...plainCandidate,
      similarityScore,
      titleSimilarity,
      matchedTopics: [
        ...new Set([...matchedKeywords, ...sharedTopics]),
      ].slice(0, 5),
    };
  });

  return scored
    .filter((item) => item.similarityScore >= 12)
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, limit);
}

function detectDuplicatePaper(title, abstract = "", candidates = [], excludeId = null) {
  const normTargetTitle = normalizeText(title);
  if (!normTargetTitle) {
    return { isDuplicate: false, conflictPaper: null };
  }

  const target = {
    _id: excludeId,
    title,
    abstract,
    keywords: [],
  };

  let bestConflict = null;

  for (const candidate of candidates) {
    if (excludeId && candidate._id.toString() === excludeId.toString()) {
      continue;
    }

    const normCandidateTitle = normalizeText(candidate.title);
    const exactTitleMatch = normTargetTitle === normCandidateTitle;
    const titleDice = diceSimilarity(title, candidate.title);
    const titleJaccard = jaccardSimilarity(
      tokenize(title, false),
      tokenize(candidate.title, false)
    );
    const titleSim = Math.max(titleDice, titleJaccard);

    const abstractSim =
      abstract && candidate.abstract
        ? cosineFromMaps(
            buildTermFreq(tokenize(abstract, true)),
            buildTermFreq(tokenize(candidate.abstract, true))
          )
        : 0;

    const combined = titleSim * 0.65 + abstractSim * 0.35;

    const isDup =
      exactTitleMatch ||
      titleSim >= 0.84 ||
      (titleSim >= 0.62 && combined >= 0.74);

    if (isDup) {
      const score = exactTitleMatch ? 100 : Math.round(Math.max(titleSim, combined) * 100);
      if (!bestConflict || score > bestConflict.similarityScore) {
        bestConflict = {
          paper: {
            _id: candidate._id,
            title: candidate.title,
            author: candidate.author,
            year: candidate.year,
            course: candidate.course,
            status: candidate.status,
          },
          similarityScore: score,
          titleSimilarity: Math.round(titleSim * 100),
          reason: exactTitleMatch
            ? "An approved research paper with the exact same title already exists."
            : `Substantially similar title/study (${score}% match) already exists in the archive.`,
        };
      }
    }
  }

  return {
    isDuplicate: Boolean(bestConflict),
    conflictPaper: bestConflict ? bestConflict.paper : null,
    similarityScore: bestConflict ? bestConflict.similarityScore : 0,
    reason: bestConflict ? bestConflict.reason : "",
  };
}

module.exports = {
  findRelatedStudies,
  detectDuplicatePaper,
  normalizeText,
};
