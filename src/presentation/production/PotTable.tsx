import { potKey } from '../../core/stock/stock.ts';
import type { Production } from '../../core/production/production.actions.ts';
import { potImage } from '../shared/productArt.ts';
import { PotImage } from '../shared/PotImage.tsx';
import { Empty } from '../shared/States.tsx';

export function PotTable({ data, names }: { data: Production; names: ReadonlyMap<string, string> }) {
  const needed = new Map(data.totals.map((total) => [potKey(total.flavor_id, total.size_id), total.pots]));
  const stock = new Map(data.stock.map((row) => [potKey(row.flavor_id, row.size_id), row]));
  const rows = [...names].filter(([key]) => needed.has(key));
  if (rows.length === 0) return <Empty>No hay nada para preparar en este período.</Empty>;

  return (
    <div className="panel p-2 sm:p-4">
      <table className="w-full border-collapse text-left [overflow-wrap:normal]">
        <caption className="sr-only">Potes a preparar por sabor y tamaño</caption>
        <thead>
          <tr className="border-b border-line-strong text-sm text-muted">
            <th scope="col" className="py-2 pr-2">Pote</th>
            <th scope="col" className="px-2 py-2 text-right">A preparar</th>
            <th scope="col" className="py-2 pl-2 text-right">Stock libre aparte</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, name]) => {
            const [flavorId = '', sizeId = ''] = key.split('|');
            return (
              <tr key={key} className="border-b border-line last:border-0">
                <th scope="row" className="py-2 pr-2">
                  <span className="flex items-center gap-2 sm:gap-3">
                    <PotImage src={potImage(flavorId, sizeId)} size={40} />
                    <span className="min-w-0">{name}</span>
                  </span>
                </th>
                <td className="font-display px-2 py-2 text-right text-4xl font-bold text-ice">{needed.get(key)}</td>
                <td className="py-2 pl-2 text-right text-muted">{stock.get(key)?.tracked ? stock.get(key)?.pots : 'Sin control'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function StockNote() {
  return (
    <p className="mt-3 mb-8 max-w-3xl text-sm text-muted">
      «A preparar» suma los pedidos nuevos o en preparación y las entregas pendientes del Club. Con control de stock, esos potes
      ya se descontaron al cargar cada pedido: «Stock libre aparte» es lo que sobra además de ellos, así que no se lo restes a
      «A preparar». Los pedidos cargados antes de activar el control no se descontaron.
    </p>
  );
}
