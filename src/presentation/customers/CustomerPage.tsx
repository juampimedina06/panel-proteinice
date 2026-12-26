import { MessageCircle, Phone } from 'lucide-react';
import { Link, Outlet, useParams } from 'react-router';
import { contactLink, greeting } from '../../core/orders/whatsapp.ts';
import { buttonClass } from '../shared/Button.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { Empty } from '../shared/States.tsx';
import { CustomerForm } from './CustomerForm.tsx';
import { CustomerHistory } from './CustomerHistory.tsx';
import { StartOrderButton } from './StartOrderButton.tsx';
import { useCustomer, useCustomerOrders } from './useCustomers.ts';

function CustomerDetail({ customerId }: { customerId: string }) {
  const customer = useCustomer(customerId);
  const orders = useCustomerOrders(customerId);
  return (
    <>
      <Link to="/clientes" className="mb-2 inline-flex min-h-11 items-center text-ice underline">Volver a clientes</Link>
      <QueryGate query={customer}>
        {(data) => {
          if (!data) return <Empty>No encontramos ese cliente.</Empty>;
          const whatsapp = contactLink(data.phone, greeting(data.name));
          return (
            <>
              <h1 className="mb-2 text-2xl font-bold break-words">{data.name}</h1>
              <a href={`tel:${data.phone}`} className="mb-2 flex min-h-11 items-center gap-2 text-ice underline">
                <Phone aria-hidden className="size-4" />
                {data.phone}
              </a>
              <div className="mb-4 flex flex-wrap gap-2">
                <StartOrderButton customer={data} />
                <a href={whatsapp.url} target="_blank" rel="noreferrer" className={buttonClass('secondary')}>
                  <MessageCircle aria-hidden className="size-5" />
                  {whatsapp.direct ? 'Escribir por WhatsApp' : 'Abrir WhatsApp y elegir contacto'}
                </a>
              </div>
              <div className="grid gap-4 xl:grid-cols-2">
                <CustomerForm customer={data} />
                <QueryGate query={orders} label="Cargando pedidos…">
                  {(list) => <CustomerHistory customerId={customerId} list={list} />}
                </QueryGate>
              </div>
            </>
          );
        }}
      </QueryGate>
      <Outlet />
    </>
  );
}

export default function CustomerPage() {
  const { customerId = '' } = useParams();
  // The key resets form edits when moving between customers.
  return <CustomerDetail key={customerId} customerId={customerId} />;
}
