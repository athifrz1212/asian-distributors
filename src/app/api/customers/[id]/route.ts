import { NextResponse } from 'next/server';
import { CustomerService } from '@/services/customer.service';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const customer = await CustomerService.getCustomerById(params.id);
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }
    return NextResponse.json(customer);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const updated = await CustomerService.updateCustomer(params.id, body);
    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
