import { useCatalog } from '../manualOrder/useCatalog.ts';
import { isLowStock, potKey } from '../../core/stock/stock.ts';
import { potNames } from '../shared/potNames.ts';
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
      <h1 className="mb-2 text-2xl font-bold">Stock</h1>
      <p className="mb-4 text-muted">
        Potes libres por sabor y tamaño. Con el control activado, cada pedido nuevo los descuenta al cargarse y los devuelve si se
        cancela.
      </p>
      <QueryGate query={catalog} label="Cargando catálogo…">
        {(data) => {
          const names = potNames(data);
          return (
            <>
              <QueryGate query={stock} label="Cargando stock…">
                {(rows) => {
                  const low = rows.filter(isLowStock).length;
                  const byKey = new Map(rows.map((row) => [potKey(row.flavor_id, row.size_id), row]));
                  return (
                    <Section title="Potes">
                      {low > 0 && <p role="status" className="mb-2 font-bold text-amber">{low} con stock bajo.</p>}
                      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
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
