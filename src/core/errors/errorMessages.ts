/** Spanish copy for every stable error code raised by the database functions. */
export const ERROR_MESSAGES = {
  not_authorized: 'Tu usuario no tiene permiso para hacer esto.',
  invalid_idempotency_key: 'No pudimos identificar este intento. Recargá la página.',
  invalid_ip_hash: 'No pudimos verificar el origen del pedido.',
  invalid_voter_hash: 'No pudimos verificar el voto.',
  store_closed: 'La tienda está cerrada.',
  rate_limited: 'Demasiados pedidos seguidos. Probá en unos minutos.',
  invalid_name: 'El nombre tiene que tener entre 2 y 80 caracteres.',
  invalid_phone: 'Revisá el teléfono: al menos 8 números, con característica.',
  invalid_delivery_mode: 'Elegí retiro o delivery.',
  invalid_address: 'Para delivery necesitamos una dirección de 5 a 200 caracteres.',
  note_too_long: 'La nota es demasiado larga.',
  invalid_items: 'Los productos del pedido no son válidos.',
  empty_order: 'Agregá al menos un producto.',
  invalid_item: 'Hay un producto que ya no existe en el catálogo.',
  invalid_quantity: 'Revisá las cantidades (de 1 a 50 por producto).',
  order_too_large: 'El pedido supera las 200 unidades.',
  invalid_combo_split: 'Ese reparto de sabores no está permitido en el combo.',
  item_unavailable: 'Hay un producto que no está disponible.',
  insufficient_stock: 'No hay stock suficiente.',
  order_not_found: 'No encontramos ese pedido.',
  delivery_not_found: 'No encontramos esa entrega.',
  stock_not_found: 'No encontramos ese stock.',
  user_not_found: 'No encontramos ninguna cuenta con esos datos. Creala primero en Supabase y revisá el email.',
  invalid_transition: 'Ese cambio de estado ya no es posible. Revisá el estado actual.',
  order_cancelled: 'El pedido está cancelado.',
  delivery_cancelled: 'La entrega está cancelada.',
  invalid_payment: 'El pago no es válido.',
  invalid_role: 'El rol no es válido.',
  shipping_not_applicable: 'Los pedidos para retirar no llevan envío.',
  invalid_shipping: 'El envío tiene que estar entre $0 y $1.000.000.',
  invalid_discount: 'El descuento no puede ser negativo ni mayor que el total.',
  invalid_range: 'Revisá el rango de fechas.',
  invalid_candidate: 'Ese candidato no está disponible.',
  last_owner: 'Tiene que quedar al menos un dueño activo.',
  already_staff: 'Esa cuenta ya está en la lista. Para volver a habilitarla, activala desde ahí.',
  invalid_cost_item: 'Revisá el ingrediente: el precio, cuánto trae y cuánto usás en cada pote.',
  cost_item_not_found: 'Ese ingrediente ya no existe: puede que lo hayan borrado desde otro dispositivo.',
  invalid_expense: 'Revisá el gasto: la fecha, la descripción y el monto.',
  expense_not_found: 'Ese gasto ya no existe: puede que lo hayan borrado desde otro dispositivo.',
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export const NETWORK_MESSAGE = 'No hay conexión con el servidor. Revisá internet y probá de nuevo.';
export const MISSING_FUNCTION_MESSAGE =
  'Esta parte todavía no está activada en la base de datos. Falta aplicar la última actualización; el resto del panel funciona normal.';
export const CONFLICT_MESSAGE = 'Cambió desde otro dispositivo. Revisá el valor actual antes de guardar.';
export const UNKNOWN_MESSAGE = 'Algo salió mal. Probá de nuevo.';

export function isErrorCode(value: string): value is ErrorCode {
  return Object.hasOwn(ERROR_MESSAGES, value);
}
