export interface AnalysisResult {
  charCount: number;
  charCountNoSpaces: number;
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  readingTimeMinutes: number;
  readingLevel: {
    score: number;
    grade: string;
    description: string;
  };
  uniqueWordCount: number;
  mostCommonWords: Array<{ word: string; count: number }>;
  longestWord: string;
}

function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length <= 2) return 1;

  let count = 0;
  const vowels = "aeiouy";
  let prevVowel = false;

  for (let i = 0; i < w.length; i++) {
    const isVowel = vowels.includes(w[i]);
    if (isVowel && !prevVowel) {
      count++;
    }
    prevVowel = isVowel;
  }

  // Silent e
  if (w.endsWith("e") && count > 1) {
    count--;
  }
  // -le ending
  if (w.endsWith("le") && w.length > 2 && !vowels.includes(w[w.length - 3])) {
    count++;
  }

  return Math.max(count, 1);
}

export function analyzeString(text: string): AnalysisResult {
  const charCount = text.length;
  const charCountNoSpaces = text.replace(/\s/g, "").length;

  const words = text.split(/\s+/).filter((w) => w.length > 0);
  const wordCount = words.length;

  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const sentenceCount = sentences.length;

  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  const paragraphCount = Math.max(paragraphs.length, text.trim().length > 0 ? 1 : 0);

  const readingTimeMinutes = Math.max(Math.ceil(wordCount / 200), wordCount > 0 ? 1 : 0);

  // Flesch-Kincaid
  const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  let fkScore = 0;
  let fkGrade = "N/A";
  let fkDescription = "Text too short to analyze";

  if (wordCount > 0 && sentenceCount > 0) {
    fkScore =
      206.835 -
      1.015 * (wordCount / sentenceCount) -
      84.6 * (totalSyllables / wordCount);
    fkScore = Math.round(fkScore * 10) / 10;

    if (fkScore >= 90) {
      fkGrade = "5th grade";
      fkDescription = "Very easy to read";
    } else if (fkScore >= 80) {
      fkGrade = "6th grade";
      fkDescription = "Easy to read";
    } else if (fkScore >= 70) {
      fkGrade = "7th grade";
      fkDescription = "Fairly easy to read";
    } else if (fkScore >= 60) {
      fkGrade = "8th-9th grade";
      fkDescription = "Plain English";
    } else if (fkScore >= 50) {
      fkGrade = "10th-12th grade";
      fkDescription = "Fairly difficult to read";
    } else if (fkScore >= 30) {
      fkGrade = "College";
      fkDescription = "Difficult to read";
    } else {
      fkGrade = "College graduate";
      fkDescription = "Very difficult to read";
    }
  }

  // Word frequency
  const wordFreq = new Map<string, number>();
  for (const w of words) {
    const lower = w.toLowerCase().replace(/[^a-z0-9'-]/g, "");
    if (lower.length > 0) {
      wordFreq.set(lower, (wordFreq.get(lower) || 0) + 1);
    }
  }

  const uniqueWordCount = wordFreq.size;

  const mostCommonWords = Array.from(wordFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word, count]) => ({ word, count }));

  const longestWord = words.reduce(
    (longest, w) => (w.length > longest.length ? w : longest),
    ""
  );

  return {
    charCount,
    charCountNoSpaces,
    wordCount,
    sentenceCount,
    paragraphCount,
    readingTimeMinutes,
    readingLevel: {
      score: fkScore,
      grade: fkGrade,
      description: fkDescription,
    },
    uniqueWordCount,
    mostCommonWords,
    longestWord,
  };
}
