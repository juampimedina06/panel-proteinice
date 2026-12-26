import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ROLE_LABEL } from '../../core/staff/members.ts';
import { MutationError } from '../orderDetail/MutationError.tsx';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { useMemberAdd } from './useMembers.ts';

const schema = z.object({
  fullName: z.string().trim().min(2, 'Escribí al menos 2 letras.').max(80, 'Hasta 80 caracteres.'),
  email: z.string().trim().pipe(z.email('Escribí un email válido.')),
  role: z.enum(['seller', 'owner']),
});

export function AddMemberForm() {
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { fullName: '', email: '', role: 'seller' as const } });
  const add = useMemberAdd();
  const { errors } = form.formState;

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => add.mutate(values, { onSuccess: () => form.reset() }))}
      className="panel flex flex-col gap-3">
      <h3 className="text-lg font-bold">Sumar un vendedor</h3>
      <ol className="list-decimal pl-5 text-sm text-muted">
        <li>En el panel de Supabase, entrá a Authentication › Users › Add user › Create new user.</li>
        <li>Poné el email y una contraseña, con «Auto Confirm User» marcado.</li>
        <li>Volvé acá y agregalo con ese mismo email. Después pasale la contraseña en persona.</li>
      </ol>
      <Field label="Nombre" error={errors.fullName?.message}>
        {(aria) => <input {...aria} {...form.register('fullName')} className="input" autoComplete="off" />}
      </Field>
      <Field label="Email de la cuenta" error={errors.email?.message}>
        {(aria) => <input {...aria} {...form.register('email')} type="email" className="input" autoComplete="off" />}
      </Field>
      <Field label="Rol" hint="Un vendedor atiende pedidos y stock; un dueño además cambia precios, configuración y vendedores.">
        {(aria) => (
          <select {...aria} {...form.register('role')} className="input">
            <option value="seller">{ROLE_LABEL.seller}</option>
            <option value="owner">{ROLE_LABEL.owner}</option>
          </select>
        )}
      </Field>
      <MutationError error={add.error} />
      <Button type="submit" variant="primary" className="self-start" pending={add.isPending} pendingText="Agregando…">Agregar</Button>
    </form>
  );
}
