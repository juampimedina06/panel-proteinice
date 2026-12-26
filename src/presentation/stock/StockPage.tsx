import { useCatalog } from '../manualOrder/useCatalog.ts';
import { isLowStock, potKey } from '../../core/stock/stock.ts';
import { PageHeader } from '../shared/PageHeader.tsx';
import { potNames } from '../shared/potNames.ts';
import { StockGridBones } from '../shared/screenSkeletons.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { Section } from '../shared/Section.tsx';
import { MovementHistory } from './MovementHistory.tsx';
import { StockCard } from './StockCard.tsx';
import { useAdjustStock } from './useAdjustStock.ts';
import { useStock } from './useStock.ts';

export default function StockPage() {
  const catalog = useCatalog();
  const stock = useStock();
  const stocks = useAdjustStock();
  const check = async () => (await stock.refetch()).isSuccess;

  return (
    <>
      <PageHeader title="Stock" help="Potes libres. Con control, cada pedido nuevo los descuenta y al cancelarlo vuelven." />
      <QueryGate query={catalog} label="Cargando stock…" skeleton={<StockGridBones />}>
        {(data) => {
          const names = potNames(data);
          return (
            <>
              <QueryGate query={stock} label="Cargando stock…" skeleton={<StockGridBones />}>
                {(rows) => {
                  const low = rows.filter(isLowStock).length;
                  const byKey = new Map(rows.map((row) => [potKey(row.flavor_id, row.size_id), row]));
                  return (
                    <Section title="Potes">
                      {low > 0 && <p role="status" data-tone="warn" className="notice mb-3 font-bold text-amber">{low} con stock bajo.</p>}
                      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(17rem,100%),1fr))] gap-4">
                        {[...names].map(([key, name]) => {
                          const row = byKey.get(key);
                          return row && <StockCard key={key} stock={row} name={name} stocks={stocks} onCheck={check} />;
                        })}
                      </div>
                    </Section>
                  );
                }}
              </QueryGate>
              <Section title="Historial de movimientos">
                <MovementHistory names={names} />
              </Section>
            </>
          );
        }}
      </QueryGate>
    </>
  );
}
