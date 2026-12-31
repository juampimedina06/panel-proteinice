import { parseMonth } from '../../core/costs/month.ts';
import { today } from '../../core/orders/dates.ts';
import { useStaff } from '../auth/useStaff.ts';
import { useProducts } from '../products/useProducts.ts';
import { PageHeader } from '../shared/PageHeader.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { CostsBones } from '../shared/screenSkeletons.tsx';
import { useNow } from '../shared/useNow.ts';
import { useUrlParams } from '../shared/useUrlParams.ts';
import { Calculator } from './Calculator.tsx';
import { Expenses } from './Expenses.tsx';
import { useCostItems } from './useCosts.ts';

const TABS = [['', 'Calculadora'], ['gastos', 'Gastos del mes']] as const;

function CalculatorTab({ flavorId, onFlavor }: { flavorId: string | null; onFlavor: (id: string) => void }) {
  const items = useCostItems();
  const products = useProducts();
  return (
    <QueryGate query={items} label="Cargando costos…" skeleton={<CostsBones />}>
      {(rows) => (
        <QueryGate query={products} label="Cargando sabores y precios…" skeleton={<CostsBones />}>
          {({ flavors, sizes }) => (
            <Calculator items={rows} flavors={flavors} sizes={sizes} flavorId={flavorId} onFlavor={onFlavor} />
          )}
        </QueryGate>
      )}
    </QueryGate>
  );
}

function Costs() {
  const { params, change } = useUrlParams();
  const day = today(useNow());
  const tab = params.get('vista') === 'gastos' ? 'gastos' : '';
  return (
    <>
      <div role="group" aria-label="Sección" className="segmented mb-5 max-w-3xl">
        {TABS.map(([key, label]) => (
          <button key={label} type="button" aria-pressed={tab === key} onClick={() => change('vista', key)} className="segment">
            {label}
          </button>
        ))}
      </div>
      {tab === 'gastos'
        ? <Expenses month={parseMonth(params.get('mes'), day)} today={day} onMonth={(month) => change('mes', month)} />
        : <CalculatorTab flavorId={params.get('sabor')} onFlavor={(id) => change('sabor', id)} />}
    </>
  );
}

/** Owners only; the database rejects anyone else regardless of what is shown. */
export default function CostsPage() {
  const role = useStaff().data?.role;
  return (
    <>
      <PageHeader title="Costos" help="Cuánto te cuesta hacer cada pote y en qué gastás cada mes." />
      {role === 'owner'
        ? <Costs />
        : <p role="alert" data-tone="warn" className="notice font-bold text-amber">Solo los dueños pueden ver los costos y los gastos.</p>}
    </>
  );
}
