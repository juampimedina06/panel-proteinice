import { useState } from 'react';
import { draftValue, type Draft } from '../../core/draft.ts';

export function useDraft(saved: string) {
  const [draft, setDraft] = useState<Draft | null>(null);
  return {
    value: draftValue(draft, saved),
    edit: (text: string) => setDraft({ text, base: saved, sent: false }),
    /** Call once the server accepted `text`, which stays visible until the refetch arrives. */
    sent: (text: string) => setDraft({ text, base: saved, sent: true }),
  };
}
