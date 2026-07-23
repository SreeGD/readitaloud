// Speech-oriented text normalization (contracts/segmentation.md, research §6).
// Produces spokenText from displayText. Pure and idempotent. Never mutates the
// display text — display and spoken are separate views so highlighting still
// matches what the user sees.

/** Repair a PDF line-wrap hyphenation: "inter-\nnational" -> "international". */
function repairHyphenation(text: string): string {
  return text.replace(/(\w)-\s*\n\s*(\w)/g, '$1$2');
}

/** Remove bracketed footnote/reference markers like [3], [12a]. */
function stripFootnoteMarkers(text: string): string {
  return text.replace(/\[\s*\d+[a-z]?\s*\]/gi, ' ');
}

/** Strip superscript digit characters used for footnotes/verse markers. */
function stripSuperscripts(text: string): string {
  // Unicode superscript digits ⁰¹²³⁴⁵⁶⁷⁸⁹
  return text.replace(/[⁰¹²³⁴-⁹]+/g, ' ');
}

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Normalize a display string into text suitable for a TTS engine.
 * Idempotent: normalizeForSpeech(normalizeForSpeech(x)) === normalizeForSpeech(x).
 * Output has no line breaks and no leading/trailing whitespace.
 */
export function normalizeForSpeech(displayText: string): string {
  let t = displayText ?? '';
  t = repairHyphenation(t);
  t = stripFootnoteMarkers(t);
  t = stripSuperscripts(t);
  t = collapseWhitespace(t);
  return t;
}
