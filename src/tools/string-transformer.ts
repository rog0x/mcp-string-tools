export interface TransformOptions {
  operation: string;
  text: string;
  maskChar?: string;
  maxLength?: number;
  wrapWidth?: number;
  ellipsis?: string;
}

export interface TransformResult {
  original: string;
  transformed: string;
  operation: string;
  details?: Record<string, unknown>;
}

function removeDuplicateLines(text: string): TransformResult {
  const lines = text.split("\n");
  const seen = new Set<string>();
  const unique: string[] = [];
  let removed = 0;

  for (const line of lines) {
    if (!seen.has(line)) {
      seen.add(line);
      unique.push(line);
    } else {
      removed++;
    }
  }

  return {
    original: text,
    transformed: unique.join("\n"),
    operation: "remove_duplicate_lines",
    details: { linesRemoved: removed, linesRemaining: unique.length },
  };
}

function removeExtraWhitespace(text: string): TransformResult {
  const transformed = text
    .replace(/[^\S\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^ +| +$/gm, "")
    .trim();

  return {
    original: text,
    transformed,
    operation: "remove_extra_whitespace",
  };
}

function extractEmails(text: string): TransformResult {
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const matches = text.match(emailRegex) || [];

  return {
    original: text,
    transformed: matches.join("\n"),
    operation: "extract_emails",
    details: { count: matches.length, emails: matches },
  };
}

function extractUrls(text: string): TransformResult {
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`[\]]+/g;
  const matches = text.match(urlRegex) || [];

  return {
    original: text,
    transformed: matches.join("\n"),
    operation: "extract_urls",
    details: { count: matches.length, urls: matches },
  };
}

function extractPhoneNumbers(text: string): TransformResult {
  const phoneRegex =
    /(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}/g;
  const matches = text.match(phoneRegex) || [];

  return {
    original: text,
    transformed: matches.join("\n"),
    operation: "extract_phone_numbers",
    details: { count: matches.length, phoneNumbers: matches },
  };
}

function maskSensitiveData(text: string, maskChar: string = "*"): TransformResult {
  let transformed = text;
  let maskedCount = 0;

  // Mask emails: keep first 2 chars + domain
  transformed = transformed.replace(
    /([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
    (_match, local: string, domain: string) => {
      maskedCount++;
      const keep = local.slice(0, 2);
      return keep + maskChar.repeat(Math.max(local.length - 2, 3)) + "@" + domain;
    }
  );

  // Mask phone numbers: keep last 4
  transformed = transformed.replace(
    /(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}/g,
    (match) => {
      maskedCount++;
      const digits = match.replace(/\D/g, "");
      const last4 = digits.slice(-4);
      return maskChar.repeat(digits.length - 4) + last4;
    }
  );

  // Mask credit card numbers: keep last 4
  transformed = transformed.replace(
    /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
    (match) => {
      maskedCount++;
      const digits = match.replace(/\D/g, "");
      const last4 = digits.slice(-4);
      return maskChar.repeat(12) + last4;
    }
  );

  return {
    original: text,
    transformed,
    operation: "mask_sensitive_data",
    details: { maskedCount },
  };
}

function truncateWithEllipsis(
  text: string,
  maxLength: number = 100,
  ellipsis: string = "..."
): TransformResult {
  if (text.length <= maxLength) {
    return {
      original: text,
      transformed: text,
      operation: "truncate",
      details: { truncated: false },
    };
  }

  const cutoff = maxLength - ellipsis.length;
  // Try to cut at word boundary
  const lastSpace = text.lastIndexOf(" ", cutoff);
  const breakAt = lastSpace > cutoff * 0.7 ? lastSpace : cutoff;

  return {
    original: text,
    transformed: text.slice(0, breakAt).trimEnd() + ellipsis,
    operation: "truncate",
    details: {
      truncated: true,
      originalLength: text.length,
      newLength: breakAt + ellipsis.length,
    },
  };
}

function wrapText(text: string, width: number = 80): TransformResult {
  const lines = text.split("\n");
  const wrapped: string[] = [];

  for (const line of lines) {
    if (line.length <= width) {
      wrapped.push(line);
      continue;
    }

    const words = line.split(" ");
    let current = "";

    for (const word of words) {
      if (current.length === 0) {
        current = word;
      } else if (current.length + 1 + word.length <= width) {
        current += " " + word;
      } else {
        wrapped.push(current);
        current = word;
      }
    }
    if (current.length > 0) {
      wrapped.push(current);
    }
  }

  return {
    original: text,
    transformed: wrapped.join("\n"),
    operation: "wrap_text",
    details: { width, lineCount: wrapped.length },
  };
}

export function transformString(options: TransformOptions): TransformResult {
  const { operation, text, maskChar, maxLength, wrapWidth, ellipsis } = options;

  switch (operation) {
    case "remove_duplicate_lines":
      return removeDuplicateLines(text);
    case "remove_extra_whitespace":
      return removeExtraWhitespace(text);
    case "extract_emails":
      return extractEmails(text);
    case "extract_urls":
      return extractUrls(text);
    case "extract_phone_numbers":
      return extractPhoneNumbers(text);
    case "mask_sensitive_data":
      return maskSensitiveData(text, maskChar);
    case "truncate":
      return truncateWithEllipsis(text, maxLength, ellipsis);
    case "wrap_text":
      return wrapText(text, wrapWidth);
    default:
      throw new Error(
        `Unknown operation: ${operation}. Available: remove_duplicate_lines, remove_extra_whitespace, extract_emails, extract_urls, extract_phone_numbers, mask_sensitive_data, truncate, wrap_text`
      );
  }
}
