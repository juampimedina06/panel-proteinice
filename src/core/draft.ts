export interface Draft {
  text: string;
  /** Saved value when the text was typed. */
  base: string;
  sent: boolean;
}

/** An untouched input follows refetched values; a sent draft gives way once the saved value moves. */
export function draftValue(draft: Draft | null, saved: string): string {
  if (!draft || (draft.sent && saved !== draft.base)) return saved;
  return draft.text;
}
