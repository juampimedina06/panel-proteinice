import { useState, type FormEvent } from 'react';
import { isDay } from '../../core/orders/dates.ts';
import { MutationError } from '../orderDetail/MutationError.tsx';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';
import { Field } from '../shared/Field.tsx';
import type { useDeliveryMutation } from './useClub.ts';

interface Props {
  kind: 'date' | 'note' | 'cancel';
  title: string;
  date: string;
  note: string;
  mutation: ReturnType<typeof useDeliveryMutation>;
  onClose: () => void;
}

export function DeliveryDialog({ kind, title, date, note, mutation, onClose }: Props) {
  const [value, setValue] = useState(kind === 'date' ? date : note);
  const [invalid, setInvalid] = useState<string>();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (kind === 'date' && !isDay(value)) return setInvalid('Elegí una fecha.');
    const change = kind === 'date' ? { date: value } : kind === 'note' ? { note: value.trim() } : { status: 'cancelled' as const };
    mutation.mutate(change, { onSuccess: onClose });
  };

  return (
    <Dialog variant="modal" title={title} onClose={onClose}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        {kind === 'date' && (
          <Field label="Nueva fecha" error={invalid}>
            {(aria) => <input {...aria} autoFocus type="date" className="input" value={value} onChange={(event) => setValue(event.target.value)} />}
          </Field>
        )}
        {kind === 'note' && (
          <Field label="Nota de la entrega" hint="Vacía borra la nota.">
            {(aria) => <textarea {...aria} autoFocus rows={3} maxLength={500} className="input" value={value} onChange={(event) => setValue(event.target.value)} />}
          </Field>
        )}
        {kind === 'cancel' && (
          <ul className="list-disc pl-5 text-muted">
            <li>Es definitivo: la entrega no se puede recuperar.</li>
            <li>Si sus potes se habían descontado del stock, vuelven.</li>
            <li>El total del pedido no cambia: si hay que devolver plata, cargá un descuento en el pedido.</li>
          </ul>
        )}
        <MutationError error={mutation.error} />
        <div className="flex flex-wrap justify-end gap-3">
          <Button autoFocus={kind === 'cancel'} onClick={onClose}>Volver</Button>
          <Button type="submit" variant={kind === 'cancel' ? 'danger' : 'primary'} pending={mutation.isPending}>
            {kind === 'cancel' ? 'Sí, cancelar entrega' : 'Guardar'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
