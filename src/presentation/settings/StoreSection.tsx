import { useState, type FormEvent } from 'react';
import { TEXT_MAX, type StoreSettings } from '../../core/settings/settings.ts';
import { DoorClosed, DoorOpen } from 'lucide-react';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';
import { Field } from '../shared/Field.tsx';
import { Section } from '../shared/Section.tsx';
import { StaleNotice } from '../shared/StaleNotice.tsx';
import { useEdit } from '../shared/useEdit.ts';
import { useSettingsMutation } from './useSettings.ts';

function OpenSwitch({ open, canEdit }: { open: boolean; canEdit: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const save = useSettingsMutation();
  const set = (next: boolean) =>
    save.mutate({ expected: { orders_open: !next }, changes: { orders_open: next } }, { onSettled: () => setConfirming(false) });

  return (
    <div className={`panel flex flex-col gap-3 border-2! ${open ? 'border-ok!' : 'border-amber!'}`}>
      <div className="flex items-center gap-3">
        <span aria-hidden className={`grid size-14 shrink-0 place-items-center rounded-2xl text-navy ${open ? 'bg-ok' : 'bg-amber'}`}>
          {open ? <DoorOpen className="size-8" /> : <DoorClosed className="size-8" />}
        </span>
        <p role="status" className={`font-display text-2xl leading-tight font-bold ${open ? 'text-ok' : 'text-amber'}`}>
          {open ? 'La tienda web está ABIERTA' : 'La tienda web está CERRADA'}
        </p>
      </div>
      <p className="text-muted">
        {open ? 'Los clientes pueden hacer pedidos desde la web.' : 'No entran pedidos por la web.'} Los pedidos a mano funcionan siempre.
      </p>
      {canEdit && (
        <Button variant={open ? 'danger' : 'primary'} className="btn-lg" pending={save.isPending && !confirming}
          onClick={() => (open ? setConfirming(true) : set(true))}>
          {open ? 'Cerrar pedidos web' : 'Abrir pedidos web'}
        </Button>
      )}
      {confirming && (
        <Dialog variant="modal" title="¿Cerrar los pedidos web?" onClose={() => setConfirming(false)}>
          <p className="mb-4 text-muted">Los clientes van a ver el mensaje de cierre y no van a poder pedir hasta que alguien vuelva a abrir.</p>
          <div className="flex flex-wrap justify-end gap-3">
            <Button autoFocus onClick={() => setConfirming(false)}>No, volver</Button>
            <Button variant="primary" pending={save.isPending} onClick={() => set(false)}>Sí, cerrar</Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

function TextsForm({ settings, canEdit }: { settings: StoreSettings; canEdit: boolean }) {
  const form = useEdit({ closed_message: settings.closed_message, opening_hours: settings.opening_hours });
  const save = useSettingsMutation();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const pick = (source: typeof form.values) => Object.fromEntries(form.changed.map((key) => [key, source[key]]));
    save.mutate({ expected: pick(form.base), changes: pick(form.values) }, { onSuccess: form.reset });
  };

  return (
    <form onSubmit={submit} className="panel flex flex-col gap-3">
      <Field label="Mensaje cuando está cerrada" hint="Lo ve el cliente en la web. Si queda vacío, la web muestra «Por ahora no estamos tomando pedidos.».">
        {(aria) => (
          <textarea {...aria} rows={3} className="input" maxLength={TEXT_MAX} readOnly={!canEdit} disabled={save.isPending}
            value={form.values.closed_message} onChange={(event) => form.set('closed_message', event.target.value)} />
        )}
      </Field>
      <Field label="Horarios de atención" hint="Hoy la tienda web NO muestra este texto: queda guardado solo como referencia del equipo.">
        {(aria) => (
          <textarea {...aria} rows={3} className="input" maxLength={TEXT_MAX} readOnly={!canEdit} disabled={save.isPending}
            value={form.values.opening_hours} onChange={(event) => form.set('opening_hours', event.target.value)} />
        )}
      </Field>
      {form.stale.length > 0 && <StaleNotice onReload={form.reset} />}
      {canEdit && form.changed.length > 0 && (
        <Button type="submit" variant="primary" className="self-start" pending={save.isPending}>Guardar textos</Button>
      )}
    </form>
  );
}

export function StoreSection({ settings, canEdit }: { settings: StoreSettings; canEdit: boolean }) {
  return (
    <Section title="Pedidos web">
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <OpenSwitch open={settings.orders_open} canEdit={canEdit} />
        <TextsForm settings={settings} canEdit={canEdit} />
      </div>
    </Section>
  );
}
