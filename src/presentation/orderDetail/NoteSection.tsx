import type { Order } from '../../core/orders/order.ts';
import { useOrderMutation } from '../orders/useOrderMutation.ts';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { MutationError } from './MutationError.tsx';
import { useDraft } from './useDraft.ts';

export function NoteSection({ order }: { order: Order }) {
  const saved = order.internal_note ?? '';
  // Untouched text follows changes from the other device.
  const { value, edit, sent } = useDraft(saved);
  const mutation = useOrderMutation(order.id);
  return (
    <form className="panel flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (value !== saved) mutation.mutate({ type: 'note', note: value }, { onSuccess: () => sent(value) });
      }}>
      <Field label="Nota interna (no la ve el cliente)">
        {(aria) => <textarea {...aria} rows={2} maxLength={1000} className="input" value={value} onChange={(event) => edit(event.target.value)} />}
      </Field>
      <Button type="submit" className="self-end" disabled={value === saved} pending={mutation.isPending}>
        Guardar nota
      </Button>
      <MutationError error={mutation.error} />
    </form>
  );
}
