export interface Draft {
  text: string;
  /** Saved value when the text was typed. */
  base: string;
  sent: boolean;
}

/** A sent draft is dropped for good once the saved value moves, so it cannot come back later. */
export function reconcileDraft(draft: Draft | null, saved: string): Draft | null {
  return draft?.sent && saved !== draft.base ? null : draft;
}

/** An untouched input follows refetched values. */
export function draftValue(draft: Draft | null, saved: string): string {
  return reconcileDraft(draft, saved)?.text ?? saved;
}

/**
 * The draft after the server accepted `text`. `current` is the draft now and `atSend` the one that
 * was on screen when the request left: anything typed in between is kept.
 */
export function acceptDraft(current: Draft | null, atSend: Draft | null, text: string, savedAtSend: string): Draft | null {
  return current === atSend ? { text, base: savedAtSend, sent: true } : current;
}
