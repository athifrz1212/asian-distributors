import { db } from '@/lib/db';

export interface CreateCustomerDTO {
  shopName: string;
  ownerName: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  city?: string;
  route?: string;
  creditLimit?: number;
  paymentTermsDays?: number;
  notes?: string;
}

export class CustomerService {
  static async getCustomers(search?: string) {
    return db.customer.findMany({
      where: search
        ? {
            OR: [
              { shopName: { contains: search } },
              { ownerName: { contains: search } },
              { phone: { contains: search } },
              { city: { contains: search } },
              { route: { contains: search } },
            ],
          }
        : undefined,
      orderBy: { shopName: 'asc' },
    });
  }

  static async getCustomerById(id: string) {
    return db.customer.findUnique({
      where: { id },
      include: {
        orders: {
          orderBy: { orderDate: 'desc' },
          take: 20,
        },
        payments: {
          include: {
            splits: { include: { cheque: true } },
          },
          orderBy: { paymentDate: 'desc' },
          take: 20,
        },
        ledgerEntries: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    });
  }

  static async createCustomer(data: CreateCustomerDTO) {
    return db.customer.create({
      data: {
        shopName: data.shopName,
        ownerName: data.ownerName,
        phone: data.phone,
        whatsapp: data.whatsapp || null,
        email: data.email || null,
        address: data.address || null,
        city: data.city || null,
        route: data.route || null,
        creditLimit: data.creditLimit !== undefined ? data.creditLimit : 50000,
        paymentTermsDays: data.paymentTermsDays || 15,
        notes: data.notes || null,
        currentBalance: 0,
      },
    });
  }

  static async updateCustomer(id: string, data: Partial<CreateCustomerDTO>) {
    return db.customer.update({
      where: { id },
      data,
    });
  }
}
