import { useState } from 'react';
import type { Order } from '../../core/orders/order.ts';
import { useOrderMutation } from '../orders/useOrderMutation.ts';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { MutationError } from './MutationError.tsx';

export function NoteSection({ order }: { order: Order }) {
  const saved = order.internal_note ?? '';
  // null means untouched, so changes from the other device still show up.
  const [draft, setDraft] = useState<string | null>(null);
  const mutation = useOrderMutation(order.id);
  return (
    <form className="panel flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (draft !== null) mutation.mutate({ type: 'note', note: draft }, { onSuccess: () => setDraft(null) });
      }}>
      <Field label="Nota interna (no la ve el cliente)">
        {(aria) => <textarea {...aria} rows={2} maxLength={1000} className="input" value={draft ?? saved} onChange={(event) => setDraft(event.target.value)} />}
      </Field>
      <Button type="submit" className="self-end" disabled={draft === null || draft === saved} pending={mutation.isPending}>
        Guardar nota
      </Button>
      <MutationError error={mutation.error} />
    </form>
  );
}
