import { MapPin, MessageCircle, Phone } from 'lucide-react';
import type { Order } from '../../core/orders/order.ts';
import { mapsLink, whatsappLink } from '../../core/orders/whatsapp.ts';
import { buttonClass } from '../shared/Button.tsx';

export function CustomerSection({ order }: { order: Order }) {
  const whatsapp = whatsappLink(order);
  return (
    <section className="panel flex flex-col gap-2">
      <h3 className="text-lg font-bold break-words">{order.customer_name}</h3>
      <a href={`tel:${order.customer_phone}`} className="flex min-h-11 items-center gap-2 text-ice underline">
        <Phone aria-hidden className="size-4" />
        {order.customer_phone}
      </a>
      {order.customer_address && (
        <a href={mapsLink(order.customer_address)} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 break-words text-ice underline">
          <MapPin aria-hidden className="size-4 shrink-0" />
          {order.customer_address}
        </a>
      )}
      {order.customer_note && (
        <p className="rounded-lg bg-raised px-3 py-2 break-words"><strong>Nota del cliente:</strong> {order.customer_note}</p>
      )}
      <a href={whatsapp.url} target="_blank" rel="noreferrer" className={buttonClass('secondary')}>
        <MessageCircle aria-hidden className="size-5" />
        {whatsapp.direct ? 'Escribir por WhatsApp' : 'Abrir WhatsApp y elegir contacto'}
      </a>
      {!whatsapp.direct && (
        <p className="text-sm text-amber">El teléfono no tiene 10 dígitos: revisalo antes de enviar el mensaje.</p>
      )}
    </section>
  );
}
