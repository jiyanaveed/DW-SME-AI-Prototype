/** Client-side structuring of grounded answers — no backend contract change required. */

const MODERATE_RELEVANCE_NOTE =
  " — Retrieved evidence is moderately relevant; verify with the cited source text.";

export function stripModerateRelevanceNote(text: string): { body: string; moderateWarning: boolean } {
  if (text.endsWith(MODERATE_RELEVANCE_NOTE)) {
    return { body: text.slice(0, -MODERATE_RELEVANCE_NOTE.length).trim(), moderateWarning: true };
  }
  return { body: text, moderateWarning: false };
}

export type StructuredClinicalAnswer = {
  summary: string;
  keyPoints: string[];
  /** Full text after stripping moderate note (for expandable detail). */
  fullBody: string;
};

/**
 * Derives a short summary and bullets from a single prose answer.
 * If the model used markdown-style bullets, those become key points and the lead becomes the summary.
 */
export function structureAnswerForDisplay(rawAnswer: string): StructuredClinicalAnswer {
  const { body, moderateWarning } = stripModerateRelevanceNote(rawAnswer);
  void moderateWarning;

  const lines = body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const bulletLines = lines.filter((l) => /^[-*•]\s+/.test(l) || /^\d+\.\s+/.test(l));

  if (bulletLines.length >= 2) {
    const firstBulletIdx = lines.findIndex((l) => /^[-*•]\s+/.test(l) || /^\d+\.\s+/.test(l));
    const before = firstBulletIdx >= 0 ? lines.slice(0, firstBulletIdx).join(" ") : lines[0] ?? body;
    const keyPoints = bulletLines.map((l) => l.replace(/^[-*•]\s+/, "").replace(/^\d+\.\s+/, "").trim());
    const summary =
      before.length > 0
        ? before.length > 520
          ? `${before.slice(0, 500).trim()}…`
          : before
        : keyPoints[0] ?? body.slice(0, 280);
    return { summary, keyPoints, fullBody: body };
  }

  const sentences = body
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 16);

  if (sentences.length >= 2) {
    const summary = sentences[0]!.length > 560 ? `${sentences[0]!.slice(0, 540).trim()}…` : sentences[0]!;
    const keyPoints = sentences.slice(1, 6);
    return { summary, keyPoints, fullBody: body };
  }

  const firstPara = body.split(/\n\n+/)[0]?.trim() ?? body;
  const summary = firstPara.length > 560 ? `${firstPara.slice(0, 540).trim()}…` : firstPara;
  return {
    summary,
    keyPoints: [summary],
    fullBody: body,
  };
}
