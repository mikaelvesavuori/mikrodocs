import { describe, expect, it } from "vitest";

import {
  decodeHtmlEntities,
  isExternalUrl,
  normalizeUrl,
  sanitizeImageUrl,
  sanitizeLinkUrl,
} from "../../src/shared/url.js";

describe("url helpers", () => {
  it("decodes numeric and named entities", () => {
    expect(decodeHtmlEntities("&#106;avascript&#58;")).toBe("javascript:");
    expect(decodeHtmlEntities("&#x6A;&#x61;vascript&#x3A;")).toBe("javascript:");
    expect(decodeHtmlEntities("&amp;#106;avascript&#58;")).toBe("javascript:");
    expect(decodeHtmlEntities("&amp;lt;&gt;&quot;&apos;")).toBe("<>\"'");
    expect(decodeHtmlEntities("&newline;&tab;")).toBe("\n\t");
    expect(decodeHtmlEntities("&notanentity;")).toBe("&notanentity;");
  });

  it("normalizes URLs the way browsers do", () => {
    expect(normalizeUrl("java\tscript:alert(1)")).toBe("javascript:alert(1)");
    expect(normalizeUrl("  https://example.com  ")).toBe("https://example.com");
    expect(normalizeUrl("&#106;avascript:alert(1)")).toBe("javascript:alert(1)");
  });

  it("allows safe link schemes and blocks dangerous ones", () => {
    expect(sanitizeLinkUrl("https://example.com")).toBe("https://example.com");
    expect(sanitizeLinkUrl("http://example.com")).toBe("http://example.com");
    expect(sanitizeLinkUrl("mailto:a@b.c")).toBe("mailto:a@b.c");
    expect(sanitizeLinkUrl("ftp://example.com/x")).toBe("ftp://example.com/x");
    expect(sanitizeLinkUrl("#section")).toBe("#section");
    expect(sanitizeLinkUrl("relative/path.md")).toBe("relative/path.md");
    expect(sanitizeLinkUrl("//cdn.example.com/x")).toBe("//cdn.example.com/x");

    expect(sanitizeLinkUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeLinkUrl("JavaScript:alert(1)")).toBeNull();
    expect(sanitizeLinkUrl("java\tscript:alert(1)")).toBeNull();
    expect(sanitizeLinkUrl("&#106;avascript:alert(1)")).toBeNull();
    expect(sanitizeLinkUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeLinkUrl("vbscript:msgbox(1)")).toBeNull();
    expect(sanitizeLinkUrl("file:///etc/passwd")).toBeNull();
  });

  it("allows images from http(s), relative paths, and data:image payloads", () => {
    expect(sanitizeImageUrl("https://example.com/x.png")).toBe("https://example.com/x.png");
    expect(sanitizeImageUrl("images/x.png")).toBe("images/x.png");
    expect(sanitizeImageUrl("data:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA");

    expect(sanitizeImageUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeImageUrl("data:text/html;base64,PHNjcmlwdD4=")).toBeNull();
  });

  it("detects safe external URLs", () => {
    expect(isExternalUrl("https://example.com")).toBe(true);
    expect(isExternalUrl("ftp://example.com")).toBe(true);
    expect(isExternalUrl("mailto:a@b.c")).toBe(false);
    expect(isExternalUrl("javascript:alert(1)")).toBe(false);
  });
});
