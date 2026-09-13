import { shuffle } from "@/lib/shuffle";

export interface VocabPair {
  front: string;
  back: string;
}

// Matches rows like:
//   "13 der Vater der Ayah"        -> term="der Vater", meaning="Ayah"
//   "1 Hallo – Halo"               -> term="Hallo", meaning="Halo"
//   "115 verdienen – menghasilkan uang"
const ROW_PATTERN = /^\d+\s+(.+?)\s+(?:der|die|das|–|-)\s+(.+)$/i;

// Lines that are clearly not table rows or continuations — export/watermark
// boilerplate commonly seen in PDFs exported from note-sharing sites.
const NOISE_PATTERN = /^(messages\.|lomoarcpsd|dit document|studeersnel|studocu)/i;

/**
 * Parses a "No | Term | Artikel | Meaning" style vocabulary table from
 * raw PDF lines into front/back pairs — no AI involved, so there's no
 * limit on how many rows can be turned into flashcards.
 *
 * This is a best-effort heuristic tuned to a fairly common table layout.
 * Rows it can't confidently parse are skipped rather than guessed at,
 * so the count returned may be lower than the total number of lines.
 */
export function parseVocabLines(lines: string[]): VocabPair[] {
  // Step 1: drop obvious noise, and merge lines that don't start a new
  // numbered row into the previous row (handles a translation that
  // wrapped onto a second line inside a table cell).
  const merged: string[] = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || NOISE_PATTERN.test(line)) continue;

    if (/^\d+\s/.test(line)) {
      merged.push(line);
    } else if (merged.length > 0) {
      merged[merged.length - 1] += " " + line;
    }
    // Lines before the first numbered row (e.g. table headers) are dropped.
  }

  // Step 2: parse each merged row into a front/back pair.
  const pairs: VocabPair[] = [];
  for (const line of merged) {
    const match = line.match(ROW_PATTERN);
    if (!match) continue;

    const front = match[1].trim();
    const back = match[2].trim();
    if (front && back) pairs.push({ front, back });
  }

  return pairs;
}

export interface AutoQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

/** Builds multiple-choice questions straight from parsed vocab pairs —
 * correct answer is the real translation, wrong options are other
 * entries' translations. No AI involved. */
export function buildVocabQuiz(pairs: VocabPair[]): AutoQuizQuestion[] {
  if (pairs.length < 4) return [];

  return pairs.map((pair) => {
    const distractorPool = pairs.filter((p) => p.back !== pair.back);
    const distractors = shuffle(distractorPool)
      .slice(0, 3)
      .map((p) => p.back);

    const options = shuffle([pair.back, ...distractors]);
    const correctIndex = options.indexOf(pair.back);

    return {
      question: `Apa arti dari "${pair.front}"?`,
      options,
      correctIndex,
      explanation: `"${pair.front}" artinya "${pair.back}".`,
    };
  });
}

/**
 * Parses a plain-text vocab list where each line is "term | meaning".
 * This is the reliable path — no table-layout guessing involved, since
 * you control the exact formatting when you create the .txt file.
 * Blank lines and lines without a "|" are skipped.
 */
export function parseVocabTxt(text: string): VocabPair[] {
  const pairs: VocabPair[] = [];

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line || !line.includes("|")) continue;

    const [front, ...rest] = line.split("|");
    const back = rest.join("|").trim();
    const trimmedFront = front.trim();

    if (trimmedFront && back) pairs.push({ front: trimmedFront, back });
  }

  return pairs;
}
