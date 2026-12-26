/** Every column read from the order tables. Checked against the real schema in tests. */
export const ORDER_COLUMNS = [
  'id', 'number', 'source', 'status', 'delivery_mode', 'customer_name', 'customer_phone',
  'customer_address', 'customer_note', 'internal_note', 'subtotal', 'shipping_cost', 'discount',
  'total', 'payment_status', 'payment_method', 'created_at',
] as const;

export const ITEM_COLUMNS = ['id', 'cart_key', 'name', 'detail', 'quantity', 'unit_price', 'line_total'] as const;

export const EVENT_COLUMNS = ['id', 'type', 'actor', 'data', 'created_at'] as const;

export const ORDER_SELECT = `${ORDER_COLUMNS.join(', ')}, order_items(${ITEM_COLUMNS.join(', ')})`;

export const ORDER_DETAIL_SELECT = `${ORDER_SELECT}, order_events(${EVENT_COLUMNS.join(', ')})`;
