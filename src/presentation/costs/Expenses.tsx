import { useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { expenseTotal, type Expense } from '../../core/costs/costs.ts';
import { defaultExpenseDate, FIRST_MONTH, LAST_MONTH, monthLabel, shiftMonth } from '../../core/costs/month.ts';
import { pesos } from '../../core/money.ts';
import { formatDay } from '../../core/orders/dates.ts';
import { Button } from '../shared/Button.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { RowListBones } from '../shared/screenSkeletons.tsx';
import { Empty } from '../shared/States.tsx';
import { DeleteDialog } from './DeleteDialog.tsx';
import { ExpenseDialog } from './ExpenseDialog.tsx';
import { useExpenseDelete, useExpenses } from './useCosts.ts';

interface Props {
  month: string;
  today: string;
  onMonth: (month: string) => void;
}

export function Expenses({ month, today, onMonth }: Props) {
  const expenses = useExpenses(month);
  // `undefined`: closed. `null`: adding.
  const [editing, setEditing] = useState<Expense | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const remove = useExpenseDelete();

  return (
    <div className="flex max-w-3xl flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <Button aria-label="Mes anterior" disabled={month <= FIRST_MONTH} onClick={() => onMonth(shiftMonth(month, -1))}>
          <ChevronLeft aria-hidden className="size-5" />
        </Button>
        <h2 aria-live="polite" className="font-display text-xl font-bold">{monthLabel(month)}</h2>
        <Button aria-label="Mes siguiente" disabled={month >= LAST_MONTH} onClick={() => onMonth(shiftMonth(month, 1))}>
          <ChevronRight aria-hidden className="size-5" />
        </Button>
      </div>
      <Button variant="primary" className="btn-lg" onClick={() => setEditing(null)}>
        <Plus aria-hidden className="size-5" />
        Agregar gasto
      </Button>
      <QueryGate query={expenses} label="Cargando gastos…" skeleton={<RowListBones count={4} />}>
        {(list) => (
          <>
            <dl className="panel">
              <dt className="font-semibold text-muted">Total del mes</dt>
              <dd className="font-display text-4xl font-bold break-words">{pesos(expenseTotal(list))}</dd>
            </dl>
            {list.length === 0 ? (
              <Empty>No hay gastos cargados en este mes.</Empty>
            ) : (
              <ul className="panel flex flex-col divide-y divide-line">
                {list.map((expense) => (
                  <li key={expense.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="font-bold break-words">{expense.description}</p>
                      <p className="text-sm text-muted">{formatDay(expense.spent_on)}</p>
                    </div>
                    <p className="font-display text-lg font-bold whitespace-nowrap">{pesos(expense.amount)}</p>
                    <div className="ml-auto flex gap-2">
                      <Button onClick={() => setEditing(expense)} aria-label={`Editar ${expense.description}`}>
                        <Pencil aria-hidden className="size-4" />
                      </Button>
                      <Button variant="danger" onClick={() => { remove.reset(); setDeleting(expense); }}
                        aria-label={`Borrar ${expense.description}`}>
                        <Trash2 aria-hidden className="size-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </QueryGate>

      {editing !== undefined && (
        <ExpenseDialog expense={editing} defaultDate={defaultExpenseDate(month, today)} onClose={() => setEditing(undefined)} />
      )}
      {deleting && (
        <DeleteDialog title="¿Borrar este gasto?" id={deleting.id} mutation={remove} onClose={() => setDeleting(null)}
          detail={`${deleting.description}, ${pesos(deleting.amount)}. No se puede deshacer.`} />
      )}
    </div>
  );
}
