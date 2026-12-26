import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation } from 'react-router';
import { z } from 'zod';
import { signIn } from '../../core/auth/auth.actions.ts';
import { toAppError } from '../../core/errors/appError.ts';
import { getClient } from '../../core/supabase/client.ts';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { useUserId } from './AuthProvider.tsx';

const schema = z.object({
  email: z.email('Escribí un email válido.'),
  password: z.string().min(1, 'Escribí la contraseña.'),
});

export function LoginPage() {
  const userId = useUserId();
  const location = useLocation();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });
  const login = useMutation({
    mutationFn: (values: z.infer<typeof schema>) => signIn(getClient(), values.email, values.password),
  });

  if (userId) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from ?? '/pedidos'} replace />;
  }

  const { errors } = form.formState;
  return (
    <main className="grid min-h-dvh content-center gap-6 p-6 lg:grid-cols-2 lg:content-stretch lg:gap-0 lg:p-0">
      <div className="flex flex-col items-center justify-center gap-3 lg:gap-8 lg:bg-sunken lg:p-8">
        <img src="/images/logo.png" alt="PROTENICE" className="w-52 max-w-full lg:w-96" />
        <div className="flex items-end justify-center">
          {['choco', 'cookies', 'menta'].map((id) => (
            <img key={id} src={`/images/art/buddy-${id}.webp`} alt="" width={88} height={88} decoding="async" className="size-22 object-contain lg:size-44" />
          ))}
        </div>
      </div>
      <form noValidate onSubmit={form.handleSubmit((values) => login.mutate(values))} className="panel flex w-full flex-col gap-4 justify-self-center sm:max-w-md lg:self-center">
        <h1 className="font-display text-2xl font-bold">Ingresar al panel de pedidos</h1>
        <Field label="Email" error={errors.email?.message}>
          {(aria) => <input {...aria} {...form.register('email')} type="email" autoComplete="username" className="input" />}
        </Field>
        <Field label="Contraseña" error={errors.password?.message}>
          {(aria) => <input {...aria} {...form.register('password')} type="password" autoComplete="current-password" className="input" />}
        </Field>
        {login.isError && <p role="alert" className="text-danger">{toAppError(login.error).message}</p>}
        <Button type="submit" variant="primary" className="btn-lg" pending={login.isPending} pendingText="Ingresando…">Ingresar</Button>
      </form>
    </main>
  );
}
