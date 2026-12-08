export const CategoryType = {
  MOBILE_PHONE: 'MOBILE_PHONE',
  ACCESSORY: 'ACCESSORY',
} as const;
export type CategoryType = (typeof CategoryType)[keyof typeof CategoryType];

export const SerialStatus = {
  IN_STOCK: 'IN_STOCK',
  SOLD: 'SOLD',
  RESERVED: 'RESERVED',
  DEFECTIVE_RETURN: 'DEFECTIVE_RETURN',
  RETURNED_TO_VENDOR: 'RETURNED_TO_VENDOR',
} as const;
export type SerialStatus = (typeof SerialStatus)[keyof typeof SerialStatus];

export const DeliveryMethod = {
  WAREHOUSE_PICKUP: 'WAREHOUSE_PICKUP',
  BIKE_DELIVERY: 'BIKE_DELIVERY',
} as const;
export type DeliveryMethod = (typeof DeliveryMethod)[keyof typeof DeliveryMethod];

export const OrderStatus = {
  CONFIRMED: 'CONFIRMED',
  DISPATCHED: 'DISPATCHED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const PaymentStatus = {
  PAID: 'PAID',
  PARTIAL: 'PARTIAL',
  UNPAID: 'UNPAID',
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PaymentMethod = {
  CASH: 'CASH',
  CHEQUE: 'CHEQUE',
  BANK_TRANSFER: 'BANK_TRANSFER',
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const ChequeStatus = {
  PENDING: 'PENDING',
  CLEARED: 'CLEARED',
  BOUNCED: 'BOUNCED',
} as const;
export type ChequeStatus = (typeof ChequeStatus)[keyof typeof ChequeStatus];

export const LedgerEntryType = {
  INVOICE: 'INVOICE',
  PAYMENT: 'PAYMENT',
  RETURN: 'RETURN',
  ADJUSTMENT: 'ADJUSTMENT',
} as const;
export type LedgerEntryType = (typeof LedgerEntryType)[keyof typeof LedgerEntryType];
