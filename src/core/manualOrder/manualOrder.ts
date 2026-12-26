import { z } from 'zod';
import { MAX_LINE_QUANTITY, MAX_UNITS } from '../catalog/cart.ts';
import { ERROR_MESSAGES, type ErrorCode } from '../errors/errorMessages.ts';
import { DELIVERY_MODES } from '../orders/order.ts';

/** Mirrors the checks of create_order_internal so most mistakes never reach the server. */
export const manualOrderSchema = z
  .object({
    name: z.string().trim().min(2, ERROR_MESSAGES.invalid_name).max(80, ERROR_MESSAGES.invalid_name),
    phone: z.string().max(30, ERROR_MESSAGES.invalid_phone).refine(
      (value) => {
        const digits = value.replace(/\D/g, '').length;
        return digits >= 8 && digits <= 17;
      },
      ERROR_MESSAGES.invalid_phone,
    ),
    mode: z.enum(DELIVERY_MODES),
    address: z.string(),
    note: z.string().trim().max(500, ERROR_MESSAGES.note_too_long),
    internalNote: z.string().trim().max(1000, ERROR_MESSAGES.note_too_long),
    items: z
      .record(z.string(), z.number().int().min(1).max(MAX_LINE_QUANTITY, ERROR_MESSAGES.invalid_quantity))
      .refine((items) => Object.keys(items).length > 0, ERROR_MESSAGES.empty_order)
      .refine((items) => Object.values(items).reduce((a, b) => a + b, 0) <= MAX_UNITS, ERROR_MESSAGES.order_too_large),
  })
  .superRefine((values, context) => {
    const address = values.address.trim();
    if (values.mode === 'd' && (address.length < 5 || address.length > 200)) {
      context.addIssue({ code: 'custom', path: ['address'], message: ERROR_MESSAGES.invalid_address });
    }
  });

export type ManualOrderValues = z.infer<typeof manualOrderSchema>;

export const EMPTY_ORDER: ManualOrderValues = {
  name: '', phone: '', mode: 'r', address: '', note: '', internalNote: '', items: {},
};

export type ManualOrderField = keyof ManualOrderValues | 'root';

const FIELD_BY_CODE: Partial<Record<ErrorCode, ManualOrderField>> = {
  invalid_name: 'name',
  invalid_phone: 'phone',
  invalid_address: 'address',
  invalid_delivery_mode: 'mode',
  invalid_items: 'items',
  empty_order: 'items',
  invalid_item: 'items',
  invalid_quantity: 'items',
  order_too_large: 'items',
  invalid_combo_split: 'items',
  item_unavailable: 'items',
  insufficient_stock: 'items',
};

/** Where a server error code belongs in the form; everything else is a form-level error. */
export function errorField(code: string): ManualOrderField {
  return FIELD_BY_CODE[code as ErrorCode] ?? 'root';
}

export function manualOrderArgs(key: string, values: ManualOrderValues) {
  return {
    p_idempotency_key: key,
    p_name: values.name.trim(),
    p_phone: values.phone.trim(),
    p_delivery_mode: values.mode,
    p_items: values.items,
    p_address: values.mode === 'd' ? values.address.trim() : null,
    p_note: values.note.trim() || null,
    p_internal_note: values.internalNote.trim() || null,
  };
}
