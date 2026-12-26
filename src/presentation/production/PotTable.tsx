import { potKey } from '../../core/stock/stock.ts';
import type { Production } from '../../core/production/production.actions.ts';
import { Empty } from '../shared/States.tsx';

export function PotTable({ data, names }: { data: Production; names: ReadonlyMap<string, string> }) {
  const needed = new Map(data.totals.map((total) => [potKey(total.flavor_id, total.size_id), total.pots]));
  const stock = new Map(data.stock.map((row) => [potKey(row.flavor_id, row.size_id), row]));
  const rows = [...names].filter(([key]) => needed.has(key));
  if (rows.length === 0) return <Empty>No hay nada para preparar en este período.</Empty>;

  return (
    <table className="w-full border-collapse text-left">
      <caption className="sr-only">Potes a preparar por sabor y tamaño</caption>
      <thead>
        <tr className="border-b border-line text-sm text-muted">
          <th scope="col" className="py-2 pr-2">Pote</th>
          <th scope="col" className="px-2 py-2 text-right">A preparar</th>
          <th scope="col" className="py-2 pl-2">Stock libre aparte</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([key, name]) => (
          <tr key={key} className="border-b border-line">
            <th scope="row" className="py-2 pr-2">{name}</th>
            <td className="px-2 py-2 text-right text-xl font-bold">{needed.get(key)}</td>
            <td className="py-2 pl-2">{stock.get(key)?.tracked ? stock.get(key)?.pots : 'Sin control'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function StockNote() {
  return (
    <p className="my-3 text-sm text-muted">
      «A preparar» suma los pedidos nuevos o en preparación y las entregas pendientes del Club. Con control de stock, esos potes
      ya se descontaron al cargar cada pedido: «Stock libre aparte» es lo que sobra además de ellos, así que no se lo restes a
      «A preparar». Los pedidos cargados antes de activar el control no se descontaron.
    </p>
  );
}
