import { ExternalLink, MapPin, MessageCircle, Phone, StickyNote } from 'lucide-react';
import type { Order } from '../../core/orders/order.ts';
import { mapsLink, whatsappLink } from '../../core/orders/whatsapp.ts';
import { buttonClass } from '../shared/Button.tsx';

export function CustomerSection({ order }: { order: Order }) {
  const whatsapp = whatsappLink(order);
  const contact = `${buttonClass('secondary')} min-h-14 justify-start! text-left!`;
  return (
    <section className="panel flex flex-col gap-3">
      <h3 className="font-display text-xl font-bold break-words">{order.customer_name}</h3>
      {order.customer_note && (
        <p data-tone="info" className="notice gap-2 break-words">
          <StickyNote aria-hidden className="mt-1 size-5 shrink-0 text-ice" />
          <span className="min-w-0"><strong>Nota del cliente:</strong> {order.customer_note}</span>
        </p>
      )}
      <a href={`tel:${order.customer_phone}`} className={contact}>
        <Phone aria-hidden className="size-5 shrink-0 text-ice" />
        <span className="min-w-0">{order.customer_phone}</span>
      </a>
      {order.customer_address && (
        <a href={mapsLink(order.customer_address)} target="_blank" rel="noreferrer" className={contact}>
          <MapPin aria-hidden className="size-5 shrink-0 text-ice" />
          <span className="min-w-0 flex-1 break-words">{order.customer_address}</span>
          <ExternalLink aria-hidden className="size-4 shrink-0 text-muted" />
        </a>
      )}
      <a href={whatsapp.url} target="_blank" rel="noreferrer" className={contact}>
        <MessageCircle aria-hidden className="size-5 shrink-0 text-ok" />
        {whatsapp.direct ? 'Escribir por WhatsApp' : 'Abrir WhatsApp y elegir contacto'}
      </a>
      {!whatsapp.direct && (
        <p className="text-sm text-amber">El teléfono no tiene 10 dígitos: revisalo antes de enviar el mensaje.</p>
      )}
    </section>
  );
}
