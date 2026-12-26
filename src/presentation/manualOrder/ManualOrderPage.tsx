import { useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { estimate, type Cart } from '../../core/catalog/cart.ts';
import type { Catalog } from '../../core/catalog/catalog.ts';
import { EMPTY_ORDER, errorField, manualOrderSchema, type ManualOrderValues } from '../../core/manualOrder/manualOrder.ts';
import { pesos } from '../../core/money.ts';
import { DELIVERY_MODES } from '../../core/orders/order.ts';
import { MODE_LABEL } from '../orders/statusConfig.ts';
import { Button, buttonClass } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';
import { Field } from '../shared/Field.tsx';
import { ErrorState, Loading } from '../shared/States.tsx';
import { ProductPicker } from './ProductPicker.tsx';
import { useCatalog } from './useCatalog.ts';
import { useOrderDraft } from './useOrderDraft.ts';

/** Readable name for the cart key or `flavor|size` attached to an item error. */
function productName(catalog: Catalog, detail: string): string {
  const [first, second, third] = detail.split('|');
  if (first === 'c') return catalog.combos.find((combo) => combo.id === second)?.name ?? detail;
  const [flavorId, sizeId] = first === 'h' ? [second, third] : [first, second];
  const flavor = catalog.flavors.find((item) => item.id === flavorId)?.name;
  const size = catalog.sizes.find((item) => item.id === sizeId)?.label;
  return flavor && size ? `${flavor} ${size}` : detail;
}

function ManualOrderForm({ catalog }: { catalog: Catalog }) {
  const create = useOrderDraft();
  const form = useForm<ManualOrderValues>({ resolver: zodResolver(manualOrderSchema), defaultValues: create.values });
  const values = useWatch({ control: form.control }) as ManualOrderValues;
  const [discarding, setDiscarding] = useState(false);
  const revision = useRef(create.revision);
  const { save } = create;

  // Keep the session draft in step with what is typed.
  useEffect(() => save(values), [save, values]);
  // Saved or discarded, possibly by an attempt started before this screen was reopened.
  useEffect(() => {
    if (revision.current === create.revision) return;
    revision.current = create.revision;
    form.reset(create.values);
    window.scrollTo({ top: 0 });
  }, [create.revision, create.values, form]);
  const [mode, items] = useWatch({ control: form.control, name: ['mode', 'items'] });
  const preview = estimate(catalog, items, mode);
  const { errors } = form.formState;

  const changeItems = (cart: Cart) => {
    form.setValue('items', cart, { shouldDirty: true });
    form.clearErrors('items');
    form.clearErrors('root');
    create.dismissError();
  };

  // Also on reopening the screen: the attempt may have failed while it was closed.
  useEffect(() => {
    if (!create.error) return;
    const { code, message, detail } = create.error;
    const text = detail ? `${message} (${productName(catalog, detail)})` : message;
    form.setError(errorField(code), { message: text });
  }, [create.error, catalog, form]);

  // The draft keeps the failure, so there is nothing else to do with the rejection here.
  const submit = form.handleSubmit((sent) => void create.submit(sent).catch(() => {}));
  const { saved } = create;
  const started = JSON.stringify(values) !== JSON.stringify(EMPTY_ORDER);

  return (
    <form noValidate onSubmit={submit} onChange={() => {
      create.dismissSaved();
      create.dismissError();
    }} className="grid gap-4 xl:grid-cols-2">
      {saved && (
        <div role="status" className={`panel flex flex-col gap-2 xl:col-span-2 ${saved.changesMayBeMissing ? 'border-amber' : 'border-ok'}`}>
          <p className={`text-lg font-bold ${saved.changesMayBeMissing ? 'text-amber' : 'text-ok'}`}>
            Pedido #{saved.number} guardado. Total: {pesos(saved.total)}
            {saved.shipping_cost === null && ' más envío a coordinar'}
          </p>
          {saved.changesMayBeMissing && (
            <p className="text-amber">
              Lo guardó un intento anterior y puede que no incluya tus últimos cambios: revisalo. El borrador sigue acá; si lo
              guardás de nuevo se crea otro pedido.
            </p>
          )}
          <Link to={`/pedidos/${saved.id}`} className={buttonClass('secondary')}>Ver pedido</Link>
        </div>
      )}

      <section className="panel flex flex-col gap-3">
        <h2 className="text-lg font-bold">Productos</h2>
        <ProductPicker catalog={catalog} cart={items} mode={mode} onChange={changeItems} />
        {errors.items?.message && <p role="alert" className="text-danger">{String(errors.items.message)}</p>}
      </section>

      <div className="flex min-w-0 flex-col gap-4">
        <section className="panel flex flex-col gap-3">
          <h2 className="text-lg font-bold">Cliente y entrega</h2>
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="mb-1 text-sm font-medium text-muted">Entrega</legend>
            {DELIVERY_MODES.map((option) => (
              <label key={option} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 ${mode === option ? 'border-ice bg-raised' : 'border-line'}`}>
                <input type="radio" value={option} {...form.register('mode')} />
                {MODE_LABEL[option]}
              </label>
            ))}
          </fieldset>
          <Field label="Nombre" error={errors.name?.message}>
            {(aria) => <input {...aria} {...form.register('name')} autoComplete="off" className="input" />}
          </Field>
          <Field label="Teléfono (con característica)" error={errors.phone?.message}>
            {(aria) => <input {...aria} {...form.register('phone')} type="tel" autoComplete="off" className="input" />}
          </Field>
          {mode === 'd' && (
            <Field label="Dirección" error={errors.address?.message}>
              {(aria) => <input {...aria} {...form.register('address')} autoComplete="off" className="input" />}
            </Field>
          )}
          <Field label="Nota del cliente (opcional)" error={errors.note?.message}>
            {(aria) => <textarea {...aria} {...form.register('note')} rows={2} className="input" />}
          </Field>
          <Field label="Nota interna (opcional)" error={errors.internalNote?.message}>
            {(aria) => <textarea {...aria} {...form.register('internalNote')} rows={2} className="input" />}
          </Field>
        </section>

        <section className="panel flex flex-col gap-2" aria-label="Resumen">
          {preview.lines.map((line) => (
            <p key={line.key} className="flex justify-between gap-3">
              <span>{line.quantity} × {line.name} <span className="text-muted">({line.detail})</span></span>
              <span>{pesos(line.lineTotal)}</span>
            </p>
          ))}
          <p className="flex justify-between text-xl font-bold">
            <span>Total estimado</span>
            <span aria-live="polite">{pesos(preview.total)}</span>
          </p>
          <p className="text-sm text-muted">
            {preview.shippingToAgree ? 'El envío de los combos se coordina aparte. ' : ''}
            El total final lo calcula el sistema al guardar.
          </p>
          {errors.root?.message && <p role="alert" className="text-danger">{errors.root.message}</p>}
          <Button type="submit" variant="primary" pending={create.pending}>Guardar pedido</Button>
          {started && (
            <Button variant="ghost" disabled={create.pending} onClick={() => setDiscarding(true)}>Descartar pedido</Button>
          )}
          {discarding && (
            <Dialog variant="modal" title="¿Descartar este pedido?" onClose={() => setDiscarding(false)}>
              <p className="mb-4 text-muted">Se borra lo que cargaste. Si un intento anterior llegó a guardarse, lo vas a ver en Pedidos.</p>
              <div className="flex justify-end gap-2">
                <Button autoFocus onClick={() => setDiscarding(false)}>No, volver</Button>
                <Button variant="danger" onClick={() => {
                  setDiscarding(false);
                  form.clearErrors();
                  create.discard();
                }}>Sí, descartar</Button>
              </div>
            </Dialog>
          )}
        </section>
      </div>
    </form>
  );
}

export function ManualOrderPage() {
  const catalog = useCatalog();
  return (
    <>
      <h1 className="mb-3 text-2xl font-bold">Nuevo pedido</h1>
      {catalog.data ? (
        <ManualOrderForm catalog={catalog.data} />
      ) : catalog.isError ? (
        <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />
      ) : (
        <Loading label="Cargando catálogo…" />
      )}
    </>
  );
}
