import { useState, type FormEvent } from 'react';
import { checkExpense, type Expense, type ExpenseForm } from '../../core/costs/costs.ts';
import { MutationError } from '../orderDetail/MutationError.tsx';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';
import { Field } from '../shared/Field.tsx';
import { useExpenseSave } from './useCosts.ts';

interface Props {
  /** Null to add one. */
  expense: Expense | null;
  defaultDate: string;
  onClose: () => void;
}

export function ExpenseDialog({ expense, defaultDate, onClose }: Props) {
  const [form, setForm] = useState<ExpenseForm>(() => ({
    date: expense?.spent_on ?? defaultDate,
    description: expense?.description ?? '',
    amount: expense ? String(expense.amount) : '',
  }));
  const [errors, setErrors] = useState<Partial<Record<keyof ExpenseForm, string>>>({});
  const save = useExpenseSave();
  const set = (key: keyof ExpenseForm, value: string) => {
    // Resetting a save in flight would enable the button again and could add the same row twice.
    if (save.isPending) return;
    setForm((current) => ({ ...current, [key]: value }));
    save.reset();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (save.isPending) return;
    const checked = checkExpense(form, expense?.id ?? null);
    setErrors(checked.errors ?? {});
    if (checked.input) save.mutate(checked.input, { onSuccess: onClose });
  };

  return (
    <Dialog variant="modal" title={expense ? 'Editar gasto' : 'Agregar gasto'} onClose={onClose}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        <Field label="¿En qué gastaste?" error={errors.description}>
          {(aria) => (
            <input {...aria} className="input" maxLength={120} autoComplete="off" placeholder="Luz, alquiler, envases…"
              value={form.description} onChange={(event) => set('description', event.target.value)} />
          )}
        </Field>
        <Field label="¿Cuánto pagaste? ($)" error={errors.amount}>
          {(aria) => (
            <input {...aria} className="input" inputMode="numeric" autoComplete="off" value={form.amount}
              onChange={(event) => set('amount', event.target.value)} />
          )}
        </Field>
        <Field label="Fecha" error={errors.date}>
          {(aria) => <input {...aria} type="date" className="input" value={form.date} onChange={(event) => set('date', event.target.value)} />}
        </Field>
        <MutationError error={save.error} />
        <div className="flex flex-wrap justify-end gap-3">
          <Button onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary" pending={save.isPending}>Guardar</Button>
        </div>
      </form>
    </Dialog>
  );
}
