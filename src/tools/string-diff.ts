export type DiffType = "addition" | "deletion" | "unchanged";

export interface DiffSegment {
  type: DiffType;
  value: string;
  position: { start: number; end: number };
}

export interface DiffResult {
  mode: "character" | "word" | "line";
  segments: DiffSegment[];
  summary: {
    additions: number;
    deletions: number;
    unchanged: number;
  };
}

function lcs<T>(a: T[], b: T[]): T[] {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const result: T[] = [];
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) {
      result.unshift(a[i - 1]);
      i--;
      j--;
    } else if (dp[i - 1][j] > dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  return result;
}

function computeDiff(oldTokens: string[], newTokens: string[]): DiffSegment[] {
  const common = lcs(oldTokens, newTokens);
  const segments: DiffSegment[] = [];

  let oi = 0;
  let ni = 0;
  let ci = 0;
  let pos = 0;

  while (ci < common.length) {
    // Deletions from old
    while (oi < oldTokens.length && oldTokens[oi] !== common[ci]) {
      const start = pos;
      const value = oldTokens[oi];
      segments.push({
        type: "deletion",
        value,
        position: { start, end: start + value.length },
      });
      oi++;
    }

    // Additions from new
    while (ni < newTokens.length && newTokens[ni] !== common[ci]) {
      const start = pos;
      const value = newTokens[ni];
      segments.push({
        type: "addition",
        value,
        position: { start, end: start + value.length },
      });
      pos += value.length;
      ni++;
    }

    // Unchanged
    if (ci < common.length) {
      const value = common[ci];
      const start = pos;
      segments.push({
        type: "unchanged",
        value,
        position: { start, end: start + value.length },
      });
      pos += value.length;
      oi++;
      ni++;
      ci++;
    }
  }

  // Remaining deletions
  while (oi < oldTokens.length) {
    const value = oldTokens[oi];
    segments.push({
      type: "deletion",
      value,
      position: { start: pos, end: pos + value.length },
    });
    oi++;
  }

  // Remaining additions
  while (ni < newTokens.length) {
    const value = newTokens[ni];
    segments.push({
      type: "addition",
      value,
      position: { start: pos, end: pos + value.length },
    });
    pos += value.length;
    ni++;
  }

  return segments;
}

export function diffStrings(
  oldStr: string,
  newStr: string,
  mode: "character" | "word" | "line" = "word"
): DiffResult {
  let oldTokens: string[];
  let newTokens: string[];

  switch (mode) {
    case "character":
      oldTokens = oldStr.split("");
      newTokens = newStr.split("");
      break;
    case "word":
      oldTokens = oldStr.split(/(\s+)/).filter((t) => t.length > 0);
      newTokens = newStr.split(/(\s+)/).filter((t) => t.length > 0);
      break;
    case "line":
      oldTokens = oldStr.split("\n");
      newTokens = newStr.split("\n");
      break;
  }

  const segments = computeDiff(oldTokens, newTokens);

  const summary = {
    additions: segments.filter((s) => s.type === "addition").length,
    deletions: segments.filter((s) => s.type === "deletion").length,
    unchanged: segments.filter((s) => s.type === "unchanged").length,
  };

  return { mode, segments, summary };
}
