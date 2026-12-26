import { ArrowLeft, MessageCircle, Phone } from 'lucide-react';
import { Link, Outlet, useParams } from 'react-router';
import { contactLink, greeting } from '../../core/orders/whatsapp.ts';
import { buttonClass } from '../shared/Button.tsx';
import { CustomerBones, CustomerHistoryBones } from '../shared/screenSkeletons.tsx';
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
      <Link to="/clientes" className="btn btn-ghost mb-2 -ml-3">
        <ArrowLeft aria-hidden className="size-5" />
        Volver a clientes
      </Link>
      <QueryGate query={customer} label="Cargando cliente…" skeleton={<CustomerBones />}>
        {(data) => {
          if (!data) return <Empty>No encontramos ese cliente.</Empty>;
          const whatsapp = contactLink(data.phone, greeting(data.name));
          return (
            <>
              <h1 className="font-display mb-3 text-3xl font-bold break-words">{data.name}</h1>
              <div className="mb-5 flex flex-wrap gap-3">
                <StartOrderButton customer={data} />
                <a href={`tel:${data.phone}`} className={buttonClass('secondary')}>
                  <Phone aria-hidden className="size-5 text-ice" />
                  {data.phone}
                </a>
                <a href={whatsapp.url} target="_blank" rel="noreferrer" className={buttonClass('secondary')}>
                  <MessageCircle aria-hidden className="size-5 text-ok" />
                  {whatsapp.direct ? 'Escribir por WhatsApp' : 'Abrir WhatsApp y elegir contacto'}
                </a>
              </div>
              <div className="grid items-start gap-4 xl:grid-cols-2">
                <CustomerForm customer={data} />
                <QueryGate query={orders} label="Cargando pedidos…" skeleton={<CustomerHistoryBones />}>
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
