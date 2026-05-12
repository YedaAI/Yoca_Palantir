export type CitedSentence = `${string}[${string}]${string}`;

// Schema contract for `logic/summarize_for_reviewer`, which encodes the
// citation-marker invariant from `docs/architecture.md` §6.1 directly into the
// summary sentence type.
export interface SummarizeForReviewerOutput {
  finding_id: string;
  summary_sentences: readonly [CitedSentence, ...CitedSentence[]];
  summary_word_count: number;
}
