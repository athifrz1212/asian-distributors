import { NextResponse } from 'next/server';
import { SalesService } from '@/services/sales.service';

export async function GET(request: Request) {
  try {
    const orders = await SalesService.getOrders(100);
    return NextResponse.json(orders);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const order = await SalesService.createOrder(body);
    return NextResponse.json(order, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
