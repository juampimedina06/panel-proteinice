import { useState } from 'react';
import { changedFields, editField, shownValues, staleFields, type Edit } from '../../core/edits.ts';

/** Form values over a saved record, remembering what was loaded when typing started. */
export function useEdit<T extends object>(saved: T) {
  const [edit, setEdit] = useState<Edit<T> | null>(null);
  return {
    values: shownValues(edit, saved),
    /** What the server must still hold for the save to apply. */
    base: edit?.base ?? saved,
    changed: edit ? changedFields(edit) : [],
    stale: edit ? staleFields(edit, saved) : [],
    set: <K extends keyof T>(key: K, value: T[K]) => setEdit((current) => editField(current, saved, key, value)),
    reset: () => setEdit(null),
  };
}
