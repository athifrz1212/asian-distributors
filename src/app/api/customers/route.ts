import { NextResponse } from 'next/server';
import { CustomerService } from '@/services/customer.service';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const format = searchParams.get('format');

    const customers = await CustomerService.getCustomers(search || undefined);

    if (format === 'cached') {
      const cached = customers.map((c) => ({
        id: c.id,
        shopName: c.shopName,
        ownerName: c.ownerName,
        phone: c.phone,
        route: c.route || '',
        creditLimit: c.creditLimit,
        currentBalance: c.currentBalance,
      }));
      return NextResponse.json(cached);
    }

    return NextResponse.json(customers);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const customer = await CustomerService.createCustomer(body);
    return NextResponse.json(customer, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
