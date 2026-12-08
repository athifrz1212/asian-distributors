import Dexie, { type Table } from 'dexie';

export interface CachedProduct {
  id: string;
  name: string;
  brandName: string;
  categoryType: 'MOBILE_PHONE' | 'ACCESSORY';
  variantId: string;
  sku: string;
  variantName: string;
  wholesalePrice: number;
  availableStock: number;
  availableImeis?: string[];
}

export interface CachedCustomer {
  id: string;
  shopName: string;
  ownerName: string;
  phone: string;
  route: string;
  creditLimit: number;
  currentBalance: number;
}

export interface OfflineOrderItem {
  variantId: string;
  variantName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  totalPrice: number;
  selectedImeis?: string[];
}

export interface OfflineOrder {
  id?: number;
  offlineId: string;
  customerId: string;
  customerName: string;
  orderDate: string;
  deliveryMethod: 'WAREHOUSE_PICKUP' | 'BIKE_DELIVERY';
  riderName?: string;
  notes?: string;
  items: OfflineOrderItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paymentSplits: {
    method: 'CASH' | 'CHEQUE' | 'BANK_TRANSFER';
    amount: number;
    referenceNumber?: string;
    chequeDetails?: {
      chequeNumber: string;
      bankName: string;
      dueDate: string;
      amount: number;
    };
  }[];
  syncStatus: 'PENDING' | 'SYNCED' | 'FAILED';
  errorMessage?: string;
  createdAt: number;
}

export interface OfflinePayment {
  id?: number;
  offlineId: string;
  customerId: string;
  customerName: string;
  paymentDate: string;
  totalAmount: number;
  notes?: string;
  splits: {
    method: 'CASH' | 'CHEQUE' | 'BANK_TRANSFER';
    amount: number;
    referenceNumber?: string;
    chequeDetails?: {
      chequeNumber: string;
      bankName: string;
      dueDate: string;
      amount: number;
    };
  }[];
  syncStatus: 'PENDING' | 'SYNCED' | 'FAILED';
  createdAt: number;
}

export class AsianDistributorsDexieDB extends Dexie {
  cachedProducts!: Table<CachedProduct, string>;
  cachedCustomers!: Table<CachedCustomer, string>;
  offlineOrders!: Table<OfflineOrder, number>;
  offlinePayments!: Table<OfflinePayment, number>;

  constructor() {
    super('AsianDistributorsOfflineDB');
    this.version(1).stores({
      cachedProducts: 'variantId, id, name, brandName, categoryType',
      cachedCustomers: 'id, shopName, route',
      offlineOrders: '++id, offlineId, customerId, syncStatus, createdAt',
      offlinePayments: '++id, offlineId, customerId, syncStatus, createdAt',
    });
  }
}

export const offlineDb = new AsianDistributorsDexieDB();
