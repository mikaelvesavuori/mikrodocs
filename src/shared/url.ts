const schemePattern = /^([a-zA-Z][a-zA-Z0-9+.-]*):/;
const namedEntities: Record<string, string> = {
  amp: "&",
  apos: "'",
  backsol: "\\",
  colon: ":",
  gt: ">",
  lt: "<",
  newline: "\n",
  nbsp: " ",
  quot: '"',
  sol: "/",
  tab: "\t",
};

/**
 * @description Decodes numeric and common named HTML entities. Loops to a small fixed point so nested encodings (e.g. &amp;#106;avascript:) reach their real value for security checks.
 */
export function decodeHtmlEntities(value: string) {
  let current = value;
  for (let pass = 0; pass < 4; pass += 1) {
    const next = current.replace(
      /&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g,
      (match, body: string) => {
        if (body.startsWith("#")) {
          const isHex = body[1]?.toLowerCase() === "x";
          const codePoint = Number.parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10);
          if (!Number.isFinite(codePoint) || codePoint < 0 || codePoint > 0x10ffff) {
            return match;
          }

          try {
            return String.fromCodePoint(codePoint);
          } catch {
            return match;
          }
        }

        return namedEntities[body.toLowerCase()] ?? match;
      },
    );

    if (next === current) {
      break;
    }

    current = next;
  }

  return current;
}

/**
 * @description Normalizes a URL the way browsers do before scheme checks: entities decoded, tab/LF/CR and control characters removed, outer whitespace trimmed.
 */
export function normalizeUrl(value: string) {
  return (
    decodeHtmlEntities(value)
      // biome-ignore lint/suspicious/noControlCharactersInRegex: stripping control characters is the point
      .replaceAll(/[\u0000-\u001f\u007f]/g, "")
      .trim()
  );
}

const allowedLinkSchemes = new Set(["http", "https", "ftp", "mailto", "tel"]);
const allowedImageSchemes = new Set(["http", "https"]);

/**
 * @description Returns the normalized URL when it uses an allowed scheme (or is scheme-relative/relative/anchor), otherwise null.
 */
export function sanitizeLinkUrl(target: string) {
  const normalized = normalizeUrl(target);
  if (!normalized) {
    return null;
  }

  const scheme = schemePattern.exec(normalized)?.[1]?.toLowerCase();
  if (!scheme) {
    return normalized;
  }

  return allowedLinkSchemes.has(scheme) ? normalized : null;
}

/**
 * @description Returns the normalized URL for use as an image source, allowing absolute http(s), scheme-relative/relative, and data:image payloads.
 */
export function sanitizeImageUrl(target: string) {
  const normalized = normalizeUrl(target);
  if (!normalized) {
    return null;
  }

  if (normalized.toLowerCase().startsWith("data:image/")) {
    return normalized;
  }

  const scheme = schemePattern.exec(normalized)?.[1]?.toLowerCase();
  if (!scheme) {
    return normalized;
  }

  return allowedImageSchemes.has(scheme) ? normalized : null;
}

/**
 * @description Checks whether a target is a safe external (http, https, or ftp) URL for window.open.
 */
export function isExternalUrl(target: string) {
  const normalized = normalizeUrl(target);
  return /^(https?|ftp):\/\//i.test(normalized) && sanitizeLinkUrl(normalized) !== null;
}
