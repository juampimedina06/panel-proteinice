/** A form being edited: what was loaded when the user started typing, and what it says now. */
export interface Edit<T> {
  base: T;
  values: T;
}

export function editField<T extends object, K extends keyof T>(edit: Edit<T> | null, saved: T, key: K, value: T[K]): Edit<T> {
  const current = edit && changedFields(edit).length > 0 ? edit : { base: saved, values: saved };
  return { base: current.base, values: { ...current.values, [key]: value } };
}

export function changedFields<T extends object>(edit: Edit<T>): (keyof T)[] {
  return (Object.keys(edit.values) as (keyof T)[]).filter((key) => edit.values[key] !== edit.base[key]);
}

/** Edited fields that another device changed since typing started. */
export function staleFields<T extends object>(edit: Edit<T>, saved: T): (keyof T)[] {
  return changedFields(edit).filter((key) => saved[key] !== edit.base[key]);
}

/** Untouched fields follow the saved value; edited ones keep what was typed. */
export function shownValues<T extends object>(edit: Edit<T> | null, saved: T): T {
  if (!edit) return saved;
  const shown = { ...saved };
  for (const key of changedFields(edit)) shown[key] = edit.values[key];
  return shown;
}
