import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { itemsFor, lineCost, potCost, quantityText, UNIT_LABEL, type CostItem, type SizeId } from '../../core/costs/costs.ts';
import { pesos } from '../../core/money.ts';
import type { AdminFlavor, AdminSize } from '../../core/products/products.ts';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { Empty } from '../shared/States.tsx';
import { CostItemDialog } from './CostItemDialog.tsx';
import { DeleteDialog } from './DeleteDialog.tsx';
import { useCostItemDelete } from './useCosts.ts';

interface Props {
  items: CostItem[];
  flavors: AdminFlavor[];
  sizes: AdminSize[];
  /** The flavor in the address; an unknown one falls back to the first. */
  flavorId: string | null;
  onFlavor: (id: string) => void;
}

const lineText = (cost: number | null) => (cost === null ? 'No usa' : cost > 0 && cost < 1 ? 'menos de $1' : pesos(cost));

/** What one pot costs to make, its pickup price and the difference. */
function ResultCard({ size, cost }: { size: AdminSize; cost: number | null }) {
  const left = cost === null ? null : size.price_pickup - cost;
  return (
    <article className="panel flex min-w-0 flex-col p-3">
      <h3 className="font-display text-xl font-bold">Pote {size.label}</h3>
      <dl className="flex flex-col gap-2">
        <div>
          <dt className="text-sm font-semibold text-muted">Te cuesta hacerlo</dt>
          <dd className="font-display text-3xl font-bold break-words sm:text-4xl">{cost === null ? '—' : pesos(cost)}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-muted">Lo vendés (retiro)</dt>
          <dd className="text-lg font-bold">{pesos(size.price_pickup)}</dd>
        </div>
        <div data-tone={left !== null && left < 0 ? 'danger' : 'ok'} className="border-t border-line pt-2">
          <dt className="text-sm font-semibold text-muted">{left !== null && left < 0 ? 'Perdés' : 'Te queda'}</dt>
          <dd className="font-display text-2xl font-bold break-words text-(--tone)">{left === null ? '—' : pesos(Math.abs(left))}</dd>
        </div>
      </dl>
    </article>
  );
}

export function Calculator({ items, flavors, sizes, flavorId, onFlavor }: Props) {
  // `undefined`: closed. `null`: adding.
  const [editing, setEditing] = useState<CostItem | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<CostItem | null>(null);
  const remove = useCostItemDelete();
  const flavor = flavors.find((row) => row.id === flavorId) ?? flavors[0];
  const lines = flavor ? itemsFor(items, flavor.id) : items;
  const others = items.length - lines.length;
  const pots = sizes.filter((size): size is AdminSize & { id: SizeId } => size.id === 'q' || size.id === 'm');
  const names = new Map(flavors.map((row) => [row.id, row.name]));

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="flex flex-col gap-3">
        <Field label="Sabor">
          {(aria) => (
            <select {...aria} className="input" value={flavor?.id ?? ''} onChange={(event) => onFlavor(event.target.value)}>
              {flavors.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
            </select>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          {pots.map((size) => <ResultCard key={size.id} size={size} cost={flavor ? potCost(items, flavor.id, size.id) : null} />)}
        </div>
        <p className="text-sm text-muted">
          La cuenta usa los ingredientes de todos los sabores más los de este. No incluye los gastos del mes.
        </p>
      </div>

      <section aria-label="Ingredientes e insumos" className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Ingredientes e insumos</h2>
          <Button variant="primary" onClick={() => setEditing(null)}>
            <Plus aria-hidden className="size-5" />
            Agregar
          </Button>
        </div>
        {lines.length === 0 ? (
          <Empty>
            Todavía no hay nada cargado para este sabor. Tocá «Agregar» y empezá por algo que uses, como la leche o el pote.
          </Empty>
        ) : (
          <ul className="panel flex flex-col divide-y divide-line">
            {lines.map((line) => (
              <li key={line.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-bold break-words">{line.name}</p>
                  <p className="text-sm text-muted">
                    {pesos(line.purchase_price)} por {quantityText(line.purchase_quantity)} {UNIT_LABEL[line.unit]}
                    {' · '}{line.flavor_id === null ? 'Todos los sabores' : `Solo ${names.get(line.flavor_id) ?? line.flavor_id}`}
                  </p>
                </div>
                <dl className="flex gap-4">
                  {pots.map((size) => (
                    <div key={size.id}>
                      <dt className="text-sm text-muted">En {size.label}</dt>
                      <dd className="font-bold whitespace-nowrap">{lineText(lineCost(line, size.id))}</dd>
                    </div>
                  ))}
                </dl>
                <div className="ml-auto flex gap-2">
                  <Button onClick={() => setEditing(line)} aria-label={`Editar ${line.name}`}>
                    <Pencil aria-hidden className="size-4" />
                  </Button>
                  <Button variant="danger" onClick={() => { remove.reset(); setDeleting(line); }} aria-label={`Borrar ${line.name}`}>
                    <Trash2 aria-hidden className="size-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {others > 0 && (
          <p className="text-sm text-muted">Para ver lo que se usa solo en otros sabores ({others}), elegí ese sabor arriba.</p>
        )}
      </section>

      {editing !== undefined && (
        <CostItemDialog item={editing} flavors={flavors} sizes={sizes} onClose={() => setEditing(undefined)} />
      )}
      {deleting && (
        <DeleteDialog title={`¿Borrar ${deleting.name}?`} id={deleting.id} mutation={remove} onClose={() => setDeleting(null)}
          detail={deleting.flavor_id === null
            ? 'Se saca de la cuenta de todos los sabores. No se puede deshacer.'
            : 'Se saca de la cuenta de ese sabor. No se puede deshacer.'} />
      )}
    </div>
  );
}
