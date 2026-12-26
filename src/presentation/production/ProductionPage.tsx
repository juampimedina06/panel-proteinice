import { Printer } from 'lucide-react';
import { Outlet } from 'react-router';
import { formatDay, today as todayOf } from '../../core/orders/dates.ts';
import { clubUntil, HORIZONS, parseHorizon } from '../../core/production/production.ts';
import { useCatalog } from '../manualOrder/useCatalog.ts';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { PageHeader } from '../shared/PageHeader.tsx';
import { potNames } from '../shared/potNames.ts';
import { ProductionBones } from '../shared/screenSkeletons.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { useNow } from '../shared/useNow.ts';
import { useUrlParams } from '../shared/useUrlParams.ts';
import { PotTable, StockNote } from './PotTable.tsx';
import { ProductionDetail } from './ProductionDetail.tsx';
import { ProductionPrint } from './ProductionPrint.tsx';
import { useProduction } from './useProduction.ts';

export default function ProductionPage() {
  const { params, change } = useUrlParams();
  const horizon = parseHorizon(params.get('dias'));
  const today = todayOf(useNow());
  const until = clubUntil(today, horizon);
  const catalog = useCatalog();
  const production = useProduction(until);

  return (
    <>
      <PageHeader title="Producción" help="Lo que hay que preparar, por sabor y tamaño." />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <Field label="Entregas del Club a incluir" hint={`Hasta el ${formatDay(until)}, atrasadas incluidas.`}>
          {(aria) => (
            <select {...aria} className="input" value={horizon} onChange={(event) => change('dias', event.target.value)}>
              {HORIZONS.map((option) => <option key={option.days} value={option.days}>{option.label}</option>)}
            </select>
          )}
        </Field>
        <Button disabled={!production.data || !catalog.data || production.isPlaceholderData} onClick={() => window.print()}>
          <Printer aria-hidden className="size-5" />
          Imprimir
        </Button>
      </div>
      <QueryGate query={catalog} label="Calculando producción…" skeleton={<ProductionBones />}>
        {(products) => (
          <QueryGate query={production} label="Calculando producción…" skeleton={<ProductionBones />}>
            {(data) => {
              const names = potNames(products);
              return (
                <div className={production.isPlaceholderData ? 'opacity-60' : ''}>
                  <PotTable data={data} names={names} />
                  <StockNote />
                  <ProductionDetail data={data} today={today} />
                  {!production.isPlaceholderData && <ProductionPrint data={data} names={names} today={today} until={until} />}
                </div>
              );
            }}
          </QueryGate>
        )}
      </QueryGate>
      <Outlet />
    </>
  );
}
