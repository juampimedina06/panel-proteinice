import { useState } from 'react';
import { acceptDraft, draftValue, reconcileDraft, type Draft } from '../../core/draft.ts';

export function useDraft(saved: string) {
  const [draft, setDraft] = useState<Draft | null>(null);
  // Adjusted while rendering: React restarts the render with the dropped draft.
  if (reconcileDraft(draft, saved) !== draft) setDraft(null);
  return {
    value: draftValue(draft, saved),
    edit: (text: string) => setDraft({ text, base: saved, sent: false }),
    /**
     * Call when the request leaves; run the returned function once the server accepted it.
     * `text` stays visible until the refetch arrives.
     */
    send: (text: string) => () => setDraft((current) => acceptDraft(current, draft, text, saved)),
  };
}
