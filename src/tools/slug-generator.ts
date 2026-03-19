export interface SlugOptions {
  text: string;
  separator?: string;
  maxLength?: number;
  lowercase?: boolean;
}

export interface SlugResult {
  original: string;
  slug: string;
  length: number;
  wasTruncated: boolean;
}

const TRANSLITERATION_MAP: Record<string, string> = {
  "\u00e0": "a", "\u00e1": "a", "\u00e2": "a", "\u00e3": "a", "\u00e4": "a", "\u00e5": "a",
  "\u00e6": "ae",
  "\u00e7": "c",
  "\u00e8": "e", "\u00e9": "e", "\u00ea": "e", "\u00eb": "e",
  "\u00ec": "i", "\u00ed": "i", "\u00ee": "i", "\u00ef": "i",
  "\u00f0": "d",
  "\u00f1": "n",
  "\u00f2": "o", "\u00f3": "o", "\u00f4": "o", "\u00f5": "o", "\u00f6": "o", "\u00f8": "o",
  "\u00f9": "u", "\u00fa": "u", "\u00fb": "u", "\u00fc": "u",
  "\u00fd": "y", "\u00ff": "y",
  "\u00fe": "th",
  "\u00df": "ss",
  "\u0100": "a", "\u0101": "a", "\u0102": "a", "\u0103": "a", "\u0104": "a", "\u0105": "a",
  "\u0106": "c", "\u0107": "c", "\u0108": "c", "\u0109": "c", "\u010a": "c", "\u010b": "c", "\u010c": "c", "\u010d": "c",
  "\u010e": "d", "\u010f": "d", "\u0110": "d", "\u0111": "d",
  "\u0112": "e", "\u0113": "e", "\u0114": "e", "\u0115": "e", "\u0116": "e", "\u0117": "e", "\u0118": "e", "\u0119": "e", "\u011a": "e", "\u011b": "e",
  "\u011c": "g", "\u011d": "g", "\u011e": "g", "\u011f": "g", "\u0120": "g", "\u0121": "g", "\u0122": "g", "\u0123": "g",
  "\u0124": "h", "\u0125": "h", "\u0126": "h", "\u0127": "h",
  "\u0128": "i", "\u0129": "i", "\u012a": "i", "\u012b": "i", "\u012c": "i", "\u012d": "i", "\u012e": "i", "\u012f": "i", "\u0130": "i", "\u0131": "i",
  "\u0139": "l", "\u013a": "l", "\u013b": "l", "\u013c": "l", "\u013d": "l", "\u013e": "l", "\u0141": "l", "\u0142": "l",
  "\u0143": "n", "\u0144": "n", "\u0145": "n", "\u0146": "n", "\u0147": "n", "\u0148": "n",
  "\u014c": "o", "\u014d": "o", "\u014e": "o", "\u014f": "o", "\u0150": "o", "\u0151": "o", "\u0152": "oe", "\u0153": "oe",
  "\u0154": "r", "\u0155": "r", "\u0156": "r", "\u0157": "r", "\u0158": "r", "\u0159": "r",
  "\u015a": "s", "\u015b": "s", "\u015c": "s", "\u015d": "s", "\u015e": "s", "\u015f": "s", "\u0160": "s", "\u0161": "s",
  "\u0162": "t", "\u0163": "t", "\u0164": "t", "\u0165": "t", "\u0166": "t", "\u0167": "t",
  "\u0168": "u", "\u0169": "u", "\u016a": "u", "\u016b": "u", "\u016c": "u", "\u016d": "u", "\u016e": "u", "\u016f": "u", "\u0170": "u", "\u0171": "u", "\u0172": "u", "\u0173": "u",
  "\u0174": "w", "\u0175": "w",
  "\u0176": "y", "\u0177": "y", "\u0178": "y",
  "\u0179": "z", "\u017a": "z", "\u017b": "z", "\u017c": "z", "\u017d": "z", "\u017e": "z",
};

function transliterate(text: string): string {
  let result = "";
  for (const char of text) {
    const lower = char.toLowerCase();
    if (TRANSLITERATION_MAP[lower]) {
      const replacement = TRANSLITERATION_MAP[lower];
      // Preserve case for first letter
      if (char === char.toUpperCase() && char !== char.toLowerCase()) {
        result += replacement.charAt(0).toUpperCase() + replacement.slice(1);
      } else {
        result += replacement;
      }
    } else {
      result += char;
    }
  }
  return result;
}

export function generateSlug(options: SlugOptions): SlugResult {
  const {
    text,
    separator = "-",
    maxLength = 0,
    lowercase = true,
  } = options;

  let slug = transliterate(text);

  if (lowercase) {
    slug = slug.toLowerCase();
  }

  // Replace non-alphanumeric chars (except separator) with separator
  const escapedSep = separator.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  slug = slug.replace(/[^a-zA-Z0-9]+/g, separator);

  // Remove leading/trailing separators
  const trimRegex = new RegExp(`^${escapedSep}+|${escapedSep}+$`, "g");
  slug = slug.replace(trimRegex, "");

  // Collapse multiple consecutive separators
  const multiRegex = new RegExp(`${escapedSep}{2,}`, "g");
  slug = slug.replace(multiRegex, separator);

  let wasTruncated = false;

  if (maxLength > 0 && slug.length > maxLength) {
    wasTruncated = true;
    slug = slug.slice(0, maxLength);
    // Don't end on a separator
    const endTrimRegex = new RegExp(`${escapedSep}+$`);
    slug = slug.replace(endTrimRegex, "");
  }

  return {
    original: text,
    slug,
    length: slug.length,
    wasTruncated,
  };
}
