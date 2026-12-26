import { useState, type FormEvent } from 'react';
import { customerErrors, customerForm, storedValue, type Customer } from '../../core/customers/customers.ts';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { StaleNotice } from '../shared/StaleNotice.tsx';
import { useEdit } from '../shared/useEdit.ts';
import { useCustomerMutation } from './useCustomers.ts';

export function CustomerForm({ customer }: { customer: Customer }) {
  const form = useEdit(customerForm(customer));
  const [errors, setErrors] = useState<ReturnType<typeof customerErrors>>({});
  const save = useCustomerMutation(customer.id);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = customerErrors(form.values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const expected = Object.fromEntries(form.changed.map((key) => [key, key === 'name' ? form.base.name : form.base[key] || null]));
    const changes = Object.fromEntries(form.changed.map((key) => [key, storedValue(key, form.values[key])]));
    save.mutate({ expected, changes }, { onSuccess: form.reset });
  };

  return (
    <form noValidate onSubmit={submit} className="panel mb-4 flex flex-col gap-3">
      <h2 className="text-lg font-bold">Datos</h2>
      <fieldset disabled={save.isPending} className="flex flex-col gap-3">
        <Field label="Nombre" error={errors.name}>
          {(aria) => <input {...aria} className="input" value={form.values.name} onChange={(event) => form.set('name', event.target.value)} />}
        </Field>
        <Field label="Dirección" error={errors.address}>
          {(aria) => <input {...aria} className="input" value={form.values.address} onChange={(event) => form.set('address', event.target.value)} />}
        </Field>
        <Field label="Notas privadas" error={errors.notes} hint="Solo las ve el equipo.">
          {(aria) => <textarea {...aria} rows={3} className="input" value={form.values.notes} onChange={(event) => form.set('notes', event.target.value)} />}
        </Field>
      </fieldset>
      {form.stale.length > 0 && <StaleNotice onReload={form.reset} />}
      <Button type="submit" variant="primary" disabled={form.changed.length === 0} pending={save.isPending}>Guardar datos</Button>
    </form>
  );
}
