import { Search } from 'lucide-react';
import { Link } from 'react-router';
import { CUSTOMERS_PER_PAGE } from '../../core/customers/customers.ts';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { PageHeader } from '../shared/PageHeader.tsx';
import { Pager } from '../shared/Pager.tsx';
import { CustomersBones } from '../shared/screenSkeletons.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { Empty } from '../shared/States.tsx';
import { useUrlParams } from '../shared/useUrlParams.ts';
import { useCustomers } from './useCustomers.ts';

export default function CustomersPage() {
  const { params, change, page } = useUrlParams();
  const search = (params.get('q') ?? '').trim().slice(0, 80);
  const customers = useCustomers(search, page);

  return (
    <>
      <PageHeader title="Clientes" help="Buscá y tocá un cliente para ver sus pedidos o escribirle." />
      <form role="search" className="panel mb-5 flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          change('q', String(new FormData(event.currentTarget).get('q') ?? '').trim());
        }}>
        <div className="flex-1">
          <Field label="Buscar por nombre o teléfono">
            {(aria) => <input {...aria} key={search} name="q" type="search" defaultValue={search} className="input" />}
          </Field>
        </div>
        <Button type="submit" aria-label="Buscar"><Search aria-hidden className="size-5" /></Button>
      </form>
      <QueryGate query={customers} label="Cargando clientes…" skeleton={<CustomersBones />}>
        {({ customers: rows, total }) => (
          <>
            <p role="status" className="mb-3 font-bold">{total} clientes</p>
            {rows.length === 0 ? (
              <Empty>{total > 0 ? 'Esta página no tiene clientes.' : 'No encontramos clientes.'}</Empty>
            ) : (
              <ul className={`grid gap-3 md:grid-cols-2 xl:grid-cols-3 ${customers.isPlaceholderData ? 'opacity-60' : ''}`}>
                {rows.map((customer) => (
                  <li key={customer.id} className="panel panel-link relative flex items-center gap-3 p-3">
                    <span aria-hidden className="font-display grid size-12 shrink-0 place-items-center rounded-full bg-raised text-xl font-bold text-ice">
                      {customer.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <Link to={`/clientes/${customer.id}`} className="text-lg font-bold break-words after:absolute after:inset-0 after:rounded-2xl">
                        {customer.name}
                      </Link>
                      <p className="text-muted">{customer.phone}</p>
                      {customer.address && <p className="text-sm break-words text-muted">{customer.address}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Pager page={page} total={total} pageSize={CUSTOMERS_PER_PAGE} onChange={(next) => change('pagina', String(next))} />
          </>
        )}
      </QueryGate>
    </>
  );
}
